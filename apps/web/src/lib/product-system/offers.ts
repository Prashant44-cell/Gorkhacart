import { randomUUID } from "node:crypto";
import type { CashbackLifecycleStatus, ProductOffer } from "@gorkhakart/shared";
import { readAtomicJsonArray, writeAtomicJsonArray } from "./storage";
import { validateOfferPayload } from "./validation";
import { recordAdminAuditLog } from "./audit";

const OFFERS_FILE = "product_offers.json";
const CASHBACK_FILE = "cashback_ledger.json";

export interface EvaluatedOfferResult {
  offer: ProductOffer | null;
  instantDiscountNpr: number;
  cashbackAmountNpr: number;
  cashbackStatus: CashbackLifecycleStatus;
  rejectionReason?: string;
}

export interface CashbackLedgerRecord {
  id: string;
  orderNumber: string;
  customerId: string;
  offerId: string;
  offerTitle: string;
  paymentMethod: string;
  amountNpr: number;
  status: CashbackLifecycleStatus;
  providerRef?: string;
  createdAt: string;
  updatedAt: string;
}

export function isOfferCurrentlyValid(
  offer: ProductOffer,
  now: Date = new Date()
): boolean {
  if (!offer || !offer.isActive) return false;
  const startMs = new Date(offer.startsAt).getTime();
  const endMs = new Date(offer.endsAt).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return false;
  const currentMs = now.getTime();
  return currentMs >= startMs && currentMs <= endMs;
}

export function listOffers(filter?: {
  productId?: string;
  variantId?: string | null;
  activeOnly?: boolean;
  paymentMethod?: string;
  now?: Date;
}): ProductOffer[] {
  let offers = readAtomicJsonArray<ProductOffer>(OFFERS_FILE);
  const now = filter?.now ?? new Date();

  if (filter?.productId) {
    offers = offers.filter((o) => o.productId === filter.productId);
  }
  if (filter?.variantId) {
    offers = offers.filter((o) => !o.variantId || o.variantId === filter.variantId);
  }
  if (filter?.activeOnly) {
    offers = offers.filter((o) => isOfferCurrentlyValid(o, now));
  }
  if (filter?.paymentMethod && filter.paymentMethod !== "all") {
    const pm = filter.paymentMethod.toLowerCase();
    offers = offers.filter((o) => o.paymentMethod === "all" || o.paymentMethod === pm);
  }
  return offers;
}

export function getOfferById(offerId: string): ProductOffer | undefined {
  return readAtomicJsonArray<ProductOffer>(OFFERS_FILE).find((o) => o.id === offerId);
}

export function createAdminOffer(
  raw: unknown,
  actorId: string
): { success: boolean; offer?: ProductOffer; error?: string } {
  const check = validateOfferPayload(raw);
  if (!check.valid || !check.offer) {
    return { success: false, error: check.error };
  }

  const now = new Date().toISOString();
  const created: ProductOffer = {
    id: `off-${randomUUID().slice(0, 12)}`,
    ...check.offer,
    createdAt: now,
    updatedAt: now,
  };

  const existing = readAtomicJsonArray<ProductOffer>(OFFERS_FILE);
  writeAtomicJsonArray(OFFERS_FILE, [created, ...existing]);

  recordAdminAuditLog({
    actorId,
    action: "create_offer",
    entityType: "offer",
    entityId: created.id,
    summary: `Created ${created.offerType} offer '${created.title}' for product ${created.productId}`,
  });

  return { success: true, offer: created };
}

export function updateAdminOffer(
  offerId: string,
  rawPatch: Record<string, unknown>,
  actorId: string
): { success: boolean; offer?: ProductOffer; error?: string } {
  const existing = readAtomicJsonArray<ProductOffer>(OFFERS_FILE);
  const idx = existing.findIndex((o) => o.id === offerId);
  if (idx === -1) {
    return { success: false, error: "Offer not found." };
  }

  const merged = { ...existing[idx], ...rawPatch };
  const check = validateOfferPayload(merged);
  if (!check.valid || !check.offer) {
    return { success: false, error: check.error };
  }

  const updated: ProductOffer = {
    ...existing[idx],
    ...check.offer,
    id: existing[idx].id,
    createdAt: existing[idx].createdAt,
    updatedAt: new Date().toISOString(),
  };

  existing[idx] = updated;
  writeAtomicJsonArray(OFFERS_FILE, existing);

  recordAdminAuditLog({
    actorId,
    action: "update_offer",
    entityType: "offer",
    entityId: updated.id,
    summary: `Updated offer '${updated.title}' (active=${updated.isActive})`,
  });

  return { success: true, offer: updated };
}

