import { Link, useLocation, useParams } from "wouter";
import {
  getGetWishlistQueryKey,
  getListAddressesQueryKey,
  getListOrdersQueryKey,
  useAddToWishlist,
  useCreateAddress,
  useDeleteAddress,
  useGetMe,
  useGetOrder,
  useGetOrderInvoice,
  useGetWishlist,
  useListAddresses,
  useListOrders,
  useRemoveFromWishlist,
  useUpdateMe,
  type AddressInput,
} from "@abhimart/api-client";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/formatters";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useState } from "react";
import { UserRound } from "lucide-react";

function PageShell({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="container mx-auto max-w-6xl px-4 py-8"><p className="text-sm font-semibold uppercase tracking-widest text-primary">AbhiMart</p><h1 className="mb-8 mt-2 text-3xl font-bold">{title}</h1>{children}</div>;
}

export function WishlistPage() {
  const { data, isLoading } = useGetWishlist();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const remove = useRemoveFromWishlist({
    mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey() }) },
  });
  if (isLoading) return <PageShell title="Wishlist"><p>Loading your wishlist…</p></PageShell>;
  return <PageShell title="Wishlist"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{data?.products?.map((product) => <Card key={product.id}><img src={product.images[0]} alt={product.name} className="aspect-square w-full rounded-t-xl object-contain p-4" /><CardContent><h2 className="font-semibold">{product.name}</h2><p className="mt-2 font-bold">{formatCurrency(product.discountPrice ?? product.price)}</p><Button className="mt-4 w-full" onClick={() => { remove.mutate({ productId: product.id }); toast({ title: "Wishlist updated" }); }}>Remove</Button></CardContent></Card>)}</div>{!data?.products?.length && <Card><CardContent className="p-8 text-center text-muted-foreground">Your wishlist is empty.</CardContent></Card>}</PageShell>;
}

export function OrdersPage() {
  const { data, isLoading } = useListOrders(undefined, { query: { queryKey: getListOrdersQueryKey() } });
  if (isLoading) return <PageShell title="Your orders"><p>Loading orders…</p></PageShell>;
  return <PageShell title="Your orders"><div className="space-y-4">{data?.orders.map((order) => <Card key={order.id}><CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-bold">Order #{order.id.slice(-8).toUpperCase()}</p><p className="text-sm text-muted-foreground">{new Date(order.createdAt).toLocaleString()} · {order.items.length} items</p></div><div className="flex items-center gap-4"><span className="font-bold">{formatCurrency(order.total)}</span><span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold capitalize text-primary">{order.status}</span><Link href={`/orders/${order.id}`}><Button variant="outline">View</Button></Link></div></CardContent></Card>)}</div>{!data?.orders.length && <Card><CardContent className="p-8 text-center text-muted-foreground">No orders yet. <Link href="/products" className="text-primary underline">Start shopping</Link>.</CardContent></Card>}</PageShell>;
}

export function OrderDetailPage() {
  const { id = "" } = useParams<{ id: string }>();
  const { data, isLoading } = useGetOrder(id, { query: { queryKey: ["order", id], enabled: Boolean(id) } });
  if (isLoading) return <PageShell title="Order details"><p>Loading order…</p></PageShell>;
  if (!data) return <PageShell title="Order not found"><Link href="/orders"><Button>Back to orders</Button></Link></PageShell>;
  return <PageShell title={`Order #${data.id.slice(-8).toUpperCase()}`}><Card><CardHeader><CardTitle className="capitalize">{data.status} · {formatCurrency(data.total)}</CardTitle></CardHeader><CardContent className="space-y-4"><div className="space-y-2">{data.items.map((item) => <div key={item.productId} className="flex justify-between text-sm"><span>{item.name} × {item.quantity}</span><span>{formatCurrency(item.price * item.quantity)}</span></div>)}</div><Separator /><p className="text-sm text-muted-foreground">{data.shippingAddress.fullName}, {data.shippingAddress.street}, {data.shippingAddress.city} - {data.shippingAddress.pincode}</p><Link href={`/orders/${data.id}/invoice`}><Button>View invoice</Button></Link></CardContent></Card></PageShell>;
}

