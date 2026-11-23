"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { TopUtilityBar } from "./TopUtilityBar";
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
      <TopUtilityBar />
      <MainHeader onMobileMenuToggle={() => setIsMobileMenuOpen(true)} />
      <CategoryNavBar />
      
      <MobileNavigationDrawer
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />
    </>
  );
}
