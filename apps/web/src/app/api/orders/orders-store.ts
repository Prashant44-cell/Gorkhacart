import fs from "node:fs";
import path from "node:path";
import { resolveDataDir } from "@/lib/data-dir";
import {
  calculateNepalTax,
  reserveStock,
  recordSellerSettlement,
  recordPaymentTransaction,
  PaymentMethod,
  NepalTaxCalculation,
} from "@gorkhakart/shared";

// ============================================================
// Gorkhacart — Central Multi-Vendor Orders & Tax Store
// ============================================================

export interface OrderItemRecord {
  id: string;
  productId?: string;
  variantId?: string;
  sku: string;
  name: string;
  variantName?: string;
  category: string;
  sellerId: string;
  quantity: number;
  unitPriceNpr: number;
  unitPriceCents: number;
  taxSnapshot: NepalTaxCalculation;
  offerSnapshot?: {
    offerId: string;
    title: string;
    offerType: string;
    paymentMethod: string;
    instantDiscountNpr: number;
    cashbackAmountNpr: number;
  } | null;
  lineGrossNpr: number;
  lineDiscountNpr?: number;
  lineVatNpr: number;
  lineExciseNpr: number;
  lineTotalNpr: number;
}

export interface MarketplaceOrder {
  id: string;
  orderNumber: string;
  idempotencyKey?: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  province: string;
  city: string;
  status: "pending_payment" | "confirmed" | "shipped" | "delivered" | "cancelled" | "refunded";
  totalCents: number;
  totalNpr: number;
  subtotalNpr: number;
  discountNpr?: number;
  cashbackAmountNpr?: number;
  cashbackStatus?: "NONE" | "PENDING" | "VERIFIED" | "REJECTED" | "CREDITED";
  shippingCents: number;
  shippingNpr: number;
  taxCents: number;
  taxNpr: number;
  vatNpr: number;
  exciseNpr: number;
  paymentMethod: PaymentMethod;
  paymentStatus: "PAID" | "PENDING_PAYMENT" | "PENDING_COD_CONFIRMATION" | "REFUNDED";
  trackingNumber?: string;
  shippingAddress: {
    fullName: string;
    phone: string;
    province: string;
    city: string;
    address: string;
  };
  items: OrderItemRecord[];
  createdAt: string;
  updatedAt: string;
}

const ordersStore: MarketplaceOrder[] = [];
const ordersFile = () => path.join(resolveDataDir(), "orders.json");
function readOrders(): MarketplaceOrder[] {
  if (!fs.existsSync(ordersFile())) return [];
  const raw = fs.readFileSync(ordersFile(), "utf8");
  if (!raw.trim()) return [];
  let records: unknown;
  try {
    records = JSON.parse(raw);
  } catch {
    throw new Error("Order storage is unavailable");
  }
  if (!Array.isArray(records)) throw new Error("Order storage is unavailable");
  return records.map(o => ({
    ...o,
    totalCents: o.totalCents ?? Math.round(o.totalAmount * 100), totalNpr: o.totalNpr ?? o.totalAmount,
    subtotalNpr: o.subtotalNpr ?? o.itemsTotal, shippingNpr: o.shippingNpr ?? o.deliveryFee,
    taxCents: o.taxCents ?? 0, taxNpr: o.taxNpr ?? 0,
    shippingAddress: o.shippingAddress || { fullName: o.customerName, phone: o.phone, province: o.province, city: o.city, address: o.address },
    items: o.items.map((item: any) => ({ ...item, unitPriceCents: item.unitPriceCents ?? Math.round(item.price * 100) })),
  }));
}
function saveOrders(records: MarketplaceOrder[]) {
  const file = ordersFile();
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const temporary = file + ".tmp";
  fs.writeFileSync(temporary, JSON.stringify(records), { mode: 0o600 });
  fs.renameSync(temporary, file);
}

export function getAllOrders(): MarketplaceOrder[] {
  return [...readOrders(), ...ordersStore];
}

export function getOrderById(idOrNumber: string): MarketplaceOrder | undefined {
  return getAllOrders().find(
    (o) => o.id === idOrNumber || o.orderNumber.toLowerCase() === idOrNumber.toLowerCase()
  );
}

export function updateOrderStatus(
  orderId: string,
  status: MarketplaceOrder["status"],
  trackingNumber?: string
): MarketplaceOrder | undefined {
  const records = getAllOrders();
  const order = records.find((o) => o.id === orderId || o.orderNumber === orderId);
  if (!order) return undefined;

  const allowedTransitions: Record<MarketplaceOrder["status"], MarketplaceOrder["status"][]> = {
    pending_payment: ["confirmed", "cancelled"],
    confirmed: ["shipped", "cancelled"],
    shipped: ["delivered", "cancelled"],
    delivered: ["refunded"],
    cancelled: [],
    refunded: [],
  };
  if (!allowedTransitions[order.status].includes(status)) return undefined;

  order.status = status;
  if (trackingNumber) order.trackingNumber = trackingNumber;
  order.updatedAt = new Date().toISOString();
  saveOrders(records);
  return order;
}

