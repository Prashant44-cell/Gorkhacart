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
import { publicApiError } from "@/lib/api-errors";
import { evaluateLineOffer, recordOrderCashback } from "@/lib/product-system/offers";
import { reserveVariantWarehouseStock } from "@/lib/product-system/warehouses";
import { trackProductEvent } from "@/lib/product-system/events";
import {
  dispatchWhatsAppOrderNotification,
  getAdminWhatsAppSettings,
} from "@/lib/admin-whatsapp-server";

const DATA_DIR = resolveDataDir();
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");

function getSavedOrders(): Array<Record<string, any>> {
  try {
    if (fs.existsSync(ORDERS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ORDERS_FILE, "utf-8"));
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    throw new Error("Order storage unavailable");
  }
  return [];
}

function saveOrders(orders: Array<Record<string, any>>) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${ORDERS_FILE}.tmp.${process.pid}`;
    fs.writeFileSync(tmp, JSON.stringify(orders, null, 2), { mode: 0o600 });
    fs.renameSync(tmp, ORDERS_FILE);
  } catch {
    throw new Error("Order storage unavailable");
  }
}

export async function POST(request: NextRequest) {
  try {
    const originHeader = request.headers.get("origin");
    if (originHeader && originHeader !== request.nextUrl.origin) {
      return NextResponse.json({ success: false, error: "Invalid request origin." }, { status: 403 });
    }

    const session = requireSession(request, ["customer"]);
    if (!session) {
      return NextResponse.json({ success: false, error: "Customer sign-in required." }, { status: 401 });
    }

    const idempotencyKeyRaw = request.headers.get("idempotency-key")?.trim();
    const idempotencyKey = idempotencyKeyRaw ? sanitizeText(idempotencyKeyRaw).slice(0, 128) : undefined;

    if (idempotencyKey) {
      const existingOrders = getSavedOrders();
      const dup = existingOrders.find(
        (o) => o.customerId === session.id && o.idempotencyKey === idempotencyKey
      );
      if (dup) {
        return NextResponse.json(
          {
            success: true,
            idempotent: true,
            message: "Duplicate order submission returned existing order safely.",
            data: {
              orderId: dup.orderNumber,
              total: dup.totalNpr,
              deliveryFee: dup.shippingNpr,
              status: dup.status,
              paymentStatus: dup.paymentStatus,
            },
          },
          { status: 200 }
        );
      }
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Request body must contain valid JSON." },
        { status: 400 }
      );
    }

    const {
      items,
      fullName,
      phone,
      province,
      city,
      address,
      district,
      municipality,
      ward,
      landmark,
      paymentMethod,
      offerId: topLevelOfferId,
    } = body as Record<string, any>;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: false, error: "Shopping cart is empty." }, { status: 400 });
    }
    if (items.length > 100 || items.some((item) => !item || typeof item !== "object")) {
      return NextResponse.json(
        { success: false, error: "The cart contains invalid or too many items." },
        { status: 400 }
      );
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
    const cleanPayment = ["cod", "esewa", "khalti", "fonepay"].includes(paymentMethod)
      ? paymentMethod
      : "cod";

    if (!cleanName || !cleanPhone || !cleanAddress) {
      return NextResponse.json(
        { success: false, error: "Delivery address details are required." },
        { status: 400 }
      );
    }

    // Step 1: Authoritative server-side lookup of product + exact variant + stock + eligibility
    const normalizedItems: Array<{
      product: any;
      variant: any | null;
      unitPriceNpr: number;
      sku: string;
      quantity: number;
      requestedOfferId?: string;
    }> = [];

    for (const rawItem of items as Array<Record<string, any>>) {
      const prodIdOrSku = String(
        rawItem.product?.id || rawItem.productId || rawItem.id || rawItem.sku || rawItem.variantId || ""
      );
      const variantIdOrSku =
        typeof rawItem.variantId === "string" && rawItem.variantId
          ? rawItem.variantId
          : typeof rawItem.sku === "string" && rawItem.sku
            ? rawItem.sku
            : undefined;

      const resolved = webCatalogStore.resolveProductAndVariant(prodIdOrSku, variantIdOrSku, false);
      const product = resolved.product;
      const quantity = Number(rawItem.quantity);

      if (
        !product ||
        !product.isActive ||
        resolved.variantInvalid ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "An item or selected variant is unavailable or invalid.",
          },
          { status: 400 }
        );
      }

      if (product.deliveryEligible === false) {
        return NextResponse.json(
          {
            success: false,
            error: `Delivery is disabled for '${product.name}'.`,
          },
          { status: 400 }
        );
      }

      const activeVariants = (product.variants || []).filter((v) => !v.deletedAt && v.isActive !== false);
      const variant = resolved.variant || null;

      if (activeVariants.length > 0 && !variant) {
        return NextResponse.json(
          {
            success: false,
            error: `Please select a valid variant for '${product.name}'.`,
          },
          { status: 400 }
        );
      }

      const availableStock = variant ? Number(variant.stock ?? 0) : Number(product.totalStock ?? 0);
      if (quantity > availableStock) {
        return NextResponse.json(
          {
            success: false,
            error: "An item is unavailable or its quantity exceeds available stock.",
          },
          { status: 400 }
        );
      }

      const unitPriceNpr = Number(variant?.price ?? product.basePrice);
      const sku = variant?.sku || product.sku || `GK-${product.id}`;

      normalizedItems.push({
        product: { ...product, basePrice: unitPriceNpr },
        variant,
        unitPriceNpr,
        sku,
        quantity,
        requestedOfferId:
          typeof rawItem.offerId === "string"
            ? rawItem.offerId
            : typeof topLevelOfferId === "string"
              ? topLevelOfferId
              : undefined,
      });
    }

    // Step 2: Authoritative Server-Side Kathmandu-Centric Delivery Quote Calculation
    const deliveryQuote = calculateDeliveryQuote(
      {
        province: cleanProvince,
        district: cleanDistrict,
        municipality: cleanMunicipality,
        localLevel: cleanMunicipality,
        ward: cleanWard,
        toleStreet: cleanAddress,
        settlementName: cleanAddress,
      },
      normalizedItems.map((ni) => ({
        id: ni.product.id,
        productId: ni.product.id,
        variantId: ni.variant?.id,
        sku: ni.sku,
        product: ni.product,
        quantity: ni.quantity,
      })),
      {
        paymentMethod: cleanPayment as any,
        fragile: Boolean((body as any).fragile),
        insured: Boolean((body as any).insured),
        oversized: Boolean((body as any).oversized),
        hubToDoorRequested: Boolean((body as any).hubToDoorRequested),
        persistQuote: true,
      }
    );

    if (!deliveryQuote.success || !deliveryQuote.supported) {
      return NextResponse.json(
        {
          success: false,
          error:
            deliveryQuote.error ||
            `Delivery to ${cleanDistrict} (${cleanProvince}) is currently not supported by our configured routes.`,
        },
        { status: 400 }
      );
    }

    const deliveryFee = Number(deliveryQuote.deliveryFeeNpr ?? 0);

    // Step 3: Evaluate active server-side offers per line (rejecting tampered/expired requestedOfferId)
    const lineOfferResults = normalizedItems.map((ni) => {
      const lineGross = Math.round(ni.unitPriceNpr * ni.quantity * 100) / 100;
      const evaluation = evaluateLineOffer({
        productId: ni.product.id,
        variantId: ni.variant?.id ?? null,
        lineSubtotalNpr: lineGross,
        paymentMethod: cleanPayment,
        requestedOfferId: ni.requestedOfferId,
      });
      return { lineGross, evaluation };
    });

    for (const res of lineOfferResults) {
      if (res.evaluation.rejectionReason) {
        return NextResponse.json(
          { success: false, error: res.evaluation.rejectionReason },
          { status: 400 }
        );
      }
    }

    // Step 4: Atomic stock deduction with complete rollback on failure
    const orderNumber = "GK-" + randomUUID();
    const customerId = session.id;
    const deducted: Array<{ productId: string; variantId?: string; sku: string; quantity: number }> = [];

    for (const item of normalizedItems) {
      const success = webCatalogStore.deductStock(
        item.product.id,
        item.quantity,
        item.variant?.id || item.sku
      );
      if (!success) {
        for (const d of deducted) {
          webCatalogStore.restoreStock(d.productId, d.quantity, d.variantId || d.sku);
        }
        return NextResponse.json(
          {
            success: false,
            error: `Insufficient stock available for ${item.product.name}.`,
          },
          { status: 400 }
        );
      }
      if (item.variant) {
        reserveVariantWarehouseStock({
          variantId: item.variant.id,
          sku: item.sku,
          quantity: item.quantity,
          orderNumber,
          actorId: customerId,
        });
      }
      deducted.push({
        productId: item.product.id,
        variantId: item.variant?.id,
        sku: item.sku,
        quantity: item.quantity,
      });
    }

    const subtotalGross = normalizedItems.reduce(
      (acc, item) => acc + item.unitPriceNpr * item.quantity,
      0
    );
    const totalInstantDiscountNpr = Math.round(
      lineOfferResults.reduce((acc, r) => acc + r.evaluation.instantDiscountNpr, 0) * 100
    ) / 100;
    const totalCashbackNpr = Math.round(
      lineOfferResults.reduce((acc, r) => acc + r.evaluation.cashbackAmountNpr, 0) * 100
    ) / 100;

    // Never deduct post-payment cashback from payable total
    const discountedSubtotal = Math.max(0, Math.round((subtotalGross - totalInstantDiscountNpr) * 100) / 100);
    const isCod = cleanPayment === "cod";
    const serviceFee = Number(deliveryQuote.serviceFeeNpr ?? 10);
    const grandTotal = Math.round((discountedSubtotal + serviceFee + deliveryFee) * 100) / 100;

    const status = isCod ? "confirmed" : "pending_payment";
    const paymentStatus = isCod ? "PENDING_COD_CONFIRMATION" : "PENDING_PAYMENT";

    let totalTaxNpr = 0;
    let totalVatNpr = 0;
    let totalExciseNpr = 0;

    const orderItemRecords = normalizedItems.map((item, idx) => {
      const p = item.product;
      const qty = item.quantity;
      const { lineGross, evaluation } = lineOfferResults[idx];
      const netLineUnit = Math.max(
        0,
        (lineGross - evaluation.instantDiscountNpr) / Math.max(1, qty)
      );
      const taxCalc = calculateNepalTax(p.taxCategory || p.category || "General", netLineUnit);
      const lineVat = taxCalc.vatAmount * qty;
      const lineExcise = taxCalc.exciseAmount * qty;
      const lineNet = Math.max(0, lineGross - evaluation.instantDiscountNpr);
      const lineTotal = lineNet + lineVat + lineExcise;

      totalVatNpr += lineVat;
      totalExciseNpr += lineExcise;
      totalTaxNpr += lineVat + lineExcise;

      try {
        reserveStock(item.sku, qty, orderNumber, customerId);
      } catch {}

      return {
        id: p.id,
        productId: p.id,
        variantId: item.variant?.id,
        sku: item.sku,
        name: p.name || "Item",
        variantName: item.variant?.name,
        category: p.category || "General",
        sellerId: p.sellerId || "shop-default",
        quantity: qty,
        price: item.unitPriceNpr,
        unitPriceNpr: item.unitPriceNpr,
        unitPriceCents: Math.round(item.unitPriceNpr * 100),
        taxSnapshot: taxCalc,
        offerSnapshot: evaluation.offer
          ? {
              offerId: evaluation.offer.id,
              title: evaluation.offer.title,
              offerType: evaluation.offer.offerType,
              paymentMethod: evaluation.offer.paymentMethod,
              instantDiscountNpr: evaluation.instantDiscountNpr,
              cashbackAmountNpr: evaluation.cashbackAmountNpr,
            }
          : null,
        lineGrossNpr: lineGross,
        lineDiscountNpr: evaluation.instantDiscountNpr,
        lineVatNpr: lineVat,
        lineExciseNpr: lineExcise,
        lineTotalNpr: lineTotal,
        image: item.variant?.imageUrl || p.images?.[0] || "",
      };
    });

    const cashbackStatus = totalCashbackNpr > 0 ? "PENDING" : "NONE";
    const appliedCashbackOffer = lineOfferResults.find((r) => r.evaluation.cashbackAmountNpr > 0)
      ?.evaluation.offer;

    if (totalCashbackNpr > 0 && appliedCashbackOffer) {
      recordOrderCashback({
        orderNumber,
        customerId,
        offerId: appliedCashbackOffer.id,
        offerTitle: appliedCashbackOffer.title,
        paymentMethod: cleanPayment,
        amountNpr: totalCashbackNpr,
      });
    }

    const newOrder = {
      id: randomUUID(),
      orderNumber,
      ...(idempotencyKey ? { idempotencyKey } : {}),
      customerId,
      customerName: cleanName,
      customerEmail:
        session.email ||
        `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, ".")}@customer.gorkhakart.np`,
      phone: cleanPhone,
      province: cleanProvince,
      city: cleanCity,
      address: cleanAddress,
      deliveryQuoteSnapshot: {
        quoteId: deliveryQuote.quoteId,
        quotedAt: deliveryQuote.quotedAt,
        quoteExpiry: deliveryQuote.quoteExpiry,
        zoneId: deliveryQuote.zoneId,
        zoneCode: deliveryQuote.zoneCode,
        zoneName: deliveryQuote.zoneName,
        originHubId: deliveryQuote.originHubId,
        destinationPointId: deliveryQuote.destinationPointId,
        nearestHubName: deliveryQuote.nearestHubName,
        roadDistanceKm: deliveryQuote.roadDistanceKm,
        finalLegDistanceKm: deliveryQuote.finalLegDistanceKm,
        estimatedDurationMinutes: deliveryQuote.estimatedDurationMinutes,
        routeType: deliveryQuote.routeType,
        terrainType: deliveryQuote.terrainType,
        accessStatus: deliveryQuote.accessStatus,
        serviceTypeLabel: deliveryQuote.serviceTypeLabel,
        doorOrHub: deliveryQuote.doorOrHub,
        bikeAccessible: deliveryQuote.bikeAccessible,
        packedWeightKg: deliveryQuote.packedWeightKg,
        chargeableWeightKg: deliveryQuote.chargeableWeightKg,
        baseChargeNpr: deliveryQuote.baseChargeNpr,
        extraWeightChargeNpr: deliveryQuote.extraWeightChargeNpr,
        freightNpr: deliveryQuote.freightNpr,
        fuelSurchargePercentage: deliveryQuote.fuelSurchargePercentage,
        fuelChargeNpr: deliveryQuote.fuelChargeNpr,
        codPercentage: deliveryQuote.codPercentage,
        codChargeNpr: deliveryQuote.codChargeNpr,
        remoteChargeNpr: deliveryQuote.remoteChargeNpr,
        fragileChargeNpr: deliveryQuote.fragileChargeNpr,
        insuranceChargeNpr: deliveryQuote.insuranceChargeNpr,
        oversizedChargeNpr: deliveryQuote.oversizedChargeNpr,
        hubToDoorChargeNpr: deliveryQuote.hubToDoorChargeNpr,
        seasonalChargeNpr: deliveryQuote.seasonalChargeNpr,
        returnRiskChargeNpr: deliveryQuote.returnRiskChargeNpr,
        approvedDiscountNpr: deliveryQuote.approvedDiscountNpr,
        deliveryFeeNpr: deliveryFee,
        isFreeDelivery: deliveryQuote.isFreeDelivery,
        estimatedDeliveryDays: deliveryQuote.estimatedDeliveryDays,
        pricingMethod: "kathmandu_zone_route_formula",
        dispatchLocation: deliveryQuote.dispatchLocationSnapshot,
        destinationSnapshot: deliveryQuote.destinationSnapshot,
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
      subtotalNpr: discountedSubtotal,
      discountNpr: totalInstantDiscountNpr,
      cashbackAmountNpr: totalCashbackNpr,
      cashbackStatus,
      itemsTotal: discountedSubtotal,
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

    try {
      const orders = getSavedOrders();
      orders.unshift(newOrder);
      saveOrders(orders);
    } catch (persistErr) {
      // Rollback deducted inventory if writing order fails
      for (const d of deducted) {
        webCatalogStore.restoreStock(d.productId, d.quantity, d.variantId || d.sku);
      }
      throw persistErr;
    }

    for (const ni of normalizedItems) {
      trackProductEvent({
        productId: ni.product.id,
        variantId: ni.variant?.id ?? null,
        customerId,
        sessionId: customerId,
        eventType: "order_created",
        metadata: {
          orderNumber,
          paymentMethod: cleanPayment,
          quantity: ni.quantity,
        },
      });
    }

    try {
      const waSettings = getAdminWhatsAppSettings();
      if (waSettings.enabled && waSettings.autoSendOnNewOrder && waSettings.whatsappNumber) {
        await dispatchWhatsAppOrderNotification({
          order: newOrder,
          eventType: "new_order",
          eventLabel: "New Order Placed",
          dedupeKey: `new-order:${newOrder.id || newOrder.orderNumber}`,
          recordManualLog: true,
        });
      }
    } catch {
      // Never block or leak admin WhatsApp alert failures during customer checkout
    }

    return NextResponse.json(
      {
        success: true,
        message: isCod
          ? "Your order has been successfully placed!"
          : "Your order is pending payment verification.",
        data: {
          orderId: orderNumber,
          total: grandTotal,
          subtotal: discountedSubtotal,
          instantDiscount: totalInstantDiscountNpr,
          cashbackAmount: totalCashbackNpr,
          cashbackStatus,
          deliveryFee,
          status,
          paymentStatus,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: publicApiError(
          error,
          "Order could not be placed. Check item availability and try again."
        ),
      },
      { status: 500 }
    );
  }
}
