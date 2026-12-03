import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Product, ProductVariant } from "@gorkhakart/shared";

export interface CartItem {
  product: Product;
  variantId?: string;
  sku?: string;
  selectedVariant?: ProductVariant;
  quantity: number;
}

export function getCartLineKey(item: Pick<CartItem, "product" | "variantId">): string {
  return `${item.product.id}::${item.variantId || "default"}`;
}

export function getCartLineUnitPrice(item: CartItem): number {
  return Number(item?.selectedVariant?.price ?? item?.product?.basePrice) || 0;
}

/** A cart snapshot can outlive a product's catalog availability. */
export function isCartItemUnavailable(item: CartItem): boolean {
  if (!item?.product?.isActive) return true;
  if (item.selectedVariant) {
    return item.selectedVariant.isActive === false || Number(item.selectedVariant.stock) <= 0;
  }
  return Number(item.product.totalStock) <= 0;
}

export interface CartTotals {
  subtotal: number;
  totalQuantity: number;
  isFreeDeliveryQualified: boolean;
  amountToFreeDelivery: number;
}

export function calculateCartTotals(items: CartItem[] = []): CartTotals {
  const safeItems = Array.isArray(items) ? items : [];
  const subtotal = safeItems.reduce(
    (sum, item) => sum + getCartLineUnitPrice(item) * (Number(item?.quantity) || 1),
    0
  );
  const totalQuantity = safeItems.reduce(
    (sum, item) => sum + (Number(item?.quantity) || 0),
    0
  );
  return {
    subtotal,
    totalQuantity,
    isFreeDeliveryQualified: subtotal >= 500,
    amountToFreeDelivery: Math.max(0, 500 - subtotal),
  };
}

export function getCartStorageKey(userId?: string | null): string {
  return `gorkhakart-cart-${userId ? userId : "guest"}`;
}

interface CartState {
  items: CartItem[];
  isDrawerOpen: boolean;
  isCheckoutOpen: boolean;
  hasHydrated: boolean;
  isRestoring: boolean;
  activeUserId: string | null;

  addItem: (product: Product, quantity?: number, variant?: ProductVariant | null) => void;
  removeItem: (productIdOrKey: string, variantId?: string) => void;
  updateQuantity: (productIdOrKey: string, quantity: number, variantId?: string) => void;
  clearCart: () => void;
  getTotal: () => number;
  toggleDrawer: (open?: boolean) => void;
  toggleCheckout: (open?: boolean) => void;

  hydrateCart: (userId?: string | null) => void;
  switchUserCart: (newUserId: string | null) => void;
}

