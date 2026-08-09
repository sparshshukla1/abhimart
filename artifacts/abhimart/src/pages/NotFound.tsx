import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ShoppingCart } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-6">
        <ShoppingCart className="w-12 h-12 text-muted-foreground opacity-50" />
      </div>
      <h1 className="text-4xl font-bold tracking-tight text-foreground mb-2">404</h1>
      <h2 className="text-2xl font-semibold text-muted-foreground mb-6">Page Not Found</h2>
      <p className="text-muted-foreground max-w-md mb-8">
        We couldn't find the page you're looking for. The link might be broken, or the page may have been removed.
      </p>
      <Link href="/">
        <Button size="lg" className="rounded-full px-8">
          Back to Home
        </Button>
      </Link>
    </div>
  );
}
