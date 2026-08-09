import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useListProducts, useListCategories, ListProductsSort } from "@abhimart/api-client";
import { ProductCard } from "@/components/product/ProductCard";
import { useDebounce } from "@/hooks/useDebounce";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { 
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";

export default function Products() {
  const [location, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  
  const initialSearch = searchParams.get("search") || "";
  const initialCategory = searchParams.get("category") || "all";
  const initialSort = (searchParams.get("sort") as ListProductsSort) || "newest";
  
  const [searchInput, setSearchInput] = useState(initialSearch);
  const debouncedSearch = useDebounce(searchInput, 300);
  
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState<ListProductsSort>(initialSort);
  const [priceRange, setPriceRange] = useState([0, 5000]);
  const debouncedPriceRange = useDebounce(priceRange, 500);

  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (category && category !== "all") params.set("category", category);
    if (sort && sort !== "newest") params.set("sort", sort);
    
    const newSearch = params.toString();
    const newPath = newSearch ? `/products?${newSearch}` : "/products";
    
    // Only update if it actually changed to prevent infinite loops
    if (window.location.search !== `?${newSearch}` && window.location.search !== newSearch) {
      setLocation(newPath, { replace: true });
    }
  }, [debouncedSearch, category, sort, setLocation]);

  const { data: categories } = useListCategories();
  
  const { data: productsData, isLoading } = useListProducts({
    search: debouncedSearch || undefined,
    category: category !== "all" ? category : undefined,
    sort,
    minPrice: debouncedPriceRange[0] > 0 ? debouncedPriceRange[0] : undefined,
    maxPrice: debouncedPriceRange[1] < 5000 ? debouncedPriceRange[1] : undefined,
    limit: 50, // Load a bunch for the demo
  });

  const clearFilters = () => {
    setSearchInput("");
    setCategory("all");
    setSort("newest");
    setPriceRange([0, 5000]);
  };

  const hasActiveFilters = debouncedSearch || category !== "all" || sort !== "newest" || priceRange[0] > 0 || priceRange[1] < 5000;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row gap-6">
        
        {/* Desktop Sidebar Filters */}
        <aside className="hidden md:flex flex-col w-64 shrink-0 gap-8">
          <div>
            <h3 className="font-semibold mb-4 text-lg">Categories</h3>
            <div className="space-y-2">
              <button 
                onClick={() => setCategory("all")}
                className={`block text-left w-full text-sm py-1 transition-colors ${category === "all" ? "text-primary font-bold" : "text-muted-foreground hover:text-foreground"}`}
              >
                All Products
              </button>
              {categories?.map((cat) => (
                <button 
                  key={cat.id}
                  onClick={() => setCategory(cat.slug)}
                  className={`block text-left w-full text-sm py-1 transition-colors ${category === cat.slug ? "text-primary font-bold" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-4 text-lg">Price Range</h3>
            <Slider
              defaultValue={[0, 5000]}
              max={5000}
              step={10}
              value={priceRange}
              onValueChange={setPriceRange}
              className="mb-4"
            />
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>₹{priceRange[0]}</span>
              <span>₹{priceRange[1]}{priceRange[1] === 5000 ? "+" : ""}</span>
            </div>
          </div>
          
          {hasActiveFilters && (
            <Button variant="outline" onClick={clearFilters} className="w-full">
              Clear Filters
            </Button>
          )}
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              {category !== "all" 
                ? categories?.find(c => c.slug === category)?.name || "Products"
                : "All Products"}
              {productsData?.pagination && (
                <span className="text-muted-foreground text-lg ml-2 font-normal">
                  ({productsData.pagination.total})
                </span>
              )}
            </h1>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input 
                  placeholder="Search products..." 
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="pl-9 h-10 bg-background"
                />
              </div>

              <div className="hidden sm:block w-40">
                <Select value={sort} onValueChange={(val) => setSort(val as ListProductsSort)}>
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest Arrivals</SelectItem>
                    <SelectItem value="price_asc">Price: Low to High</SelectItem>
                    <SelectItem value="price_desc">Price: High to Low</SelectItem>
                    <SelectItem value="rating">Highest Rated</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {/* Mobile Filter Sheet */}
              <div className="sm:hidden">
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="icon" className="h-10 w-10 shrink-0">
                      <SlidersHorizontal className="w-4 h-4" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="right">
                    <SheetHeader className="mb-6">
                      <SheetTitle>Filters</SheetTitle>
                      <SheetDescription>Refine your product search</SheetDescription>
                    </SheetHeader>
                    
                    <div className="space-y-6">
                      <div>
                        <h3 className="font-medium mb-3">Sort By</h3>
                        <Select value={sort} onValueChange={(val) => setSort(val as ListProductsSort)}>
                          <SelectTrigger>
                            <SelectValue placeholder="Sort by" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="newest">Newest Arrivals</SelectItem>
                            <SelectItem value="price_asc">Price: Low to High</SelectItem>
                            <SelectItem value="price_desc">Price: High to Low</SelectItem>
                            <SelectItem value="rating">Highest Rated</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <h3 className="font-medium mb-3">Categories</h3>
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                          <button 
                            onClick={() => setCategory("all")}
                            className={`block text-left w-full text-sm py-1 ${category === "all" ? "text-primary font-bold" : "text-muted-foreground"}`}
                          >
                            All Products
                          </button>
                          {categories?.map((cat) => (
                            <button 
                              key={cat.id}
                              onClick={() => setCategory(cat.slug)}
                              className={`block text-left w-full text-sm py-1 ${category === cat.slug ? "text-primary font-bold" : "text-muted-foreground"}`}
                            >
                              {cat.name}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h3 className="font-medium mb-3">Price Range</h3>
                        <Slider
                          defaultValue={[0, 5000]}
                          max={5000}
                          step={10}
                          value={priceRange}
                          onValueChange={setPriceRange}
                          className="mb-4"
                        />
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                          <span>₹{priceRange[0]}</span>
                          <span>₹{priceRange[1]}{priceRange[1] === 5000 ? "+" : ""}</span>
                        </div>
                      </div>
                      
                      {hasActiveFilters && (
                        <Button variant="outline" onClick={clearFilters} className="w-full">
                          Clear Filters
                        </Button>
                      )}
                    </div>
                  </SheetContent>
                </Sheet>
              </div>
            </div>
          </div>

          {/* Active filters display */}
          {hasActiveFilters && (
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-sm text-muted-foreground mr-2">Active filters:</span>
              {debouncedSearch && (
                <Badge variant="secondary" className="flex items-center gap-1 rounded-full px-3 py-1">
                  "{debouncedSearch}"
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setSearchInput("")} />
                </Badge>
              )}
              {category !== "all" && (
                <Badge variant="secondary" className="flex items-center gap-1 rounded-full px-3 py-1">
                  {categories?.find(c => c.slug === category)?.name || category}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setCategory("all")} />
                </Badge>
              )}
              {(priceRange[0] > 0 || priceRange[1] < 5000) && (
                <Badge variant="secondary" className="flex items-center gap-1 rounded-full px-3 py-1">
                  ₹{priceRange[0]} - ₹{priceRange[1]}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setPriceRange([0, 5000])} />
                </Badge>
              )}
              <Button variant="ghost" size="sm" onClick={clearFilters} className="h-6 text-xs text-muted-foreground">
                Clear all
              </Button>
            </div>
          )}

          {/* Products Grid */}
          {isLoading ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                <Skeleton key={i} className="h-80 w-full rounded-xl" />
              ))}
            </div>
          ) : productsData?.products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center border rounded-xl bg-card border-dashed">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                <Search className="w-8 h-8 text-muted-foreground opacity-50" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No products found</h3>
              <p className="text-muted-foreground max-w-sm mb-6">
                We couldn't find any products matching your current filters. Try changing your search or category.
              </p>
              <Button onClick={clearFilters}>Clear All Filters</Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
              {productsData?.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
