"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ShieldCheck,
  Truck,
  RotateCcw,
  Headphones,
  CreditCard
} from "lucide-react";
import { useLanguageStore } from "@/store/language-store";

export function Footer() {
  const pathname = usePathname();
  const { t } = useLanguageStore();

  // Suppress buyer storefront footer on administrative SaaS routes
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <footer className="w-full bg-surface-primary border-t border-border-default text-text-secondary text-xs mt-16">
      {/* Value Proposition Strip */}
      <div className="border-b border-border-default bg-surface-secondary py-6">
        <div className="container mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-surface-info-soft text-text-info border border-border-default flex items-center justify-center shrink-0">
              <Truck size={20} />
            </div>
            <div>
              <p className="font-bold text-text-primary text-sm">Nepal-wide Delivery</p>
              <p className="text-[11px] text-text-secondary">Fast shipping to all 77 districts</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-surface-success-soft text-text-success border border-border-default flex items-center justify-center shrink-0">
              <CreditCard size={20} />
            </div>
            <div>
              <p className="font-bold text-text-primary text-sm">Cash on Delivery & Wallets</p>
              <p className="text-[11px] text-text-secondary">Pay via COD, eSewa, Khalti or Cards</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-surface-info-soft text-text-info border border-border-default flex items-center justify-center shrink-0">
              <ShieldCheck size={20} />
            </div>
            <div>
              <p className="font-bold text-text-primary text-sm">100% Authentic Products</p>
              <p className="text-[11px] text-text-secondary">Product information & order support</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-surface-warning-soft text-text-warning border border-border-default flex items-center justify-center shrink-0">
              <RotateCcw size={20} />
            </div>
            <div>
              <p className="font-bold text-text-primary text-sm">7-Day Easy Returns</p>
              <p className="text-[11px] text-text-secondary">Hassle-free refunds & exchanges</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Multi-Column Directory */}
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8">
          {/* Column 1: Customer Care */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-text-primary uppercase tracking-wider">
              Customer Care
            </h3>
            <ul className="space-y-2 text-text-secondary">
              <li>
                <Link href="/help" className="hover:text-text-info transition-colors">
                  Help Center & FAQs
                </Link>
              </li>
              <li>
                <Link href="/help#how-to-buy" className="hover:text-text-info transition-colors">
                  How to Buy on Gorkhacart
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="hover:text-text-info transition-colors font-medium text-text-primary">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/refunds" className="hover:text-text-info transition-colors">
                  Returns & Refunds Policy
                </Link>
              </li>
              <li>
                <Link href="/help#contact" className="hover:text-text-info transition-colors">
                  Contact Us & Helpline
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Partner With Us */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-text-primary uppercase tracking-wider">
              Partner With Us
            </h3>
            <ul className="space-y-2 text-text-secondary">
              <li>
                <Link href="/about#corporate" className="hover:text-text-info transition-colors">
                  Sell on Gorkhacart
                </Link>
              </li>
              <li>
                <Link href="/catalog?tag=made-in-nepal" className="hover:text-text-info transition-colors">
                  Nepali Artisan Hub
                </Link>
              </li>
              <li>
                <Link href="/about#story" className="hover:text-text-info transition-colors">
                  Local Sourcing Ethics
                </Link>
              </li>
              <li>
                <Link href="/help#contact" className="hover:text-text-info transition-colors">
                  Supplier Enquiries
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: About Gorkhacart */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-text-primary uppercase tracking-wider">
              About Gorkhacart
            </h3>
            <ul className="space-y-2 text-text-secondary">
              <li>
                <Link href="/about" className="hover:text-text-info transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/about#story" className="hover:text-text-info transition-colors">
                  Our Nepali Roots & Story
                </Link>
              </li>
              <li>
                <Link href="/careers" className="hover:text-text-info transition-colors">
                  Careers in Tech
                </Link>
              </li>
              <li>
                <Link href="/about#corporate" className="hover:text-text-info transition-colors">
                  Company Information
                </Link>
              </li>
              <li>
                <Link href="/catalog?tag=made-in-nepal" className="hover:text-text-info transition-colors text-text-success font-medium">
                  🇳🇵 Made in Nepal Initiative
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Legal & Policies */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-text-primary uppercase tracking-wider">
              Legal & Policies
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-text-secondary">
              <li>
                <Link href="/terms" className="hover:text-text-info transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-text-info transition-colors">
                  Privacy Policy (Act 2075)
                </Link>
              </li>
              <li>
                <Link href="/refunds" className="hover:text-text-info transition-colors">
                  7-Day Return &amp; Refund Policy
                </Link>
              </li>
              <li>
                <Link href="/cookies" className="hover:text-text-info transition-colors">
                  Cookies &amp; Storage Policy
                </Link>
              </li>
              <li>
                <Link href="/accessibility" className="hover:text-text-info transition-colors">
                  Accessibility Statement
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 5: Web Platform Information & Social Channels */}
          <div className="space-y-3 col-span-2 md:col-span-1">
            <h3 className="text-sm font-bold text-text-primary uppercase tracking-wider">
              Web Platform
            </h3>
            <div className="p-3.5 bg-surface-info-soft rounded-xl border border-border-default space-y-1.5">
              <p className="font-bold text-text-primary text-xs">
                Direct Web Application
              </p>
              <p className="text-[11px] text-text-secondary leading-relaxed">
                Shop anytime directly in your browser. Responsive on mobile, tablet, and desktop with zero app install needed.
              </p>
            </div>

            <div className="pt-2">
              <p className="text-[11px] font-bold text-text-primary mb-2">Follow Us Across Nepal</p>
              <div className="flex gap-2">
                <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="w-7 h-7 rounded-full bg-surface-secondary hover:bg-surface-info-soft text-text-secondary hover:text-text-info border border-border-default flex items-center justify-center transition-colors" aria-label="Follow Gorkhacart on Facebook">
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </a>
                <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="w-7 h-7 rounded-full bg-surface-secondary hover:bg-surface-info-soft text-text-secondary hover:text-text-info border border-border-default flex items-center justify-center transition-colors" aria-label="Follow Gorkhacart on Instagram">
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </a>
                {/* <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className="w-7 h-7 rounded-full bg-surface-secondary hover:bg-surface-info-soft text-text-secondary hover:text-text-info border border-border-default flex items-center justify-center transition-colors" aria-label="Visit Gorkhacart on YouTube">
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                </a> */}
                <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="w-7 h-7 rounded-full bg-surface-secondary hover:bg-surface-info-soft text-text-secondary hover:text-text-info border border-border-default flex items-center justify-center transition-colors" aria-label="Follow Gorkhacart on X (formerly Twitter)">
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Corporate Legal Entity & Physical Address (Nepal Compliance) */}
        <div className="mt-8 pt-6 border-t border-border-default space-y-3 text-center">
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-text-secondary">
            <span>
              <strong>Company:</strong> Gorkhacart Nepal Private Limited
            </span>
            <span>
              <strong>PAN:</strong> 120384747
            </span>
            <span>
              <strong>Registered Office:</strong> Putalisadak, Ward No. 28, Kathmandu 44600, Nepal
            </span>
            <span>
              <strong>Helpline:</strong>{" "}
              <a href="tel:+9779828303038" className="font-bold text-text-primary hover:text-text-info underline">
                +9779828303038
              </a>
            </span>
          </div>

          <p className="text-xs sm:text-sm font-semibold text-text-primary flex items-center justify-center gap-1.5">
            <span>🇳🇵</span>
            <span>{t("footer.statement")}</span>
          </p>

          <div className="text-[11px] text-text-secondary space-y-1">
            <p>
              © {new Date().getFullYear()} Gorkhacart Nepal Private Limited. All Rights Reserved. Compliant with Nepal Consumer Protection Act 2075 &amp; The Privacy Act 2075.
            </p>
            <p className="text-text-muted text-[10px]">
              Typography: Inter (SIL Open Font License) • Icons: Lucide (ISC License) • Copyright &amp; DMCA Takedown: copyright@gorkhakart.com
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