export function deleteAdminOffer(
  offerId: string,
  actorId: string
): { success: boolean; error?: string } {
  const existing = readAtomicJsonArray<ProductOffer>(OFFERS_FILE);
  const target = existing.find((o) => o.id === offerId);
  if (!target) {
    return { success: false, error: "Offer not found." };
  }
  const filtered = existing.filter((o) => o.id !== offerId);
  writeAtomicJsonArray(OFFERS_FILE, filtered);

  recordAdminAuditLog({
    actorId,
    action: "delete_offer",
    entityType: "offer",
    entityId: offerId,
    summary: `Deleted offer '${target.title}' for product ${target.productId}`,
  });

  return { success: true };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Computes payable instant discount and non-payable cashback for an item/line subtotal
 * using ONLY active, valid server-side offers. Never deducts cashback from payable total.
 */
export function evaluateLineOffer(params: {
  productId: string;
  variantId?: string | null;
  lineSubtotalNpr: number;
  paymentMethod: string;
  requestedOfferId?: string;
  now?: Date;
}): EvaluatedOfferResult {
  const now = params.now ?? new Date();
  const pm = (params.paymentMethod || "cod").toLowerCase();

  let candidates = listOffers({
    productId: params.productId,
    variantId: params.variantId,
    activeOnly: true,
    paymentMethod: pm,
    now,
  });

  if (params.requestedOfferId) {
    const requested = getOfferById(params.requestedOfferId);
    if (!requested || requested.productId !== params.productId) {
      return {
        offer: null,
        instantDiscountNpr: 0,
        cashbackAmountNpr: 0,
        cashbackStatus: "NONE",
        rejectionReason: "Selected offer does not apply to this product.",
      };
    }
    if (!isOfferCurrentlyValid(requested, now)) {
      return {
        offer: null,
        instantDiscountNpr: 0,
        cashbackAmountNpr: 0,
        cashbackStatus: "NONE",
        rejectionReason: "Selected offer is inactive or expired.",
      };
    }
    if (requested.paymentMethod !== "all" && requested.paymentMethod !== pm) {
      return {
        offer: null,
        instantDiscountNpr: 0,
        cashbackAmountNpr: 0,
        cashbackStatus: "NONE",
        rejectionReason: `Offer requires ${requested.paymentMethod} payment.`,
      };
    }
    if (requested.variantId && params.variantId && requested.variantId !== params.variantId) {
      return {
        offer: null,
        instantDiscountNpr: 0,
        cashbackAmountNpr: 0,
        cashbackStatus: "NONE",
        rejectionReason: "Offer does not apply to selected variant.",
      };
    }
    candidates = [requested];
  }

  const eligible = candidates.filter((o) => params.lineSubtotalNpr >= o.minimumOrderNpr);
  if (eligible.length === 0) {
    return {
      offer: null,
      instantDiscountNpr: 0,
      cashbackAmountNpr: 0,
      cashbackStatus: "NONE",
      rejectionReason: params.requestedOfferId ? "Minimum order amount not met for selected offer." : undefined,
    };
  }

  let best: EvaluatedOfferResult = {
    offer: null,
    instantDiscountNpr: 0,
    cashbackAmountNpr: 0,
    cashbackStatus: "NONE",
  };

  for (const offer of eligible) {
    let instantDiscountNpr = 0;
    let cashbackAmountNpr = 0;

    if (offer.offerType === "PERCENT_DISCOUNT") {
      instantDiscountNpr = round2((params.lineSubtotalNpr * offer.discountValue) / 100);
    } else if (offer.offerType === "FLAT_DISCOUNT" || offer.offerType === "INSTANT_DISCOUNT") {
      instantDiscountNpr = round2(offer.discountValue);
    } else if (offer.offerType === "CASHBACK_PERCENT") {
      cashbackAmountNpr = round2((params.lineSubtotalNpr * offer.cashbackValue) / 100);
    } else if (offer.offerType === "CASHBACK_FLAT") {
      cashbackAmountNpr = round2(offer.cashbackValue);
    }

    if (offer.maximumDiscountNpr !== null && offer.maximumDiscountNpr !== undefined) {
      if (instantDiscountNpr > 0) {
        instantDiscountNpr = Math.min(instantDiscountNpr, offer.maximumDiscountNpr);
      }
      if (cashbackAmountNpr > 0) {
        cashbackAmountNpr = Math.min(cashbackAmountNpr, offer.maximumDiscountNpr);
      }
    }

    instantDiscountNpr = Math.min(instantDiscountNpr, round2(params.lineSubtotalNpr));
    const currentScore = instantDiscountNpr + cashbackAmountNpr;
    const bestScore = best.instantDiscountNpr + best.cashbackAmountNpr;
    if (currentScore > bestScore) {
      best = {
        offer,
        instantDiscountNpr,
        cashbackAmountNpr,
        cashbackStatus: cashbackAmountNpr > 0 ? "PENDING" : "NONE",
      };
    }
  }

  return best;
}

export function recordOrderCashback(input: {
  orderNumber: string;
  customerId: string;
  offerId: string;
  offerTitle: string;
  paymentMethod: string;
  amountNpr: number;
}): CashbackLedgerRecord {
  const records = readAtomicJsonArray<CashbackLedgerRecord>(CASHBACK_FILE);
  const now = new Date().toISOString();
  const record: CashbackLedgerRecord = {
    id: `cb-${randomUUID().slice(0, 10)}`,
    orderNumber: input.orderNumber,
    customerId: input.customerId,
    offerId: input.offerId,
    offerTitle: input.offerTitle,
    paymentMethod: input.paymentMethod,
    amountNpr: round2(input.amountNpr),
    status: "PENDING",
    createdAt: now,
    updatedAt: now,
  };
  writeAtomicJsonArray(CASHBACK_FILE, [record, ...records]);
  return record;
}

export function updateOrderCashbackStatus(
  orderNumber: string,
  status: CashbackLifecycleStatus,
  providerRef?: string
): CashbackLedgerRecord | null {
  const records = readAtomicJsonArray<CashbackLedgerRecord>(CASHBACK_FILE);
  const idx = records.findIndex((r) => r.orderNumber === orderNumber);
  if (idx === -1) return null;
  records[idx] = {
    ...records[idx],
    status,
    ...(providerRef ? { providerRef } : {}),
    updatedAt: new Date().toISOString(),
  };
  writeAtomicJsonArray(CASHBACK_FILE, records);
  return records[idx];
}

export function getOrderCashback(orderNumber: string): CashbackLedgerRecord | undefined {
  return readAtomicJsonArray<CashbackLedgerRecord>(CASHBACK_FILE).find(
    (r) => r.orderNumber === orderNumber
  );
}