export function deleteOrder(orderIdOrNumber: string): boolean {
  const records = readOrders();
  const target = orderIdOrNumber.trim().toLowerCase();
  const initialLength = records.length;
  const filtered = records.filter(
    (o) => o.id.toLowerCase() !== target && o.orderNumber.toLowerCase() !== target
  );
  if (filtered.length !== initialLength) {
    saveOrders(filtered);
    return true;
  }
  return false;
}

export interface CreateOrderInput {
  customerId?: string;
  customerName?: string;
  customerEmail?: string;
  province?: string;
  city?: string;
  address?: string;
  phone?: string;
  paymentMethod?: PaymentMethod;
  items: Array<{
    product: {
      id: string;
      sku?: string;
      name: string;
      category: string;
      basePrice: number;
      sellerId?: string;
    };
    quantity: number;
  }>;
}

/**
 * Creates an authoritative marketplace order with:
 * 1. Nepal Tax Engine breakdown per line item (13% VAT, Schedule 1 exempt, excise duty)
 * 2. Atomic stock check and reservation/sale commitment
 * 3. Multi-vendor seller commission and settlement record
 * 4. Payment transaction record
 */
export function createMarketplaceOrder(input: CreateOrderInput): MarketplaceOrder {
  const orderId = "gk-ord-" + Date.now();
  const orderNumber = "GK-" + Math.floor(100000 + Math.random() * 900000);

  let subtotalNpr = 0;
  let totalTaxNpr = 0;
  let totalVatNpr = 0;
  let totalExciseNpr = 0;

  const orderItems: OrderItemRecord[] = [];

  for (const entry of input.items) {
    const p = entry.product;
    const qty = Math.max(1, entry.quantity || 1);
    const sku = p.sku || `SKU-${p.id.slice(0, 8)}`;
    const sellerId = p.sellerId || "shop-himalayan-gifts";

    // 1. Calculate Nepal tax snapshot for item
    const taxCalc = calculateNepalTax(p.category, p.basePrice);
    const lineGross = p.basePrice * qty;
    const lineVat = taxCalc.vatAmount * qty;
    const lineExcise = taxCalc.exciseAmount * qty;
    const lineTotal = lineGross + lineVat + lineExcise;

    subtotalNpr += lineGross;
    totalTaxNpr += lineVat + lineExcise;
    totalVatNpr += lineVat;
    totalExciseNpr += lineExcise;

    orderItems.push({
      id: `item-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      sku,
      name: p.name,
      category: p.category,
      sellerId,
      quantity: qty,
      unitPriceNpr: p.basePrice,
      unitPriceCents: Math.round(p.basePrice * 100),
      taxSnapshot: taxCalc,
      lineGrossNpr: lineGross,
      lineVatNpr: lineVat,
      lineExciseNpr: lineExcise,
      lineTotalNpr: lineTotal,
    });

    // Keep stock reserved until payment or COD fulfilment confirms the sale.
    const reservation = reserveStock(sku, qty, orderNumber, input.customerId || "guest-cust");
    if (!reservation.success) throw new Error(reservation.error || `Unable to reserve ${sku}.`);

    // 3. Multi-vendor commission & settlement calculation
    recordSellerSettlement(
      orderId,
      orderNumber,
      sellerId,
      lineGross,
      0.08,
      input.paymentMethod || "cod"
    );
  }

  // Delivery fee calculation (Free over Rs. 2,500, else Rs. 100)
  const shippingNpr = subtotalNpr >= 2500 ? 0 : 100;
  const grandTotalNpr = subtotalNpr + totalTaxNpr + shippingNpr;

  const order: MarketplaceOrder = {
    id: orderId,
    orderNumber,
    customerId: input.customerId || "usr-guest-01",
    customerName: input.customerName || "Nepali Shopper",
    customerEmail: input.customerEmail || "customer@gorkhakart.np",
    province: input.province || "Bagmati",
    city: input.city || "Kathmandu",
    status: input.paymentMethod === "cod" ? "confirmed" : "pending_payment",
    totalCents: Math.round(grandTotalNpr * 100),
    totalNpr: grandTotalNpr,
    subtotalNpr,
    shippingCents: Math.round(shippingNpr * 100),
    shippingNpr,
    taxCents: Math.round(totalTaxNpr * 100),
    taxNpr: totalTaxNpr,
    vatNpr: totalVatNpr,
    exciseNpr: totalExciseNpr,
    paymentMethod: input.paymentMethod || "cod",
    paymentStatus: input.paymentMethod === "cod" ? "PENDING_COD_CONFIRMATION" : "PENDING_PAYMENT",
    shippingAddress: {
      fullName: input.customerName || "Nepali Shopper",
      phone: input.phone || "98XXXXXXXX",
      province: input.province || "Bagmati",
      city: input.city || "Kathmandu",
      address: input.address || "Kathmandu, Nepal",
    },
    items: orderItems,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // 4. Record payment transaction
  recordPaymentTransaction(
    orderId,
    orderNumber,
    input.paymentMethod || "cod",
    grandTotalNpr,
    input.paymentMethod === "cod" ? "PENDING_VERIFICATION" : "PENDING_INITIATION"
  );

  ordersStore.unshift(order);
  return order;
}
