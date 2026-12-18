"use client";

import { usePathname } from "next/navigation";
import { cn } from "cn";

export default function HomePage() {
  const pathname = usePathname();
  const isAuthPage = pathname === "/signin" || pathname === "/signup";

  return (
    <div className="min-h-screen bg-warm-ivory">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <a href="/" className="flex items-center">
              <img src="/logo.png" alt="Bechedaw" className="h-8 w-auto" />
              <span className="text-xl font-bold text-burgundy">Bechedaw.com</span>
            </a>
            <nav className="flex items-center space-x-8">
              <a href="/" className="text-burgundy hover:text-burgundy/80">Home</a>
              <a href="/browse" className="text-burgundy hover:text-burgundy/80">Browse Listings</a>
              <a href="/categories" className="text-burgundy hover:text-burgundy/80">Categories</a>
              <a href="/about" className="text-burgundy hover:text-burgundy/80">About Us</a>
              <a href="/contact" className="text-burgundy hover:text-burgundy/80">Contact</a>
            </nav>
            <div className="flex items-center">
              <input 
                type="text" 
                placeholder="Search products..." 
                className="rounded-full px-3 py-2 border border-burgundy/20 focus:outline-none focus:ring-2 focus:ring-burgundy"
              />
              <select className="ml-2 rounded-full px-3 py-2 border border-burgundy/20 bg-white focus:outline-none focus:ring-2 focus:ring-burgundy">
                <option>Wally</option>
                <option>Guest</option>
              </select>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero Section */}
        <section className="mb-20">
          <div className="max-w-3xl mx-auto">
            <h1 className="text-4xl sm:text-5xl font-bold text-charcoal sm:text-4xl/60 leading-tight sm:tracking-tight">
              Discover pre-loved treasures, find something you love, and give great things a second life on Bechedaw.
            </h1>
            <p className="mt-4 text-lg text-charcoal/70 sm:text-base max-w-2xl">
              Join thousands of people who are rediscovering the joy of finding hidden gems. 
              Whether you're looking for fashion, electronics, home goods, or unique treasures, 
              Bechedaw has something special waiting for you.
            </p>
            <div className="mt-6 flex items-center gap-4">
              <button className="bg-burgundy text-white px-6 py-3 rounded-full font-medium hover:bg-burgundy/90 transition-colors">
                Create Account
              </button>
              <a href="/signin" className="text-burgundy hover:underline">
                Sign In
              </a>
            </div>
          </div>
        </section>

        {/* Featured Listings */}
        <section className="mb-20">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-2xl font-semibold text-charcoal mb-6">Featured Listings</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Sample featured listings would go here */}
            </div>
          </div>
        </section>

        {/* Categories */}
        <section className="mb-20">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-2xl font-semibold text-charcoal mb-6">Browse by Category</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Category cards would go here */}
            </div>
          </div>
        </section>

        {/* Call to Action */}
        <section className="mb-20">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-2xl font-semibold text-charcoal mb-6">Get the Best Deals</h2>
            <p className="text-lg text-charcoal/70 mb-4">
              Don't miss out on amazing deals. Sign up for our newsletter to get exclusive offers.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <input 
                type="email" 
                placeholder="Enter your email" 
                className="flex-1 px-4 py-2 rounded-lg border border-burgundy/20 focus:outline-none focus:ring-2 focus:ring-burgundy"
              />
              <button className="bg-burgundy text-white px-6 py-3 rounded-full font-medium hover:bg-burgundy/90 transition-colors">
                Subscribe
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-burgundy text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-xl font-semibold mb-4">Get new finds in your inbox</h3>
              <p className="text-sm text-burgundy/60 mb-4">
                Subscribe for fresh listings and selling tips.
              </p>
              <form className="flex items-center gap-2">
                <input 
                  type="email" 
                  placeholder="Enter your email" 
                  className="flex-1 px-4 py-2 rounded-lg border border-burgundy/20 w-full md:w-80 sm:w-96 lg:w-96 focus:outline-none focus:ring-2 focus:ring-burgundy"
                />
                <button 
                  type="submit" 
                  className="bg-white text-burgundy px-6 py-2 rounded-lg font-medium hover:bg-burgundy/60 transition-colors"
                >
                  Subscribe
                </button>
              </form>
            </div>
            <div className="text-center mt-8">
              <p className="text-sm text-burgundy/60">
                © 2026 Bechedaw. All rights reserved.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}