import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import {
  useCreateOrder,
  useCreatePaymentOrder,
  getGetCartQueryKey,
  getListAddressesQueryKey,
  useListAddresses,
  useVerifyPayment,
  type Address,
} from "@abhimart/api-client";
import { useAuth } from "@/context/AuthContext";
import { useGetCart } from "@abhimart/api-client";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Loader2, MapPin, ShieldCheck, Smartphone } from "lucide-react";

declare global {
  interface Window {
    Cashfree?: (options: { mode: "sandbox" | "production" }) => {
      checkout: (options: {
        paymentSessionId: string;
        redirectTarget?: "_self" | "_blank" | HTMLElement;
      }) => Promise<unknown>;
    };
  }
}

function loadCashfreeSdk(): Promise<void> {
  if (window.Cashfree) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-cashfree-sdk="true"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Cashfree SDK failed to load")));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    script.async = true;
    script.dataset.cashfreeSdk = "true";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Cashfree SDK failed to load"));
    document.body.appendChild(script);
  });
}

export default function Checkout() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cashfree_upi" | "cod">("cashfree_upi");
  const [isProcessingRedirect, setIsProcessingRedirect] = useState(false);

  const { data: cart, isLoading: cartLoading } = useGetCart({
    query: { enabled: isAuthenticated, queryKey: getGetCartQueryKey() },
  });
  const { data: addresses, isLoading: addressesLoading } = useListAddresses({
    query: { enabled: isAuthenticated, queryKey: getListAddressesQueryKey() },
  });
  const selectedAddress = useMemo(
    () => addresses?.find((address) => address.id === selectedAddressId),
    [addresses, selectedAddressId],
  );

  useEffect(() => {
    if (!selectedAddressId && addresses?.length) {
      setSelectedAddressId(
        addresses.find((address) => address.isDefault)?.id ?? addresses[0].id,
      );
    }
  }, [addresses, selectedAddressId]);

  const createPaymentOrder = useCreatePaymentOrder();
  const createOrder = useCreateOrder();
  const verifyPayment = useVerifyPayment();

  const couponCode = sessionStorage.getItem("abhimart_coupon") || undefined;
  const subtotal = cart?.subtotal ?? 0;
  const shippingFee = subtotal >= 499 ? 0 : 40;
  const total = subtotal + shippingFee;

  useEffect(() => {
    const params = new URLSearchParams(search);
    const returnedCashfreeOrderId =
      params.get("cashfree_order_id") ?? params.get("order_id");
    const appOrderId = sessionStorage.getItem("abhimart_app_order_id");
    if (!returnedCashfreeOrderId || !appOrderId || isProcessingRedirect) return;

    setIsProcessingRedirect(true);
    verifyPayment.mutate(
      { data: { cashfreeOrderId: returnedCashfreeOrderId, orderId: appOrderId } },
      {
        onSuccess: () => {
          sessionStorage.removeItem("abhimart_app_order_id");
          sessionStorage.removeItem("abhimart_cashfree_order_id");
          toast({ title: "Payment successful", description: "Your grocery order is confirmed." });
          setLocation(`/orders/${appOrderId}`);
        },
        onError: (error: any) => {
          setIsProcessingRedirect(false);
          toast({
            title: "Payment is not complete",
            description: error?.data?.error ?? "Please try the payment again.",
            variant: "destructive",
          });
        },
      },
    );
  }, [isProcessingRedirect, search, setLocation, toast, verifyPayment]);

  const handlePayment = async () => {
    if (!selectedAddressId || !selectedAddress) {
      toast({ title: "Choose a delivery address", variant: "destructive" });
      return;
    }
    if (!cart?.items.length) {
      toast({ title: "Your cart is empty", variant: "destructive" });
      setLocation("/cart");
      return;
    }

    try {
      if (paymentMethod === "cod") {
        const order = await createOrder.mutateAsync({
          data: {
            shippingAddressId: selectedAddressId,
            paymentMethod: "cod",
            ...(couponCode ? { couponCode } : {}),
          },
        });
        toast({ title: "Order placed", description: "Cash on delivery order confirmed." });
        setLocation(`/orders/${order.id}`);
        return;
      }

      const payment = await createPaymentOrder.mutateAsync({
        data: {
          amount: total,
          currency: "INR",
          customerPhone: user?.phone ?? selectedAddress.phone,
          customerEmail: user?.email,
        },
      });
      const order = await createOrder.mutateAsync({
        data: {
          shippingAddressId: selectedAddressId,
          paymentMethod: "cashfree_upi",
          cashfreeOrderId: payment.cashfreeOrderId,
          ...(couponCode ? { couponCode } : {}),
        },
      });

      sessionStorage.setItem("abhimart_app_order_id", order.id);
      sessionStorage.setItem("abhimart_cashfree_order_id", payment.cashfreeOrderId);
      await loadCashfreeSdk();
      if (!window.Cashfree) throw new Error("Cashfree checkout is unavailable");
      const cashfree = window.Cashfree({ mode: payment.environment });
      await cashfree.checkout({
        paymentSessionId: payment.paymentSessionId,
        redirectTarget: "_self",
      });
    } catch (error: any) {
      toast({
        title: "Unable to start payment",
        description: error?.data?.error ?? error?.message ?? "Please try again.",
        variant: "destructive",
      });
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Sign in to checkout</h1>
        <Link href="/login"><Button className="mt-6">Sign in</Button></Link>
      </div>
    );
  }

  if (cartLoading || addressesLoading || isProcessingRedirect) {
    return (
      <div className="container mx-auto flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8">
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Checkout</p>
        <h1 className="mt-2 text-3xl font-bold">Complete your order</h1>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5 text-primary" />Delivery address</CardTitle></CardHeader>
            <CardContent>
              {addresses?.length ? (
                <RadioGroup value={selectedAddressId} onValueChange={setSelectedAddressId} className="space-y-3">
                  {addresses.map((address: Address) => (
                    <label key={address.id} className="flex cursor-pointer gap-3 rounded-xl border p-4 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                      <RadioGroupItem value={address.id} className="mt-1" />
                      <span className="text-sm"><strong>{address.fullName}</strong><br />{address.street}, {address.city}, {address.state} - {address.pincode}<br />{address.phone}</span>
                    </label>
                  ))}
                </RadioGroup>
              ) : (
                <div className="rounded-xl bg-muted p-4 text-sm">Add an address from <Link href="/addresses" className="font-semibold text-primary underline">Saved Addresses</Link> before checkout.</div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Smartphone className="h-5 w-5 text-primary" />Payment method</CardTitle></CardHeader>
            <CardContent>
              <RadioGroup value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as "cashfree_upi" | "cod")} className="space-y-3">
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border p-4 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                  <RadioGroupItem value="cashfree_upi" />
                  <span><strong>UPI</strong><br /><span className="text-sm text-muted-foreground">Pay securely with Cashfree</span></span>
                </label>
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border p-4 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                  <RadioGroupItem value="cod" />
                  <span><strong>Cash on delivery</strong><br /><span className="text-sm text-muted-foreground">Pay when your groceries arrive</span></span>
                </label>
              </RadioGroup>
            </CardContent>
          </Card>
        </div>
        <Card className="h-fit lg:sticky lg:top-24">
          <CardHeader><CardTitle>Order summary</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {cart?.items.map((item) => <div key={item.productId} className="flex justify-between gap-3 text-sm"><span>{item.product.name} × {item.quantity}</span><span>{formatCurrency(item.price * item.quantity)}</span></div>)}
            <Separator />
            <div className="flex justify-between text-sm"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
            <div className="flex justify-between text-sm"><span>Delivery</span><span>{shippingFee ? formatCurrency(shippingFee) : "FREE"}</span></div>
            <div className="flex justify-between text-lg font-bold"><span>Total</span><span>{formatCurrency(total)}</span></div>
            <Button className="w-full" size="lg" onClick={handlePayment} disabled={!selectedAddressId || createOrder.isPending || createPaymentOrder.isPending || verifyPayment.isPending}>
              {createOrder.isPending || createPaymentOrder.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
              {paymentMethod === "cashfree_upi" ? "Pay securely with UPI" : "Place COD order"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">Secure checkout powered by Cashfree</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}