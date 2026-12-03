import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/session";
import { getAllOrders } from "../../orders/orders-store";
import { webCatalogStore } from "@/lib/catalog-store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: NextRequest) {
  if (!requireAdminSession(request)) {
    return NextResponse.json({ success: false, error: "Administrator access is required." }, { status: 403 });
  }

  const allOrders = getAllOrders();
  const catalogProducts = webCatalogStore.getProducts({ includeInactive: true });

  // Calculate real metrics from orders
  const deliveredOrders = allOrders.filter((o) => o.status === "delivered");
  const activeOrders = allOrders.filter(
    (o) => o.status === "pending_payment" || o.status === "confirmed" || o.status === "shipped"
  );

  const totalSalesCents = deliveredOrders.reduce(
    (sum, o) => sum + (Number(o.totalCents) || Math.round(Number(o.totalNpr || (o as { totalAmount?: number }).totalAmount || 0) * 100)),
    0
  );

  // Derive unique customer count from real order records
  const uniqueCustomerEmails = new Set<string>();
  allOrders.forEach((o) => {
    if (o.customerEmail) uniqueCustomerEmails.add(o.customerEmail.toLowerCase().trim());
  });

  // Calculate real payment breakdown
  const paymentMethodCounts: Record<string, number> = {
    cod: 0,
    esewa: 0,
    khalti: 0,
    fonepay: 0,
    card: 0,
  };

  allOrders.forEach((o) => {
    const method = (o.paymentMethod || "cod").toLowerCase();
    if (paymentMethodCounts[method] !== undefined) {
      paymentMethodCounts[method] += 1;
    } else {
      paymentMethodCounts[method] = 1;
    }
  });

  // Calculate real top districts
  const districtCounts = new Map<string, number>();
  allOrders.forEach((o) => {
    const dist = (o.shippingAddress as any)?.district || o.city || "";
    if (dist.trim()) {
      const clean = dist.trim();
      districtCounts.set(clean, (districtCounts.get(clean) || 0) + 1);
    }
  });

  const sortedDistricts = Array.from(districtCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name)
    .slice(0, 5);

  return NextResponse.json({
    success: true,
    data: {
      totalSalesCents,
      activeOrders: activeOrders.length,
      totalCustomers: uniqueCustomerEmails.size,
      verifiedSellers: 1, // Single-owner platform primary seller verified
      topDistricts: sortedDistricts.length > 0 ? sortedDistricts : ["No district data yet"],
      paymentBreakdown: paymentMethodCounts,
      totalCatalogProducts: catalogProducts.length,
    },
  });
}
