"use client";

import { useEffect, useRef } from "react";
import { useCartStore } from "@/store/cart-store";
import { useAuthStore } from "@/store/authStore";

export function CartHydrationProvider({ children }: { children?: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const ready = useAuthStore((s) => s.ready);
  const isHydratedRef = useRef(false);

  useEffect(() => {
    if (!isHydratedRef.current) {
      isHydratedRef.current = true;
      if (ready) {
        useCartStore.getState().hydrateCart(user?.id || null);
      } else {
        useCartStore.getState().hydrateCart(null);
      }
      return;
    }

    if (ready) {
      useCartStore.getState().switchUserCart(user?.id || null);
    }
  }, [user?.id, ready]);

  return <>{children}</>;
}
