"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, Truck } from "lucide-react";

const FOOTER_COLUMNS = [
  {
    title: "Customer Care",
    links: [
      { label: "Help Center & FAQs", href: "/help" },
      { label: "How to Buy", href: "/help#how-to-buy" },
      { label: "Track Your Order", href: "/track-order" },
      { label: "Returns & Refunds", href: "/refunds" },
      { label: "Contact Us", href: "/help#contact" },
    ],
  },
  {
    title: "Explore Gorkhacart",
    links: [
      { label: "About Gorkhacart", href: "/about" },
      { label: "Browse Products", href: "/catalog" },
      { label: "Made in Nepal Products", href: "/catalog?tag=made-in-nepal" },
      { label: "My Account", href: "/profile" },
    ],
  },
  {
    title: "Policies & Accessibility",
    links: [
      { label: "Terms & Conditions", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Cookies & Storage Policy", href: "/cookies" },
      { label: "Accessibility Statement", href: "/accessibility" },
    ],
  },
] as const;

export function Footer() {
  const pathname = usePathname();

  // Suppress buyer storefront footer on administrative SaaS routes
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <footer className="w-full mt-2 relative isolate overflow-hidden text-text-secondary transition-colors duration-300">
      {/* Seamless feathered backdrop & tint transition blending into the storefront background */}
      <div
        aria-hidden="true"
        style={{
          maskImage: "linear-gradient(to bottom, transparent 0%, black 56px)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 56px)",
        }}
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-surface-page/75 via-surface-primary/88 to-surface-accent-soft/85 dark:from-surface-page/85 dark:via-surface-primary/92 dark:to-surface-secondary/95 backdrop-blur-md transition-all duration-300"
      />
      <div className="container mx-auto px-6 sm:px-8 pt-14 pb-10 max-w-6xl space-y-6">
        {/* Brand Wordmark & Tagline */}
        <div className="space-y-1">
          <Link
            href="/"
            className="inline-flex items-baseline font-outfit font-extrabold text-2xl sm:text-3xl tracking-tight leading-none transition-transform duration-200 ease-out hover:translate-x-0.5 focus-visible:outline-2 focus-visible:outline-focus-ring rounded"
          >
            <span className="text-text-primary">Gorkha</span>
            <span className="text-gk-orange">cart</span>
          </Link>
          <p className="text-sm text-text-primary/80 font-medium">
            Built in Nepal. Shop online.
          </p>
        </div>

        {/* 3-Column Navigation Directory */}
        <div className="pt-6 border-t border-border-default grid grid-cols-1 sm:grid-cols-3 gap-8">
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.title} className="space-y-3.5">
              <h3 className="text-base font-bold text-text-primary tracking-tight">
                {column.title}
              </h3>
              <ul className="space-y-2.5">
                {column.links.map((item) => (
                  <li key={item.href + item.label}>
                    <Link
                      href={item.href}
                      className="inline-flex items-center text-sm text-text-primary/85 hover:text-text-accent transition-all duration-200 ease-out hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-focus-ring rounded"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Payment & Delivery Info Strip */}
        <div className="border-y border-border-default py-4 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 text-sm text-text-primary">
          <div className="inline-flex items-center gap-2.5 font-bold group transition-colors duration-200">
            <Box
              size={22}
              strokeWidth={1.6}
              className="text-text-primary shrink-0 transition-transform duration-200 ease-out group-hover:scale-105"
              aria-hidden="true"
            />
            <span>Cash on Delivery</span>
          </div>

          <span
            className="hidden sm:block h-5 w-px bg-border-default/80"
            aria-hidden="true"
          />

          <div className="inline-flex items-center gap-2.5 group transition-colors duration-200">
            <Truck
              size={22}
              strokeWidth={1.6}
              className="text-text-primary shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1"
              aria-hidden="true"
            />
            <span className="font-medium text-text-primary">
              Delivery availability and charges confirmed at checkout
            </span>
          </div>
        </div>

        {/* Bottom Copyright */}
        <p className="text-xs sm:text-sm text-text-secondary">
          &copy; {new Date().getFullYear()} Gorkhacart
        </p>
      </div>
    </footer>
  );
}
