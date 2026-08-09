import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, ArrowRight, Zap, ShieldCheck, Clock } from "lucide-react";
import {
  useGetBestSellers,
  useGetFeaturedProducts,
  useGetFlashSale,
  useGetNewArrivals,
  useGetPopularProducts,
  useListCategories,
} from "@abhimart/api-client";
import { ProductCard } from "@/components/product/ProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import { useState, useEffect } from "react";
import { useIntersectionObserver } from "@/hooks/useIntersectionObserver";
import { useLocation } from "wouter";

export default function Home() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: categories, isLoading: isCategoriesLoading } = useListCategories();
  const { data: featuredProducts, isLoading: isFeaturedLoading } = useGetFeaturedProducts();
  const { data: bestSellerProducts, isLoading: isBestSellerLoading } = useGetBestSellers();
  const { data: newArrivalProducts, isLoading: isNewArrivalLoading } = useGetNewArrivals();
  const { data: flashSaleProducts, isLoading: isFlashSaleLoading } = useGetFlashSale();
  const { data: popularProducts, isLoading: isPopularLoading } = useGetPopularProducts();

  // Simple infinite scroll for popular products since API returns all at once
  const [visiblePopularCount, setVisiblePopularCount] = useState(8);
  const { ref: loadMoreRef, isIntersecting } = useIntersectionObserver({ threshold: 0.5 });

  useEffect(() => {
    if (isIntersecting && popularProducts && visiblePopularCount < popularProducts.length) {
      // Simulate network delay for infinite scroll feel
      const timer = setTimeout(() => {
        setVisiblePopularCount(prev => Math.min(prev + 8, popularProducts.length));
      }, 500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isIntersecting, popularProducts, visiblePopularCount]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setLocation(`/products?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  const visiblePopular = popularProducts?.slice(0, visiblePopularCount) || [];

  return (
    <div className="flex flex-col w-full">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary/10 via-primary/5 to-background pt-16 pb-20 px-4">
        <div className="container mx-auto grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-semibold">
              <Zap className="w-4 h-4" />
              <span>India's fastest delivery</span>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground leading-tight">
              Fresh groceries, <br />
              <span className="text-primary">delivered in minutes.</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-lg">
              Get farm-fresh vegetables, dairy, meat, and everyday essentials delivered right to your door.
            </p>
            
            <form onSubmit={handleSearch} className="flex gap-2 max-w-md mt-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search for apples, milk, bread..." 
                  className="pl-10 h-12 rounded-full border-muted-foreground/30 bg-background shadow-sm"
                />
              </div>
              <Button type="submit" size="lg" className="rounded-full h-12 px-6">
                Search
              </Button>
            </form>
            
            <div className="flex items-center gap-6 pt-4 text-sm font-medium text-muted-foreground">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-primary" />
                <span>15 min delivery</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" />
                <span>100% Quality guarantee</span>
              </div>
            </div>
          </div>
          
          <div className="hidden md:block relative h-[400px]">
            {/* Abstract composition for hero since we don't have a real image */}
            <div className="absolute inset-0 bg-primary/20 rounded-full blur-3xl opacity-50 animate-pulse"></div>
            <div className="absolute top-10 right-10 w-64 h-64 bg-secondary/20 rounded-full blur-2xl opacity-60"></div>
            <div className="relative h-full w-full rounded-2xl bg-card border shadow-2xl p-6 flex flex-col justify-between overflow-hidden">
              <div className="flex justify-between items-start">
                <div className="w-24 h-8 bg-muted rounded-full animate-pulse"></div>
                <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center">
                  <Zap className="w-6 h-6 text-primary" />
                </div>
              </div>
              <div className="space-y-3">
                <div className="w-3/4 h-6 bg-muted rounded-md animate-pulse"></div>
                <div className="w-1/2 h-4 bg-muted rounded-md animate-pulse"></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="aspect-square bg-muted rounded-xl animate-pulse"></div>
                <div className="aspect-square bg-muted rounded-xl animate-pulse"></div>
                <div className="aspect-square bg-muted rounded-xl animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-12 container mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold tracking-tight">Shop by Category</h2>
          <Link href="/products" className="text-primary font-medium flex items-center gap-1 hover:underline">
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        
        {isCategoriesLoading ? (
          <div className="flex overflow-x-auto gap-4 pb-4">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <Skeleton key={i} className="w-24 h-32 rounded-xl flex-shrink-0" />
            ))}
          </div>
        ) : (
          <div className="flex overflow-x-auto gap-4 pb-4 snap-x no-scrollbar">
            {categories?.map((category) => (
              <Link key={category.id} href={`/products?category=${category.slug}`}>
                <div className="flex flex-col items-center gap-3 min-w-[100px] cursor-pointer group snap-start">
                  <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-muted flex items-center justify-center overflow-hidden border-2 border-transparent group-hover:border-primary transition-all p-2">
                    <img 
                      src={category.image || "https://placehold.co/100x100/png?text=Category"} 
                      alt={category.name}
                      className="w-full h-full object-contain mix-blend-multiply group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                  <span className="text-sm font-medium text-center group-hover:text-primary transition-colors">
                    {category.name}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Products */}
      <section className="py-12 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold tracking-tight">Featured for You</h2>
          </div>
          
          {isFeaturedLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
              {[1, 2, 3, 4, 5].map(i => (
                <Skeleton key={i} className="h-72 w-full rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
              {featuredProducts?.slice(0, 5).map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Promotional Banner */}
      <section className="py-12 container mx-auto px-4">
        <div className="bg-gradient-to-r from-secondary to-orange-400 rounded-2xl p-8 md:p-12 text-secondary-foreground flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-4 max-w-xl">
            <Badge className="bg-white/20 hover:bg-white/20 text-white border-none font-bold px-3 py-1">Weekend Special</Badge>
            <h2 className="text-3xl md:text-4xl font-extrabold leading-tight">Get 20% OFF on your first fresh produce order!</h2>
            <p className="text-white/90 text-lg">Use code <span className="font-bold bg-white/20 px-2 py-1 rounded">FRESH20</span> at checkout.</p>
          </div>
          <Link href="/products?category=fruits-vegetables">
            <Button size="lg" variant="secondary" className="rounded-full bg-white text-secondary hover:bg-white/90 font-bold px-8 h-14">
              Shop Fresh Now
            </Button>
          </Link>
        </div>
      </section>

      <CatalogSection
        title="Best Sellers"
        products={bestSellerProducts}
        isLoading={isBestSellerLoading}
        accent="bg-background"
      />

      <CatalogSection
        title="New Arrivals"
        products={newArrivalProducts}
        isLoading={isNewArrivalLoading}
        accent="bg-muted/30"
      />

      <CatalogSection
        title="Flash Sale"
        products={flashSaleProducts}
        isLoading={isFlashSaleLoading}
        accent="bg-background"
      />

      {/* Popular Products (Infinite Scroll Target) */}
      <section className="py-12 container mx-auto px-4 mb-12">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold tracking-tight">Popular Right Now</h2>
        </div>
        
        {isPopularLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
              <Skeleton key={i} className="h-72 w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
              {visiblePopular.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            
            {popularProducts && visiblePopularCount < popularProducts.length && (
              <div ref={loadMoreRef} className="py-12 flex justify-center">
                <div className="flex flex-col items-center gap-2">
                  <Skeleton className="w-8 h-8 rounded-full animate-bounce" />
                  <span className="text-sm text-muted-foreground font-medium">Loading more fresh items...</span>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function CatalogSection({
  title,
  products,
  isLoading,
  accent,
}: {
  title: string;
  products?: import("@abhimart/api-client").Product[];
  isLoading: boolean;
  accent: string;
}) {
  return (
    <section className={`py-12 ${accent}`}>
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
          <Link href="/products" className="text-primary font-medium hover:underline">
            View all
          </Link>
        </div>
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
            {[1, 2, 3, 4, 5].map((item) => (
              <Skeleton key={item} className="h-72 w-full rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
            {products?.slice(0, 5).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// Ensure Badge is available, importing dynamically or creating a simple one if needed
function Badge({ children, className }: { children: React.ReactNode, className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${className}`}>
      {children}
    </span>
  );
}
