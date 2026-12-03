// ============================================================
// GorkhaKart — WhatsApp Order Notification Message & URL Helpers
// Pure shared client/server helper (zero Node-only imports)
// ============================================================

export interface WhatsAppOrderItemLike {
  name?: string;
  variantName?: string;
  sku?: string;
  quantity?: number;
  unitPriceNpr?: number;
  lineTotalNpr?: number;
}

export interface WhatsAppOrderLike {
  id?: string;
  orderNumber?: string;
  customerName?: string;
  customerEmail?: string;
  phone?: string;
  province?: string;
  city?: string;
  address?: string;
  status?: string;
  paymentMethod?: string;
  paymentStatus?: string;
  trackingNumber?: string;
  totalNpr?: number;
  totalAmount?: number;
  subtotalNpr?: number;
  shippingNpr?: number;
  deliveryFee?: number;
  taxNpr?: number;
  vatNpr?: number;
  createdAt?: string;
  items?: WhatsAppOrderItemLike[];
  shippingAddress?: {
    fullName?: string;
    phone?: string;
    province?: string;
    district?: string;
    municipality?: string;
    ward?: string;
    city?: string;
    address?: string;
    landmark?: string;
  };
}

export interface NormalizedOrderWhatsAppDetails {
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  landmark: string;
  items: Array<{
    name: string;
    quantity: number;
    lineTotalNpr: number;
  }>;
  totalQuantity: number;
  subtotalNpr: number;
  shippingNpr: number;
  taxNpr: number;
  totalNpr: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  trackingNumber: string;
  createdAt: string;
}

/**
 * Normalizes a phone number into WhatsApp-compatible digits (without leading '+').
 * Converts standard Nepal 10-digit numbers (98/97/96...) or 0-prefixed local numbers
 * into E.164 Nepal digits (977...), and preserves valid international numbers (8-15 digits).
 */
export function normalizeWhatsAppNumber(raw: unknown): string {
  if (typeof raw !== "string") return "";
  let digits = raw.replace(/[^0-9]/g, "");
  if (!digits) return "";

  if (digits.startsWith("00") && digits.length > 4) {
    digits = digits.slice(2);
  }

  // Strip local leading zero for 11-digit Nepal mobile format (098xxxxxxxx)
  if (digits.startsWith("0") && digits.length === 11 && /^09[6-9]/.test(digits)) {
    digits = digits.slice(1);
  }

  // 10-digit Nepal mobile (98/97/96...) -> prepend country code 977
  if (digits.length === 10 && /^9[6-9]\d{8}$/.test(digits)) {
    digits = `977${digits}`;
  }

  if (digits.length < 8 || digits.length > 15) {
    return "";
  }
  return digits;
}

export function formatWhatsAppDisplayNumber(rawOrNormalized: unknown): string {
  const digits = normalizeWhatsAppNumber(rawOrNormalized);
  return digits ? `+${digits}` : "";
}

function appendUniqueAddressPart(parts: string[], seenLower: Set<string>, raw?: string) {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value) return;
  const lower = value.toLowerCase();
  if (seenLower.has(lower)) return;
  seenLower.add(lower);
  parts.push(value);
}

/**
 * Extracts structured Name, Phone, Address, Items & Quantity, and totals from any order record shape.
 */
