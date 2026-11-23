import { create } from "zustand";
import type { SellerShop } from "@gorkhakart/shared";
import { useCartStore } from "./cart-store";

export interface User { id: string; name: string; email: string; role: string; shop?: SellerShop }
export const PRESET_SELLER_SHOPS: SellerShop[] = [];

interface AuthState {
  token: string | null;
  user: User | null;
  ready: boolean;
  activeShop: SellerShop | null;
  sellerShops: SellerShop[];
  isAuthPortalOpen: boolean;
  setAuth: (token: string | undefined, user: User, shop?: SellerShop) => void;
  setActiveShop: (shop: SellerShop) => void;
  addSellerShop: (shop: SellerShop) => void;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  toggleAuthPortal: (open?: boolean) => void;
}

function clearPrivateStorage() {
  if (typeof window !== "undefined") {
    for (const key of ["token", "user", "active_shop", "custom_seller_shops"]) {
      localStorage.removeItem(key);
    }
  }
}

let revision = 0;

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  ready: false,
  activeShop: null,
  sellerShops: [],
  isAuthPortalOpen: false,

  setAuth: (_token, user) => {
    revision++;
    const prevUserId = get().user?.id;
    // Cart switching is strictly restricted to customer identities
    if (user.role === "customer" && prevUserId !== user.id) {
      useCartStore.getState().switchUserCart(user.id);
    }
    if (typeof window !== "undefined") {
      const accountId = user.role === "customer" ? user.id : "";
      localStorage.setItem("gk_customer_account_id", accountId);
      localStorage.setItem("gk_account_id", accountId);
      clearPrivateStorage();
    }
    set({ user, token: null, ready: true, activeShop: null, sellerShops: [], isAuthPortalOpen: false });
  },

  // Admin-only form context; selecting a shop never changes account permissions.
  setActiveShop: (shop) => {
    if (get().user?.role === "admin") set({ activeShop: shop });
  },

  addSellerShop: (shop) => {
    if (get().user?.role === "admin") {
      set((state) => ({
        activeShop: shop,
        sellerShops: [shop, ...state.sellerShops.filter((item) => item.id !== shop.id)],
      }));
    }
  },

  refresh: async () => {
    const current = revision;
    try {
      const response = await fetch("/api/auth/session", { cache: "no-store" });
      if (!response.ok) throw new Error("Session unavailable");
      const { user } = await response.json();
      if (current !== revision) return;

      const prevAccountId = typeof window !== "undefined"
        ? (localStorage.getItem("gk_customer_account_id") ?? localStorage.getItem("gk_account_id"))
        : null;
      const nextAccountId = (user?.role === "customer" ? user.id : "") || "";

      if (prevAccountId !== nextAccountId) {
        useCartStore.getState().switchUserCart(nextAccountId || null);
      }
      if (typeof window !== "undefined") {
        localStorage.setItem("gk_customer_account_id", nextAccountId);
        localStorage.setItem("gk_account_id", nextAccountId);
        clearPrivateStorage();
      }
      // Storefront auth store only accepts customer identities
      set({
        user: user?.role === "customer" ? user : null,
        ready: true,
        token: null,
        activeShop: null,
        sellerShops: [],
      });
    } catch {
      if (current !== revision) return;
      // Network resilience: do NOT wipe cart on session error. Set ready: true to continue safely.
      set({ ready: true });
    }
  },

  logout: async () => {
    const response = await fetch("/api/auth/logout", { method: "POST" });
    if (!response.ok) throw new Error("Logout failed. Please try again.");
    revision++;
    if (typeof window !== "undefined") {
      localStorage.setItem("gk_customer_account_id", "");
      localStorage.setItem("gk_account_id", "");
      clearPrivateStorage();
    }
    useCartStore.getState().switchUserCart(null);
    set({ token: null, user: null, ready: true, activeShop: null, sellerShops: [] });
    window.location.assign("/login");
  },

  toggleAuthPortal: (open) => set((state) => ({ isAuthPortalOpen: open ?? !state.isAuthPortalOpen })),
}));
