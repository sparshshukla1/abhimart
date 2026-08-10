import { Link } from "wouter";
import { Facebook, Twitter, Instagram, Youtube, ShoppingCart } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-card border-t border-border pt-12 pb-8 mt-auto">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 md:gap-12 mb-12">
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <div className="bg-primary text-primary-foreground p-1.5 rounded-lg">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <span className="text-xl font-bold tracking-tight text-primary">AbhiMart</span>
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed mb-6">
              India's fastest grocery delivery app. Get farm-fresh vegetables, dairy, meat, and everyday essentials delivered to your door in minutes.
            </p>
            <div className="flex items-center gap-4">
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                <Facebook className="w-5 h-5" />
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                <Instagram className="w-5 h-5" />
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors">
                <Youtube className="w-5 h-5" />
              </a>
            </div>
          </div>
          
          <div>
            <h3 className="font-semibold text-foreground mb-4">Categories</h3>
            <ul className="space-y-3">
              <li><Link href="/products?category=fruits-vegetables" className="text-sm text-muted-foreground hover:text-primary transition-colors">Fruits & Vegetables</Link></li>
              <li><Link href="/products?category=dairy-bakery" className="text-sm text-muted-foreground hover:text-primary transition-colors">Dairy & Bakery</Link></li>
              <li><Link href="/products?category=snacks-beverages" className="text-sm text-muted-foreground hover:text-primary transition-colors">Snacks & Beverages</Link></li>
              <li><Link href="/products?category=personal-care" className="text-sm text-muted-foreground hover:text-primary transition-colors">Personal Care</Link></li>
              <li><Link href="/products?category=home-essentials" className="text-sm text-muted-foreground hover:text-primary transition-colors">Home Essentials</Link></li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-semibold text-foreground mb-4">Quick Links</h3>
            <ul className="space-y-3">
              <li><Link href="/about" className="text-sm text-muted-foreground hover:text-primary transition-colors">About Us</Link></li>
              <li><Link href="/contact" className="text-sm text-muted-foreground hover:text-primary transition-colors">Contact Us</Link></li>
              <li><Link href="/careers" className="text-sm text-muted-foreground hover:text-primary transition-colors">Careers</Link></li>
              <li><Link href="/faq" className="text-sm text-muted-foreground hover:text-primary transition-colors">FAQ</Link></li>
              <li><Link href="/blog" className="text-sm text-muted-foreground hover:text-primary transition-colors">Blog</Link></li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-semibold text-foreground mb-4">Legal</h3>
            <ul className="space-y-3">
              <li><Link href="/terms" className="text-sm text-muted-foreground hover:text-primary transition-colors">Terms & Conditions</Link></li>
              <li><Link href="/privacy" className="text-sm text-muted-foreground hover:text-primary transition-colors">Privacy Policy</Link></li>
              <li><Link href="/shipping" className="text-sm text-muted-foreground hover:text-primary transition-colors">Shipping Policy</Link></li>
              <li><Link href="/refunds" className="text-sm text-muted-foreground hover:text-primary transition-colors">Refunds & Cancellations</Link></li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-border pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} AbhiMart Grocery. All rights reserved(OWNER--SPARSH SHUKLA).
          </p>
          <div className="flex gap-4">
            {/* Payment methods mock */}
            <div className="w-10 h-6 bg-muted rounded"></div>
            <div className="w-10 h-6 bg-muted rounded"></div>
            <div className="w-10 h-6 bg-muted rounded"></div>
            <div className="w-10 h-6 bg-muted rounded"></div>
          </div>
        </div>
      </div>
    </footer>
  );
}