export function extractOrderSummaryForWhatsApp(
  order: WhatsAppOrderLike
): NormalizedOrderWhatsAppDetails {
  const shipping = order.shippingAddress || {};
  const customerName =
    shipping.fullName?.trim() ||
    order.customerName?.trim() ||
    "Customer";

  const phone =
    shipping.phone?.trim() ||
    order.phone?.trim() ||
    "Not provided";

  const addressParts: string[] = [];
  const seenParts = new Set<string>();
  appendUniqueAddressPart(addressParts, seenParts, shipping.address || order.address);
  if (shipping.ward?.trim()) {
    const wardText = /^ward\b/i.test(shipping.ward.trim())
      ? shipping.ward.trim()
      : `Ward ${shipping.ward.trim()}`;
    appendUniqueAddressPart(addressParts, seenParts, wardText);
  }
  appendUniqueAddressPart(addressParts, seenParts, shipping.municipality);
  appendUniqueAddressPart(addressParts, seenParts, shipping.city || order.city);
  appendUniqueAddressPart(addressParts, seenParts, shipping.district);
  appendUniqueAddressPart(addressParts, seenParts, shipping.province || order.province);

  const address = addressParts.length > 0 ? addressParts.join(", ") : "Nepal";
  const landmark = shipping.landmark?.trim() || "";

  const rawItems = Array.isArray(order.items) ? order.items : [];
  const items = rawItems.map((item) => {
    const qty = Math.max(1, Number(item.quantity || 1));
    const baseName = item.name?.trim() || item.sku?.trim() || "Marketplace Item";
    const fullName = item.variantName?.trim()
      ? `${baseName} (${item.variantName.trim()})`
      : baseName;
    const lineTotalNpr = Number(
      item.lineTotalNpr ?? (Number(item.unitPriceNpr || 0) * qty)
    );
    return {
      name: fullName,
      quantity: qty,
      lineTotalNpr: Number.isFinite(lineTotalNpr) ? lineTotalNpr : 0,
    };
  });

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalNpr = Number(order.totalNpr ?? order.totalAmount ?? 0);
  const subtotalNpr = Number(order.subtotalNpr ?? totalNpr);
  const shippingNpr = Number(order.shippingNpr ?? order.deliveryFee ?? 0);
  const taxNpr = Number(order.taxNpr ?? order.vatNpr ?? 0);

  return {
    orderNumber: order.orderNumber || order.id || "N/A",
    customerName,
    phone,
    address,
    landmark,
    items,
    totalQuantity,
    subtotalNpr: Number.isFinite(subtotalNpr) ? subtotalNpr : 0,
    shippingNpr: Number.isFinite(shippingNpr) ? shippingNpr : 0,
    taxNpr: Number.isFinite(taxNpr) ? taxNpr : 0,
    totalNpr: Number.isFinite(totalNpr) ? totalNpr : 0,
    paymentMethod: String(order.paymentMethod || "COD").toUpperCase(),
    paymentStatus: String(order.paymentStatus || "PENDING"),
    status: String(order.status || "confirmed"),
    trackingNumber: order.trackingNumber?.trim() || "",
    createdAt: order.createdAt || new Date().toISOString(),
  };
}

export interface FormatWhatsAppOrderOptions {
  eventLabel?: string;
  includeBreakdown?: boolean;
}

/**
 * Formats an order into a crisp, readable WhatsApp dispatch message.
 */
export function formatOrderWhatsAppMessage(
  order: WhatsAppOrderLike,
  options: FormatWhatsAppOrderOptions = {}
): string {
  const details = extractOrderSummaryForWhatsApp(order);
  const includeBreakdown = options.includeBreakdown !== false;
  const eventLabel = options.eventLabel?.trim() || `Order Status: ${details.status.toUpperCase()}`;

  const lines: string[] = [
    `*GorkhaKart Order Alert (#${details.orderNumber})*`,
    `Update: ${eventLabel}`,
    "",
    `Name: ${details.customerName}`,
    `Phone: ${details.phone}`,
    `Address: ${details.address}`,
  ];

  if (details.landmark) {
    lines.push(`Landmark: ${details.landmark}`);
  }

  lines.push("");
  if (details.items.length > 0) {
    lines.push("Items & Quantity:");
    for (const item of details.items) {
      const priceSuffix =
        includeBreakdown && item.lineTotalNpr > 0
          ? ` — Rs. ${item.lineTotalNpr.toLocaleString()}`
          : "";
      lines.push(`- ${item.name} | Qty: ${item.quantity}${priceSuffix}`);
    }
    lines.push(`Total Quantity: ${details.totalQuantity}`);
  } else {
    lines.push(`Quantity: ${details.totalQuantity || 1}`);
  }

  lines.push("");
  if (includeBreakdown) {
    lines.push(`Subtotal: Rs. ${details.subtotalNpr.toLocaleString()}`);
    lines.push(`Delivery: Rs. ${details.shippingNpr.toLocaleString()}`);
    if (details.taxNpr > 0) {
      lines.push(`Tax/VAT: Rs. ${details.taxNpr.toLocaleString()}`);
    }
  }
  lines.push(`Total Amount: Rs. ${details.totalNpr.toLocaleString()}`);
  lines.push(`Payment: ${details.paymentMethod} (${details.paymentStatus})`);
  lines.push(`Order Status: ${details.status}`);

  if (details.trackingNumber) {
    lines.push(`Tracking #: ${details.trackingNumber}`);
  }

  return lines.join("\n");
}

/**
 * Builds a fast-send WhatsApp Web / Mobile URL (`https://wa.me/...`).
 * Returns an empty string if the destination WhatsApp number is invalid.
 */
export function buildWhatsAppWebUrl(
  whatsappNumber: string,
  messageText: string
): string {
  const normalized = normalizeWhatsAppNumber(whatsappNumber);
  if (!normalized) return "";
  return `https://wa.me/${normalized}?text=${encodeURIComponent(messageText)}`;
}
