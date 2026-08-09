import { Link } from "wouter";
import { Product, useAddToCart } from "@abhimart/api-client";
import { useAuth } from "@/context/AuthContext";
import { formatCurrency } from "@/lib/formatters";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, Plus, Minus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetCartQueryKey } from "@abhimart/api-client";

type ProductCardProps = {
  product: Product;
};

export function ProductCard({ product }: ProductCardProps) {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  
  const addToCartMutation = useAddToCart({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast({
          title: "Added to cart",
          description: `${product.name} added to your cart.`,
        });
      },
      onError: () => {
        toast({
          title: "Failed to add",
          description: "Could not add item to cart. Please try again.",
          variant: "destructive",
        });
      },
      onSettled: () => setIsAdding(false)
    }
  });

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigating to product detail
    e.stopPropagation();
    
    if (!isAuthenticated) {
      toast({
        title: "Login required",
        description: "Please login to add items to your cart.",
        variant: "default",
      });
      return;
    }
    
    setIsAdding(true);
    addToCartMutation.mutate({ data: { productId: product.id, quantity: 1 } });
  };

  const discountPercent = product.discountPrice 
    ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
    : 0;

  return (
    <Link href={`/products/${product.id}`}>
      <Card className="h-full flex flex-col hover-elevate transition-all duration-300 border-border/50 overflow-hidden group cursor-pointer">
        <div className="relative aspect-square p-4 bg-muted/20 flex items-center justify-center">
          {discountPercent > 0 && (
            <Badge className="absolute top-3 left-3 bg-secondary text-secondary-foreground hover:bg-secondary font-bold z-10">
              {discountPercent}% OFF
            </Badge>
          )}
          <img
            src={product.images[0] || "https://placehold.co/400x400/png?text=No+Image"}
            alt={product.name}
            className="object-contain w-full h-full max-h-48 group-hover:scale-105 transition-transform duration-500 mix-blend-multiply"
          />
        </div>
        
        <CardContent className="p-4 flex-1 flex flex-col gap-2">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium mb-1">
            <span>{product.deliveryTime || "15 mins"}</span>
            {product.rating > 0 && (
              <>
                <span>•</span>
                <span className="flex items-center text-yellow-500">
                  <Star className="w-3.5 h-3.5 fill-current mr-0.5" />
                  {product.rating.toFixed(1)}
                </span>
              </>
            )}
          </div>
          
          <h3 className="font-semibold text-foreground line-clamp-2 leading-tight group-hover:text-primary transition-colors">
            {product.name}
          </h3>
          
          <p className="text-xs text-muted-foreground line-clamp-1 mt-auto">
            {product.brand}
          </p>
        </CardContent>
        
        <CardFooter className="p-4 pt-0 flex items-center justify-between mt-auto">
          <div className="flex flex-col">
            <span className="font-bold text-base">
              {formatCurrency(product.discountPrice || product.price)}
            </span>
            {product.discountPrice && (
              <span className="text-xs text-muted-foreground line-through">
                {formatCurrency(product.price)}
              </span>
            )}
          </div>
          
          <Button 
            size="sm" 
            className="rounded-full h-8 px-4 font-semibold shadow-sm"
            onClick={handleAddToCart}
            disabled={isAdding || product.stock <= 0}
          >
            {isAdding ? "..." : product.stock > 0 ? "Add" : "Out of Stock"}
          </Button>
        </CardFooter>
      </Card>
    </Link>
  );
}
