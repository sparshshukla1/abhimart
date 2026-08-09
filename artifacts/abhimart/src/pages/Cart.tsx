import { Link, useLocation } from "wouter";
import { 
  useGetCart, 
  useUpdateCartItem, 
  useRemoveFromCart, 
  useClearCart, 
  useValidateCoupon,
  getGetCartQueryKey
} from "@abhimart/api-client";
import { useAuth } from "@/context/AuthContext";
import { formatCurrency } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Plus, Minus, ShoppingBag, ArrowRight, Tag } from "lucide-react";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Cart() {
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{code: string, discount: number} | null>(null);

  const { data: cart, isLoading } = useGetCart({
    query: {
      enabled: isAuthenticated,
      queryKey: getGetCartQueryKey()
    }
  });

  const updateItemMutation = useUpdateCartItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
      }
    }
  });

  const removeItemMutation = useRemoveFromCart({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast({ title: "Item removed" });
      }
    }
  });

  const clearCartMutation = useClearCart({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast({ title: "Cart cleared" });
      }
    }
  });

  const validateCouponMutation = useValidateCoupon({
    mutation: {
      onSuccess: (data) => {
        setAppliedCoupon({ code: data.coupon.code, discount: data.discount });
        toast({ title: "Coupon applied!", description: `You saved ${formatCurrency(data.discount)}` });
      },
      onError: (error: any) => {
        setAppliedCoupon(null);
        toast({ 
          title: "Invalid coupon", 
          description: error?.data?.error || "This coupon is invalid or expired.",
          variant: "destructive" 
        });
      }
    }
  });

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-20 flex flex-col items-center text-center">
        <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mb-6">
          <ShoppingBag className="w-12 h-12 text-primary" />
        </div>
        <h2 className="text-3xl font-bold tracking-tight mb-4">Your cart is waiting</h2>
        <p className="text-muted-foreground max-w-md mb-8">
          Please login to view your cart and start shopping for fresh groceries.
        </p>
        <Link href="/login">
          <Button size="lg" className="rounded-full px-8 font-semibold">Login to Shop</Button>
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold tracking-tight mb-8">Shopping Cart</h1>
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-32 w-full rounded-2xl" />
            ))}
          </div>
          <div>
            <Skeleton className="h-80 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-20 flex flex-col items-center text-center">
        <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-6">
          <ShoppingBag className="w-12 h-12 text-muted-foreground" />
        </div>
        <h2 className="text-3xl font-bold tracking-tight mb-4">Your cart is empty</h2>
        <p className="text-muted-foreground max-w-md mb-8">
          Looks like you haven't added anything to your cart yet. Discover our fresh groceries and amazing deals!
        </p>
        <Link href="/products">
          <Button size="lg" className="rounded-full px-8 font-semibold">Start Shopping</Button>
        </Link>
      </div>
    );
  }

  const updateQuantity = (productId: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    updateItemMutation.mutate({ productId, data: { quantity: newQuantity } });
  };

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    validateCouponMutation.mutate({ data: { code: couponCode, cartTotal: cart.subtotal } });
  };

  const deliveryFee = cart.subtotal > 500 ? 0 : 49;
  const discount = appliedCoupon?.discount || 0;
  const total = cart.subtotal + deliveryFee - discount;

  const handleCheckout = () => {
    // Store coupon in sessionStorage so checkout page can use it
    if (appliedCoupon) {
      sessionStorage.setItem('abhimart_coupon', appliedCoupon.code);
    } else {
      sessionStorage.removeItem('abhimart_coupon');
    }
    setLocation("/checkout");
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Shopping Cart ({cart.itemCount})</h1>
        <Button 
          variant="ghost" 
          className="text-muted-foreground hover:text-destructive text-sm"
          onClick={() => clearCartMutation.mutate()}
          disabled={clearCartMutation.isPending}
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Clear Cart
        </Button>
      </div>
      
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {cart.items.map((item) => (
            <div key={item.productId} className="flex gap-4 bg-card border rounded-2xl p-4 md:p-6 items-center shadow-sm">
              <Link href={`/products/${item.productId}`} className="shrink-0">
                <div className="w-20 h-20 md:w-24 md:h-24 bg-muted/30 rounded-xl p-2 flex items-center justify-center border">
                  <img 
                    src={item.product.images[0] || "https://placehold.co/100x100"} 
                    alt={item.product.name} 
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                </div>
              </Link>
              
              <div className="flex-1 min-w-0">
                <Link href={`/products/${item.productId}`}>
                  <h3 className="font-semibold text-foreground line-clamp-2 hover:text-primary transition-colors">
                    {item.product.name}
                  </h3>
                </Link>
                <p className="text-sm text-muted-foreground mt-1">{item.product.deliveryTime}</p>
                
                <div className="flex items-center justify-between mt-3">
                  <div className="font-bold text-lg">
                    {formatCurrency(item.price)}
                  </div>
                  
                  <div className="flex items-center gap-2 md:gap-4">
                    <div className="flex items-center border rounded-full bg-background h-9">
                      <button 
                        className="w-8 h-full flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-50"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        disabled={item.quantity <= 1 || updateItemMutation.isPending}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center font-medium text-sm">{item.quantity}</span>
                      <button 
                        className="w-8 h-full flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-50"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        disabled={item.quantity >= item.product.stock || updateItemMutation.isPending}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-muted-foreground hover:text-destructive h-9 w-9 rounded-full"
                      onClick={() => removeItemMutation.mutate({ productId: item.productId })}
                      disabled={removeItemMutation.isPending}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <div className="bg-card border rounded-2xl p-6 shadow-sm sticky top-24">
            <h3 className="font-bold text-lg mb-4">Order Summary</h3>
            
            {/* Coupon Code */}
            <div className="mb-6">
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input 
                    placeholder="Coupon code" 
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    className="pl-9 bg-background h-10"
                    disabled={!!appliedCoupon}
                  />
                </div>
                {appliedCoupon ? (
                  <Button 
                    type="button"
                    variant="outline" 
                    className="text-destructive border-destructive hover:bg-destructive/10 shrink-0 h-10"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponCode("");
                    }}
                  >
                    Remove
                  </Button>
                ) : (
                  <Button type="submit" variant="secondary" className="shrink-0 h-10" disabled={!couponCode || validateCouponMutation.isPending}>
                    Apply
                  </Button>
                )}
              </form>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-medium">{formatCurrency(cart.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Delivery Fee</span>
                <span className="font-medium">
                  {deliveryFee === 0 ? <span className="text-primary font-bold">FREE</span> : formatCurrency(deliveryFee)}
                </span>
              </div>
              {deliveryFee > 0 && (
                <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded-md">
                  Add {formatCurrency(500 - cart.subtotal)} more for free delivery
                </div>
              )}
              {appliedCoupon && (
                <div className="flex justify-between text-secondary">
                  <span>Coupon Discount ({appliedCoupon.code})</span>
                  <span className="font-bold">-{formatCurrency(appliedCoupon.discount)}</span>
                </div>
              )}
            </div>
            
            <Separator className="my-4" />
            
            <div className="flex justify-between items-center mb-6">
              <span className="font-bold text-lg">Total</span>
              <span className="font-black text-2xl text-foreground">{formatCurrency(total)}</span>
            </div>
            
            <Button size="lg" className="w-full rounded-full font-bold h-12" onClick={handleCheckout}>
              Checkout <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
