import { useState } from "react";
import { useParams, Link } from "wouter";
import { 
  useGetProduct, 
  useGetRelatedProducts, 
  useAddToCart,
  useGetWishlist,
  useAddToWishlist,
  useRemoveFromWishlist,
  useAddRecentlyViewed,
  getGetCartQueryKey,
  getGetWishlistQueryKey
} from "@abhimart/api-client";
import { useAuth } from "@/context/AuthContext";
import { formatCurrency } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Star, Minus, Plus, ShoppingCart, Heart, ShieldCheck, Truck, RotateCcw } from "lucide-react";
import { ProductCard } from "@/components/product/ProductCard";
import { useEffect } from "react";

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);

  // Queries
  const { data: product, isLoading, isError } = useGetProduct(id, {
    query: {
      enabled: !!id,
      queryKey: ["/api/products", id] as const
    }
  });

  const { data: relatedProducts, isLoading: isRelatedLoading } = useGetRelatedProducts(id, {
    query: {
      enabled: !!id,
      queryKey: ["/api/products", id, "related"] as const
    }
  });

  const { data: wishlist } = useGetWishlist({
    query: {
      enabled: isAuthenticated,
      queryKey: getGetWishlistQueryKey()
    }
  });

  // Track recently viewed
  const addRecentlyViewed = useAddRecentlyViewed();
  useEffect(() => {
    if (id && product && isAuthenticated) {
      addRecentlyViewed.mutate({ data: { productId: id } });
    }
  }, [id, product, isAuthenticated, addRecentlyViewed]);

  const isInWishlist = wishlist?.products.some(p => p.id === id);

  // Mutations
  const addToCartMutation = useAddToCart({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast({
          title: "Added to cart",
          description: `${quantity}x ${product?.name} added to your cart.`,
        });
        setQuantity(1);
      }
    }
  });

  const addToWishlistMutation = useAddToWishlist({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey() });
        toast({ title: "Added to wishlist" });
      }
    }
  });

  const removeFromWishlistMutation = useRemoveFromWishlist({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey() });
        toast({ title: "Removed from wishlist" });
      }
    }
  });

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast({ title: "Login required", description: "Please login to add items to your cart." });
      return;
    }
    addToCartMutation.mutate({ data: { productId: id, quantity } });
  };

  const toggleWishlist = () => {
    if (!isAuthenticated) {
      toast({ title: "Login required", description: "Please login to manage your wishlist." });
      return;
    }
    if (isInWishlist) {
      removeFromWishlistMutation.mutate({ productId: id });
    } else {
      addToWishlistMutation.mutate({ data: { productId: id } });
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid md:grid-cols-2 gap-8 md:gap-12">
          <div className="space-y-4">
            <Skeleton className="aspect-square w-full rounded-2xl" />
            <div className="flex gap-4">
              {[1, 2, 3, 4].map(i => <Skeleton key={i} className="w-20 h-20 rounded-xl" />)}
            </div>
          </div>
          <div className="space-y-6">
            <Skeleton className="h-8 w-24 rounded-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-6 w-32" />
            <div className="pt-6 space-y-4">
              <Skeleton className="h-24 w-full" />
              <div className="flex gap-4">
                <Skeleton className="h-14 w-32 rounded-full" />
                <Skeleton className="h-14 flex-1 rounded-full" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold mb-4">Product not found</h2>
        <p className="text-muted-foreground mb-8">The product you are looking for does not exist or has been removed.</p>
        <Link href="/products">
          <Button>Back to Products</Button>
        </Link>
      </div>
    );
  }

  const discountPercent = product.discountPrice 
    ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
    : 0;

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Product Top Section */}
      <div className="grid md:grid-cols-2 gap-8 md:gap-12 mb-16">
        {/* Images */}
        <div className="space-y-4">
          <div className="relative aspect-square bg-muted/20 rounded-3xl p-8 flex items-center justify-center border">
            {discountPercent > 0 && (
              <Badge className="absolute top-6 left-6 bg-secondary text-secondary-foreground hover:bg-secondary font-bold text-sm px-3 py-1 z-10">
                {discountPercent}% OFF
              </Badge>
            )}
            <img 
              src={product.images[selectedImage] || "https://placehold.co/800x800/png?text=No+Image"} 
              alt={product.name} 
              className="w-full h-full object-contain mix-blend-multiply"
            />
            <Button 
              variant="outline" 
              size="icon" 
              className={`absolute top-6 right-6 rounded-full w-12 h-12 shadow-sm ${isInWishlist ? 'text-destructive border-destructive bg-destructive/5' : 'text-muted-foreground'}`}
              onClick={toggleWishlist}
            >
              <Heart className={`w-6 h-6 ${isInWishlist ? 'fill-current' : ''}`} />
            </Button>
          </div>
          
          {product.images.length > 1 && (
            <div className="flex gap-4 overflow-x-auto pb-2 snap-x">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(idx)}
                  className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 flex-shrink-0 snap-start bg-muted/20 p-2 ${
                    selectedImage === idx ? "border-primary" : "border-transparent hover:border-border"
                  }`}
                >
                  <img src={img} alt={`Thumb ${idx}`} className="w-full h-full object-contain mix-blend-multiply" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col">
          <div className="mb-4">
            <Link href={`/products?category=${product.categoryId}`} className="text-primary font-medium hover:underline text-sm uppercase tracking-wider">
              {product.category}
            </Link>
          </div>
          
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-2 text-foreground">
            {product.name}
          </h1>
          
          <div className="flex items-center gap-4 mb-6 text-sm">
            <span className="text-muted-foreground">Brand: <span className="font-semibold text-foreground">{product.brand}</span></span>
            {product.rating > 0 && (
              <>
                <span className="text-border">|</span>
                <div className="flex items-center text-yellow-500">
                  <Star className="w-4 h-4 fill-current mr-1" />
                  <span className="font-semibold text-foreground mr-1">{product.rating.toFixed(1)}</span>
                  <span className="text-muted-foreground">({product.reviewCount} reviews)</span>
                </div>
              </>
            )}
          </div>

          <div className="flex items-end gap-3 mb-8">
            <span className="text-4xl font-black text-foreground tracking-tight">
              {formatCurrency(product.discountPrice || product.price)}
            </span>
            {product.discountPrice && (
              <span className="text-xl text-muted-foreground line-through font-medium mb-1">
                {formatCurrency(product.price)}
              </span>
            )}
          </div>

          <div className="prose prose-sm md:prose-base dark:prose-invert mb-8 text-muted-foreground">
            <p>{product.description}</p>
          </div>

          <div className="bg-muted/30 border rounded-2xl p-6 mb-8 grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <Truck className="w-5 h-5" />
              </div>
              <div className="text-sm">
                <p className="font-semibold">{product.deliveryTime}</p>
                <p className="text-muted-foreground">Fast delivery</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="text-sm">
                <p className="font-semibold">Quality Assured</p>
                <p className="text-muted-foreground">100% genuine</p>
              </div>
            </div>
          </div>

          <div className="mt-auto flex gap-4">
            <div className="flex items-center border-2 border-input rounded-full h-14 bg-background">
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-full rounded-l-full rounded-r-none px-4"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1}
              >
                <Minus className="w-5 h-5" />
              </Button>
              <div className="w-12 text-center font-bold text-lg">{quantity}</div>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-full rounded-r-full rounded-l-none px-4"
                onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                disabled={quantity >= product.stock}
              >
                <Plus className="w-5 h-5" />
              </Button>
            </div>
            <Button 
              size="lg" 
              className="h-14 flex-1 rounded-full font-bold text-lg"
              onClick={handleAddToCart}
              disabled={addToCartMutation.isPending || product.stock <= 0}
            >
              <ShoppingCart className="w-5 h-5 mr-2" />
              {product.stock > 0 ? "Add to Cart" : "Out of Stock"}
            </Button>
          </div>
          {product.stock > 0 && product.stock < 10 && (
            <p className="text-destructive text-sm font-medium mt-3">
              Only {product.stock} items left in stock!
            </p>
          )}
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts && relatedProducts.length > 0 && (
        <section className="py-12 border-t">
          <h2 className="text-2xl font-bold tracking-tight mb-8">You might also like</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
            {relatedProducts.slice(0, 5).map(rp => (
              <ProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
