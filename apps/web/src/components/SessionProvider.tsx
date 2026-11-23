"use client";
import { useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
export function SessionProvider() {
  useEffect(() => {
    const refresh = () => { void useAuthStore.getState().refresh(); };
    const storage = (event: StorageEvent) => {
      if (event.key === "gk_account_id" || event.key === "gk_customer_account_id") refresh();
    };
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", storage);
    return () => { window.removeEventListener("focus", refresh); window.removeEventListener("storage", storage); };
  }, []);
  return null;
}
