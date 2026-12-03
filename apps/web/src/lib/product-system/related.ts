import type { Product } from "@gorkhakart/shared";
import { webCatalogStore } from "@/lib/catalog-store";
import { getProductEventEngagementMap } from "./events";

/**
 * Deterministic related-product resolver based on category, subcategory, brand,
 * specification overlap, inventory health, and real product events.
 * Strictly filters out inactive, soft-deleted, unavailable, current, and admin-blocked products.
 */
export function getRelatedProductsDeterministic(
  productIdOrSku: string,
  limit = 4
): Product[] {
  const current = webCatalogStore.getProductByIdOrSku(productIdOrSku, true);
  if (!current) return [];

  const blocked = new Set((current.blockedRelatedIds || []).map((id) => id.trim().toLowerCase()));
  const allActive = webCatalogStore.getProducts({ includeInactive: false });
  const engagement = getProductEventEngagementMap();

  const currentSpecs = current.specs || {};
  const currentSpecKeys = new Set(Object.keys(currentSpecs).map((k) => k.toLowerCase()));

  const candidates = allActive.filter((p) => {
    if (p.id === current.id) return false;
    if (p.sku && current.sku && p.sku.toLowerCase() === current.sku.toLowerCase()) return false;
    if (!p.isActive || p.status === "INACTIVE" || p.status === "DRAFT" || p.status === "ARCHIVED") {
      return false;
    }
    if (p.deletedAt) return false;
    if ((p.totalStock ?? 0) <= 0) return false;
    if (blocked.has(p.id.toLowerCase()) || (p.sku && blocked.has(p.sku.toLowerCase()))) return false;
    return true;
  });

  const scored = candidates.map((candidate) => {
    let score = 0;

    if (
      candidate.category &&
      current.category &&
      candidate.category.trim().toLowerCase() === current.category.trim().toLowerCase()
    ) {
      score += 40;
    }

    if (
      candidate.subcategory &&
      current.subcategory &&
      candidate.subcategory.trim().toLowerCase() === current.subcategory.trim().toLowerCase()
    ) {
      score += 25;
    }

    if (
      candidate.brand &&
      current.brand &&
      candidate.brand.trim().toLowerCase() === current.brand.trim().toLowerCase()
    ) {
      score += 15;
    }

    // Spec attribute overlap
    const candSpecs = candidate.specs || {};
    let specMatches = 0;
    for (const [k, v] of Object.entries(candSpecs)) {
      if (currentSpecKeys.has(k.toLowerCase())) {
        specMatches += 3;
        if (String(v).toLowerCase() === String(currentSpecs[k] ?? "").toLowerCase()) {
          specMatches += 3;
        }
      }
    }
    score += Math.min(18, specMatches);

    // Inventory health bonus
    if ((candidate.totalStock ?? 0) >= 5) score += 8;
    else if ((candidate.totalStock ?? 0) > 0) score += 3;

    // Customer engagement signals (real recorded events)
    const ev = engagement.get(candidate.id);
    if (ev) {
      score += Math.min(15, ev.orders * 4 + ev.adds * 2 + Math.floor(ev.views / 5));
    }

    return { product: candidate, score };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const dateDiff = (b.product.createdAt || "").localeCompare(a.product.createdAt || "");
    if (dateDiff !== 0) return dateDiff;
    return a.product.id.localeCompare(b.product.id);
  });

  return scored.slice(0, Math.max(1, limit)).map((s) => s.product);
}