function matchesLine(item: CartItem, productIdOrKey: string, variantId?: string): boolean {
  if (getCartLineKey(item) === productIdOrKey) return true;
  if (variantId !== undefined) {
    return item.product.id === productIdOrKey && (item.variantId || "") === variantId;
  }
  return item.product.id === productIdOrKey;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isDrawerOpen: false,
      isCheckoutOpen: false,
      hasHydrated: false,
      isRestoring: true,
      activeUserId: null,

      addItem: (product, quantity = 1, variant = null) => {
        set((state) => {
          const resolvedVariantId = variant?.id || undefined;
          const resolvedSku = variant?.sku || product.sku;
          const existingItem = state.items.find(
            (item) =>
              item.product.id === product.id &&
              (item.variantId || undefined) === resolvedVariantId
          );

          let newItems: CartItem[];
          if (existingItem) {
            newItems = state.items.map((item) =>
              item.product.id === product.id &&
              (item.variantId || undefined) === resolvedVariantId
                ? { ...item, quantity: item.quantity + quantity }
                : item
            );
          } else {
            newItems = [
              ...state.items,
              {
                product,
                variantId: resolvedVariantId,
                sku: resolvedSku,
                selectedVariant: variant ?? undefined,
                quantity,
              },
            ];
          }

          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(
                getCartStorageKey(state.activeUserId),
                JSON.stringify({ items: newItems })
              );
            } catch {}
          }

          return { items: newItems };
        });
      },

      removeItem: (productIdOrKey, variantId) => {
        set((state) => {
          const newItems = state.items.filter(
            (item) => !matchesLine(item, productIdOrKey, variantId)
          );
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(
                getCartStorageKey(state.activeUserId),
                JSON.stringify({ items: newItems })
              );
            } catch {}
          }
          return { items: newItems };
        });
      },

      updateQuantity: (productIdOrKey, quantity, variantId) => {
        if (quantity <= 0) {
          get().removeItem(productIdOrKey, variantId);
          return;
        }
        set((state) => {
          const newItems = state.items.map((item) =>
            matchesLine(item, productIdOrKey, variantId) ? { ...item, quantity } : item
          );
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(
                getCartStorageKey(state.activeUserId),
                JSON.stringify({ items: newItems })
              );
            } catch {}
          }
          return { items: newItems };
        });
      },

      clearCart: () => {
        set((state) => {
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(
                getCartStorageKey(state.activeUserId),
                JSON.stringify({ items: [] })
              );
            } catch {}
          }
          return { items: [] };
        });
      },

      getTotal: () => calculateCartTotals(get().items).subtotal,

      toggleDrawer: (open) =>
        set((state) => ({
          isDrawerOpen: open !== undefined ? open : !state.isDrawerOpen,
        })),

      toggleCheckout: (open) =>
        set((state) => ({
          isCheckoutOpen: open !== undefined ? open : !state.isCheckoutOpen,
        })),

      hydrateCart: (userId = null) => {
        if (typeof window === "undefined") return;
        const key = getCartStorageKey(userId);
        let storedData: { items: CartItem[] } | null = null;
        try {
          const raw = localStorage.getItem(key);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed?.items)) {
              storedData = { items: parsed.items };
            }
          } else if (!localStorage.getItem("gorkhakart-cart-migrated")) {
            const legacyRaw = localStorage.getItem("gorkhakart-cart");
            if (legacyRaw) {
              const parsed = JSON.parse(legacyRaw);
              if (parsed?.state?.items && Array.isArray(parsed.state.items)) {
                storedData = { items: parsed.state.items };
                localStorage.setItem(key, JSON.stringify(storedData));
                localStorage.setItem("gorkhakart-cart-migrated", "true");
              }
            }
          }
        } catch {
          storedData = null;
        }

        set({
          items: storedData?.items || [],
          activeUserId: userId,
          hasHydrated: true,
          isRestoring: false,
        });
      },

      switchUserCart: (newUserId: string | null) => {
        if (typeof window === "undefined") return;
        const currentUserId = get().activeUserId;
        const currentItems = get().items;

        if (get().hasHydrated) {
          const currentKey = getCartStorageKey(currentUserId);
          try {
            localStorage.setItem(currentKey, JSON.stringify({ items: currentItems }));
          } catch {}
        }

        if (!currentUserId && newUserId) {
          const userKey = getCartStorageKey(newUserId);
          let userItems: CartItem[] = [];
          try {
            const rawUser = localStorage.getItem(userKey);
            if (rawUser) {
              const parsed = JSON.parse(rawUser);
              if (Array.isArray(parsed?.items)) {
                userItems = parsed.items;
              }
            }
          } catch {}

          const merged = [...userItems];
          for (const gItem of currentItems) {
            const idx = merged.findIndex(
              (m) =>
                m.product.id === gItem.product.id &&
                (m.variantId || undefined) === (gItem.variantId || undefined)
            );
            if (idx >= 0) {
              merged[idx] = {
                ...merged[idx],
                quantity: merged[idx].quantity + gItem.quantity,
              };
            } else {
              merged.push(gItem);
            }
          }

          try {
            localStorage.removeItem(getCartStorageKey(null));
            localStorage.setItem(userKey, JSON.stringify({ items: merged }));
            localStorage.setItem("gorkhakart-cart-migrated", "true");
          } catch {}

          set({
            items: merged,
            activeUserId: newUserId,
            hasHydrated: true,
            isRestoring: false,
          });
          return;
        }

        get().hydrateCart(newUserId);
      },
    }),
    {
      name: "gorkhakart-cart",
      skipHydration: true,
      partialize: (state) => ({ items: state.items }),
    }
  )
);