export function InvoicePage() {
  const { id = "" } = useParams<{ id: string }>();
  const { data, isLoading } = useGetOrderInvoice(id, { query: { queryKey: ["order-invoice", id], enabled: Boolean(id) } });
  if (isLoading) return <PageShell title="Invoice"><p>Loading invoice…</p></PageShell>;
  if (!data) return <PageShell title="Invoice unavailable"><p>We could not find this invoice.</p></PageShell>;
  return <PageShell title="Invoice"><Card><CardHeader><CardTitle>{data.invoiceNumber}</CardTitle></CardHeader><CardContent><p className="mb-6">{data.user.name} · {data.user.email}</p>{data.order.items.map((item) => <div key={item.productId} className="flex justify-between border-b py-3 text-sm"><span>{item.name} × {item.quantity}</span><span>{formatCurrency(item.price * item.quantity)}</span></div>)}<div className="flex justify-between pt-5 text-lg font-bold"><span>Total</span><span>{formatCurrency(data.order.total)}</span></div></CardContent></Card></PageShell>;
}

export function AddressesPage() {
  const { data, isLoading } = useListAddresses({ query: { queryKey: getListAddressesQueryKey() } });
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [form, setForm] = useState<AddressInput>({ fullName: "", phone: "", street: "", city: "", state: "", pincode: "" });
  const create = useCreateAddress({ mutation: { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListAddressesQueryKey() }); setForm({ fullName: "", phone: "", street: "", city: "", state: "", pincode: "" }); toast({ title: "Address saved" }); } } });
  const remove = useDeleteAddress({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getListAddressesQueryKey() }) } });
  return <PageShell title="Saved addresses"><div className="grid gap-6 lg:grid-cols-[1fr_360px]"><div className="space-y-4">{isLoading ? <p>Loading addresses…</p> : data?.map((address) => <Card key={address.id}><CardContent className="flex items-start justify-between gap-4 p-5"><div><p className="font-semibold">{address.fullName} {address.isDefault && <span className="ml-2 text-xs text-primary">DEFAULT</span>}</p><p className="text-sm text-muted-foreground">{address.street}, {address.city}, {address.state} - {address.pincode}<br />{address.phone}</p></div><Button variant="ghost" className="text-destructive" onClick={() => remove.mutate({ id: address.id })}>Remove</Button></CardContent></Card>)}{!data?.length && <Card><CardContent className="p-8 text-center text-muted-foreground">Add your first delivery address.</CardContent></Card>}</div><Card><CardHeader><CardTitle>Add address</CardTitle></CardHeader><CardContent><form className="space-y-3" onSubmit={(event) => { event.preventDefault(); create.mutate({ data: form }); }}><AddressField label="Full name" value={form.fullName} onChange={(value) => setForm({ ...form, fullName: value })} /><AddressField label="Phone" value={form.phone} onChange={(value) => setForm({ ...form, phone: value })} /><AddressField label="Street" value={form.street} onChange={(value) => setForm({ ...form, street: value })} /><div className="grid grid-cols-2 gap-3"><AddressField label="City" value={form.city} onChange={(value) => setForm({ ...form, city: value })} /><AddressField label="State" value={form.state} onChange={(value) => setForm({ ...form, state: value })} /></div><AddressField label="Pincode" value={form.pincode} onChange={(value) => setForm({ ...form, pincode: value })} /><Button className="w-full" disabled={create.isPending}>Save address</Button></form></CardContent></Card></div></PageShell>;
}

function AddressField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <div><Label>{label}</Label><Input className="mt-1" value={value} onChange={(event) => onChange(event.target.value)} required /></div>;
}

export function ProfilePage() {
  const { data } = useGetMe();
  const { login } = useAuth();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const update = useUpdateMe({ mutation: { onSuccess: (user) => { login(localStorage.getItem("abhimart_token") ?? "", user); toast({ title: "Profile updated" }); } } });
  if (!data) return <PageShell title="Profile"><p>Loading profile…</p></PageShell>;
  return <PageShell title="Your profile"><Card className="max-w-xl"><CardHeader><CardTitle className="flex items-center gap-2"><UserRound className="h-5 w-5 text-primary" />Account details</CardTitle></CardHeader><CardContent><form className="space-y-4" onSubmit={(event) => { event.preventDefault(); update.mutate({ data: { name: name || data.name } }); }}><div><Label>Name</Label><Input className="mt-1" defaultValue={data.name} onChange={(event) => setName(event.target.value)} /></div><div><Label>Email</Label><Input className="mt-1" value={data.email} disabled /></div><Button>Save changes</Button></form></CardContent></Card></PageShell>;
}