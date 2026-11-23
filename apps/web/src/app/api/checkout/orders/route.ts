import { randomUUID } from "node:crypto";
import { webCatalogStore } from "@/lib/catalog-store";
import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { resolveDataDir } from "@/lib/data-dir";
import { requireSession } from "@/lib/session";
import { sanitizeText, sanitizePhone } from "@/lib/sanitize";
import { calculateNepalTax, reserveStock } from "@gorkhakart/shared";
import { calculateDeliveryQuote } from "@/lib/delivery-rates";

const DATA_DIR = resolveDataDir();
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

function getSavedOrders(): any[] {
  try {
    if (fs.existsSync(ORDERS_FILE)) {
      return JSON.parse(fs.readFileSync(ORDERS_FILE, "utf-8"));
    }
  } catch {
    throw new Error("Order storage unavailable");
  }
  return [];
}

function saveOrders(orders: any[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(ORDERS_FILE + ".tmp", JSON.stringify(orders, null, 2), { mode: 0o600 });
    fs.renameSync(ORDERS_FILE + ".tmp", ORDERS_FILE);
  } catch {
    throw new Error("Order storage unavailable");
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = requireSession(request, ["customer"]);
    if (!session) {
      return NextResponse.json({ success: false, error: "Customer sign-in required." }, { status: 401 });
    }
    const body = await request.json();
    const { items, fullName, phone, province, city, address, district, municipality, ward, landmark, paymentMethod } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: false, error: "Shopping cart is empty." }, { status: 400 });
    }

    const cleanName = sanitizeText(fullName);
    const cleanPhone = sanitizePhone(phone);
    const cleanProvince = sanitizeText(province) || "Bagmati";
    const cleanDistrict = sanitizeText(district) || sanitizeText(city) || "Kathmandu";
    const cleanMunicipality = sanitizeText(municipality) || "";
    const cleanWard = sanitizeText(ward) || "";
    const cleanLandmark = sanitizeText(landmark) || "";
    const cleanCity = sanitizeText(city) || cleanMunicipality || cleanDistrict || "Kathmandu";
    const cleanAddress = sanitizeText(address);
    const cleanPayment = ["cod", "esewa", "khalti", "fonepay"].includes(paymentMethod) ? paymentMethod : "cod";

    if (!cleanName || !cleanPhone || !cleanAddress) {
      return NextResponse.json({ success: false, error: "Delivery address details are required." }, { status: 400 });
    }

    // Step 1: Pre-validation of all items
    const normalizedItems: Array<{ product: any; quantity: number }> = [];
    for (const item of items) {
      const prodId = String(item.product?.id || item.id || "");
      const product = webCatalogStore.getProductByIdOrSku(prodId);
      const quantity = Number(item.quantity);
      if (
        !product ||
        !product.isActive ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1 ||
        quantity > (product.totalStock ?? 0)
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "An item is unavailable or its quantity exceeds available stock.",
          },
          { status: 400 }
        );
      }
      normalizedItems.push({ product, quantity });
    }

    // Step 2: Authoritative Server-Side Delivery Quote Calculation
    // Never trust client-supplied delivery fee or radius claims.
    const deliveryQuote = calculateDeliveryQuote(
      {
        province: cleanProvince,
        district: cleanDistrict,
        municipality: cleanMunicipality,
        ward: cleanWard,
        toleStreet: cleanAddress,
      },
      normalizedItems
    );

    if (!deliveryQuote.success || !deliveryQuote.supported) {
      return NextResponse.json(
        {
          success: false,
          error: deliveryQuote.error || `Delivery to ${cleanDistrict} (${cleanProvince}) is currently not supported by our configured routes.`,
        },
        { status: 400 }
      );
    }

    const deliveryFee = Number(deliveryQuote.deliveryFeeNpr ?? 0);

    // Step 3: Atomic stock deduction with rollback capability
    const deducted: Array<{ id: string; quantity: number }> = [];
    for (const item of normalizedItems) {
      const success = webCatalogStore.deductStock(item.product.id, item.quantity);
      if (!success) {
        // Rollback previously deducted items
        for (const d of deducted) {
          webCatalogStore.restoreStock(d.id, d.quantity);
        }
        return NextResponse.json(
          {
            success: false,
            error: `Insufficient stock available for ${item.product.name}.`,
          },
          { status: 400 }
        );
      }
      deducted.push({ id: item.product.id, quantity: item.quantity });
    }

    const orderNumber = "GK-" + randomUUID();
    const subtotal = normalizedItems.reduce((acc: number, item: any) => {
      const price = Number(item.product.basePrice);
      const qty = Math.max(1, Math.min(100, Number(item.quantity) || 1));
      return acc + price * qty;
    }, 0);

    const isCod = cleanPayment === "cod";
    const codHiddenFee = isCod ? Math.round(subtotal * 0.001) : 0;
    const serviceFee = 10;
    const grandTotal = subtotal + codHiddenFee + serviceFee + deliveryFee;

    const customerId = session.id;

    // Digital payments require gateway verification before confirmation
    const status = isCod ? "confirmed" : "pending_payment";
    const paymentStatus = isCod ? "PENDING_COD_CONFIRMATION" : "PENDING_PAYMENT";

    // Step 3: Build complete tax snapshot and items matching MarketplaceOrder
    let totalTaxNpr = 0;
    let totalVatNpr = 0;
    let totalExciseNpr = 0;

    const orderItemRecords = normalizedItems.map((item) => {
      const p = item.product;
      const qty = item.quantity;
      const taxCalc = calculateNepalTax(p.category || "General", p.basePrice);
      const lineGross = p.basePrice * qty;
      const lineVat = taxCalc.vatAmount * qty;
      const lineExcise = taxCalc.exciseAmount * qty;
      const lineTotal = lineGross + lineVat + lineExcise;

      totalVatNpr += lineVat;
      totalExciseNpr += lineExcise;
      totalTaxNpr += lineVat + lineExcise;

      // Keep shared in-memory ledger synchronized
      try {
        if (p.sku) {
          reserveStock(p.sku, qty, orderNumber, customerId);
        }
      } catch {}

      return {
        id: p.id,
        sku: p.sku || `GK-${p.id}`,
        name: p.name || "Item",
        category: p.category || "General",
        sellerId: p.sellerId || "shop-default",
        quantity: qty,
        price: p.basePrice,
        unitPriceNpr: p.basePrice,
        unitPriceCents: Math.round(p.basePrice * 100),
        taxSnapshot: taxCalc,
        lineGrossNpr: lineGross,
        lineVatNpr: lineVat,
        lineExciseNpr: lineExcise,
        lineTotalNpr: lineTotal,
        image: p.images?.[0] || "",
      };
    });

    // Step 4: Authoritative MarketplaceOrder schema matching orders-store.ts
    const newOrder = {
      id: randomUUID(),
      orderNumber,
      customerId,
      customerName: cleanName,
      customerEmail: session.email || `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, ".")}@customer.gorkhakart.np`,
      phone: cleanPhone,
      province: cleanProvince,
      city: cleanCity,
      address: cleanAddress,
      deliveryQuoteSnapshot: {
        quoteId: deliveryQuote.quoteId,
        quotedAt: deliveryQuote.quotedAt,
        zoneId: deliveryQuote.zoneId,
        zoneName: deliveryQuote.zoneName,
        deliveryFeeNpr: deliveryFee,
        isFreeDelivery: deliveryQuote.isFreeDelivery,
        estimatedDeliveryDays: deliveryQuote.estimatedDeliveryDays,
        pricingMethod: "admin_zone_rate",
        dispatchLocation: deliveryQuote.dispatchLocationSnapshot,
      },
      shippingAddress: {
        fullName: cleanName,
        phone: cleanPhone,
        province: cleanProvince,
        district: cleanDistrict || cleanCity,
        municipality: cleanMunicipality || cleanCity,
        ward: cleanWard,
        city: cleanCity,
        address: cleanAddress,
        landmark: cleanLandmark,
      },
      paymentMethod: cleanPayment,
      paymentStatus,
      status,
      totalCents: Math.round(grandTotal * 100),
      totalNpr: grandTotal,
      subtotalNpr: subtotal,
      itemsTotal: subtotal + codHiddenFee,
      shippingCents: Math.round(deliveryFee * 100),
      shippingNpr: deliveryFee,
      taxCents: Math.round(totalTaxNpr * 100),
      taxNpr: totalTaxNpr,
      vatNpr: totalVatNpr,
      exciseNpr: totalExciseNpr,
      serviceFee,
      deliveryFee,
      totalAmount: grandTotal,
      items: orderItemRecords,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const orders = getSavedOrders();
    orders.unshift(newOrder);
    saveOrders(orders);

    return NextResponse.json(
      {
        success: true,
        message: isCod
          ? "Your order has been successfully placed!"
          : "Your order is pending payment verification.",
        data: {
          orderId: orderNumber,
          total: grandTotal,
          deliveryFee,
          status,
          paymentStatus,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Order could not be placed. Check item availability and try again.",
      },
      { status: 500 }
    );
  }
}
