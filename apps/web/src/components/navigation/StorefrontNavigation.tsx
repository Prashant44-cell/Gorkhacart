"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { MainHeader } from "./MainHeader";
import { CategoryNavBar } from "./CategoryNavBar";
import { MobileNavigationDrawer } from "./MobileNavigationDrawer";

export function StorefrontNavigation() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Suppress buyer storefront chrome on administrative SaaS routes
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <>
      {/* Fixed/Sticky Unified Storefront Navbar (MainHeader + CategoryNavBar) */}
      <div className="sticky top-0 z-40 w-full bg-surface-header shadow-xs">
        <MainHeader onMobileMenuToggle={() => setIsMobileMenuOpen(true)} />
        <CategoryNavBar />
      </div>

      <MobileNavigationDrawer
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />
    </>
  );
}
