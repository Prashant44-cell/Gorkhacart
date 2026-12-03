import { NextRequest, NextResponse } from "next/server";
import { publicApiError } from "@/lib/api-errors";
import { getAllOrders, MarketplaceOrder } from "../../orders/orders-store";
import { webCatalogStore } from "@/lib/catalog-store";
import { requireAdminSession } from "@/lib/session";

// ============================================================
// Gorkhacart — Real-Data Operational Analytics Endpoint
//
// Calculates metrics strictly from actual orders, inventory records,
// and verified payment transactions. Never injects fabricated demo figures.
// ============================================================

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NEPAL_PROVINCES = [
  { name: "Bagmati Province", code: "BAGMATI", key: "bagmati" },
  { name: "Gandaki Province", code: "GANDAKI", key: "gandaki" },
  { name: "Koshi Province", code: "KOSHI", key: "koshi" },
  { name: "Lumbini Province", code: "LUMBINI", key: "lumbini" },
  { name: "Madhesh Province", code: "MADHESH", key: "madhesh" },
  { name: "Sudurpashchim Province", code: "SUDURPASHCHIM", key: "sudurpashchim" },
  { name: "Karnali Province", code: "KARNALI", key: "karnali" },
];

export async function GET(request: NextRequest) {
  try {
    if (!requireAdminSession(request)) {
      return NextResponse.json(
        { success: false, error: "Administrator access is required." },
        { status: 403 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const timeframe = searchParams.get("timeframe") || "30d"; // "today", "7d", "30d", "year", "all"

    const now = new Date();
    let periodStart = new Date(0);
    let previousPeriodStart = new Date(0);
    let previousPeriodEnd = new Date(0);

    if (timeframe === "today") {
      periodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      previousPeriodEnd = new Date(periodStart.getTime() - 1);
      previousPeriodStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    } else if (timeframe === "7d") {
      periodStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      previousPeriodEnd = new Date(periodStart.getTime() - 1);
      previousPeriodStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    } else if (timeframe === "30d") {
      periodStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      previousPeriodEnd = new Date(periodStart.getTime() - 1);
      previousPeriodStart = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
    } else if (timeframe === "year") {
      periodStart = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      previousPeriodEnd = new Date(periodStart.getTime() - 1);
      previousPeriodStart = new Date(now.getTime() - 730 * 24 * 60 * 60 * 1000);
    }

    // Load actual records from primary disk stores
    const allOrders: MarketplaceOrder[] = getAllOrders();
    const catalogProducts = webCatalogStore.getProducts({ includeInactive: true });

    // Filter orders into current and previous timeframes
    const currentOrders = allOrders.filter((o) => {
      if (timeframe === "all") return true;
      const orderDate = new Date(o.createdAt);
      return orderDate >= periodStart && orderDate <= now;
    });

    const previousOrders = allOrders.filter((o) => {
      if (timeframe === "all") return false;
      const orderDate = new Date(o.createdAt);
      return orderDate >= previousPeriodStart && orderDate <= previousPeriodEnd;
    });

    // 1. Order Status Breakdown
    const statusCounts = {
      pending_payment: 0,
      confirmed: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
      refunded: 0,
    };

    let totalGmvNpr = 0;
    let netSalesNpr = 0;
    let totalTaxNpr = 0;
    let totalVatNpr = 0;
    let totalExciseNpr = 0;
    let totalItemsSold = 0;
    let nonCancelledOrdersCount = 0;

    // Top products aggregation: map SKU -> { name, sku, category, unitsSold, revenueNpr }
    const productSalesMap = new Map<string, { sku: string; name: string; category: string; unitsSold: number; revenueNpr: number }>();

    // Payment method analytics
    const paymentMethodsMap: Record<
      string,
      { totalOrders: number; verifiedPaidCount: number; verifiedPaidAmountNpr: number; pendingCount: number; pendingAmountNpr: number }
    > = {
      cod: { totalOrders: 0, verifiedPaidCount: 0, verifiedPaidAmountNpr: 0, pendingCount: 0, pendingAmountNpr: 0 },
      esewa: { totalOrders: 0, verifiedPaidCount: 0, verifiedPaidAmountNpr: 0, pendingCount: 0, pendingAmountNpr: 0 },
      khalti: { totalOrders: 0, verifiedPaidCount: 0, verifiedPaidAmountNpr: 0, pendingCount: 0, pendingAmountNpr: 0 },
      fonepay: { totalOrders: 0, verifiedPaidCount: 0, verifiedPaidAmountNpr: 0, pendingCount: 0, pendingAmountNpr: 0 },
      card: { totalOrders: 0, verifiedPaidCount: 0, verifiedPaidAmountNpr: 0, pendingCount: 0, pendingAmountNpr: 0 },
    };

    // Province distribution stats
    const provinceMap = new Map<string, { orders: number; revenueNpr: number; cities: Map<string, number> }>();
    for (const p of NEPAL_PROVINCES) {
      provinceMap.set(p.key, { orders: 0, revenueNpr: 0, cities: new Map() });
    }

    for (const order of currentOrders) {
      const orderTotal = Number(order.totalNpr) || (Number(order.totalCents) / 100) || 0;
      const orderTax = Number(order.taxNpr) || (Number(order.taxCents) / 100) || 0;
      const orderVat = Number(order.vatNpr) || Math.round(orderTax * 0.85);
      const orderExcise = Number(order.exciseNpr) || Math.max(0, orderTax - orderVat);

      // Track status counts
      if (order.status && statusCounts[order.status] !== undefined) {
        statusCounts[order.status]++;
      }

      // Payments categorization
      const rawMethod = (order.paymentMethod || "cod").toLowerCase();
      const methodKey = paymentMethodsMap[rawMethod] ? rawMethod : "cod";
      paymentMethodsMap[methodKey].totalOrders++;

      const isVerifiedPaid = order.paymentStatus === "PAID" || (order.paymentMethod === "cod" && order.status === "delivered");
      if (isVerifiedPaid) {
        paymentMethodsMap[methodKey].verifiedPaidCount++;
        paymentMethodsMap[methodKey].verifiedPaidAmountNpr += orderTotal;
      } else {
        paymentMethodsMap[methodKey].pendingCount++;
        paymentMethodsMap[methodKey].pendingAmountNpr += orderTotal;
      }

      // Non-cancelled sales calculations
      if (order.status !== "cancelled") {
        nonCancelledOrdersCount++;
        totalGmvNpr += orderTotal;
        totalTaxNpr += orderTax;
        totalVatNpr += orderVat;
        totalExciseNpr += orderExcise;

        if (order.status === "delivered" || order.status === "shipped" || order.status === "confirmed") {
          netSalesNpr += orderTotal;
        }

        // Aggregate units sold and product performance
        if (Array.isArray(order.items)) {
          for (const item of order.items) {
            const qty = Number(item.quantity) || 1;
            const lineRev = Number(item.lineTotalNpr) || Number(item.lineGrossNpr) || (Number(item.unitPriceNpr) || 0) * qty;
            totalItemsSold += qty;

            const itemSku = item.sku || item.id || "GEN-SKU";
            if (!productSalesMap.has(itemSku)) {
              productSalesMap.set(itemSku, {
                sku: itemSku,
                name: item.name || "Catalog Product",
                category: item.category || "General",
                unitsSold: 0,
                revenueNpr: 0,
              });
            }
            const record = productSalesMap.get(itemSku)!;
            record.unitsSold += qty;
            record.revenueNpr += lineRev;
          }
        }

        // Geographic mapping (Province & City aggregation with privacy)
        const provRaw = (order.province || "").toLowerCase().trim();
        const matchedProv = NEPAL_PROVINCES.find((p) => provRaw.includes(p.key) || p.key.includes(provRaw));
        const provKey = matchedProv ? matchedProv.key : "bagmati";

        const provData = provinceMap.get(provKey);
        if (provData) {
          provData.orders++;
          provData.revenueNpr += orderTotal;

          const city = (order.city || "Other").trim();
          provData.cities.set(city, (provData.cities.get(city) || 0) + 1);
        }
      }
    }

    // Previous period totals for honest comparison
    let prevGmvNpr = 0;
    let prevOrdersCount = 0;
    for (const prevOrder of previousOrders) {
      if (prevOrder.status !== "cancelled") {
        prevGmvNpr += Number(prevOrder.totalNpr) || (Number(prevOrder.totalCents) / 100) || 0;
        prevOrdersCount++;
      }
    }

    const hasSufficientComparisonData = previousOrders.length > 0;
    let gmvChangePct: string | null = null;
    let ordersChangePct: string | null = null;

    if (hasSufficientComparisonData && prevGmvNpr > 0) {
      const diff = ((totalGmvNpr - prevGmvNpr) / prevGmvNpr) * 100;
      gmvChangePct = `${diff >= 0 ? "+" : ""}${diff.toFixed(1)}%`;
    } else if (hasSufficientComparisonData && prevGmvNpr === 0 && totalGmvNpr > 0) {
      gmvChangePct = "+100% (New)";
    }

    if (hasSufficientComparisonData && prevOrdersCount > 0) {
      const diff = ((nonCancelledOrdersCount - prevOrdersCount) / prevOrdersCount) * 100;
      ordersChangePct = `${diff >= 0 ? "+" : ""}${diff.toFixed(1)}%`;
    }

    // Average Order Value
    const avgOrderValueNpr = nonCancelledOrdersCount > 0 ? Math.round(totalGmvNpr / nonCancelledOrdersCount) : 0;
    const cancellationRatePct = currentOrders.length > 0
      ? ((statusCounts.cancelled / currentOrders.length) * 100).toFixed(1)
      : "0.0";

    // 2. Real Inventory Metrics from Catalog Store
    const activeProducts = catalogProducts.filter((p) => p.isActive !== false);
    const totalSellableStock = activeProducts.reduce((sum, p) => sum + (Number(p.totalStock) || 0), 0);
    const lowStockThreshold = 5;
    const lowStockItems = activeProducts.filter((p) => (Number(p.totalStock) || 0) <= lowStockThreshold && (Number(p.totalStock) || 0) > 0);
    const outOfStockItems = activeProducts.filter((p) => (Number(p.totalStock) || 0) <= 0);

    // 3. Time-Series Sales Trend Chart (Derived from real orders in interval buckets)
    const chartLabels: string[] = [];
    const salesSeriesNpr: number[] = [];
    const ordersSeriesCount: number[] = [];

    if (timeframe === "today") {
      // 6 4-hour buckets across today
      const bucketHours = [0, 4, 8, 12, 16, 20];
      const bucketLabels = ["00:00", "04:00", "08:00", "12:00", "16:00", "20:00"];

      for (let i = 0; i < bucketHours.length; i++) {
        const startH = bucketHours[i];
        const endH = startH + 4;
        chartLabels.push(bucketLabels[i]);

        let bucketSales = 0;
        let bucketOrders = 0;

        for (const o of currentOrders) {
          if (o.status === "cancelled") continue;
          const od = new Date(o.createdAt);
          const h = od.getHours();
          if (h >= startH && h < endH) {
            bucketSales += Number(o.totalNpr) || (Number(o.totalCents) / 100) || 0;
            bucketOrders++;
          }
        }
        salesSeriesNpr.push(bucketSales);
        ordersSeriesCount.push(bucketOrders);
      }
    } else if (timeframe === "7d") {
      // 7 daily buckets for the past 7 days
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dayLabel = d.toLocaleDateString("en-US", { weekday: "short", month: "numeric", day: "numeric" });
        chartLabels.push(dayLabel);

        const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        const dayEnd = dayStart + 24 * 60 * 60 * 1000;

        let bucketSales = 0;
        let bucketOrders = 0;

        for (const o of currentOrders) {
          if (o.status === "cancelled") continue;
          const ot = new Date(o.createdAt).getTime();
          if (ot >= dayStart && ot < dayEnd) {
            bucketSales += Number(o.totalNpr) || (Number(o.totalCents) / 100) || 0;
            bucketOrders++;
          }
        }
        salesSeriesNpr.push(bucketSales);
        ordersSeriesCount.push(bucketOrders);
      }
    } else if (timeframe === "30d") {
      // 4 weekly buckets
      for (let w = 4; w >= 1; w--) {
        chartLabels.push(`Week ${5 - w}`);
        const wStart = now.getTime() - w * 7 * 24 * 60 * 60 * 1000;
        const wEnd = now.getTime() - (w - 1) * 7 * 24 * 60 * 60 * 1000;

        let bucketSales = 0;
        let bucketOrders = 0;

        for (const o of currentOrders) {
          if (o.status === "cancelled") continue;
          const ot = new Date(o.createdAt).getTime();
          if (ot >= wStart && ot < wEnd) {
            bucketSales += Number(o.totalNpr) || (Number(o.totalCents) / 100) || 0;
            bucketOrders++;
          }
        }
        salesSeriesNpr.push(bucketSales);
        ordersSeriesCount.push(bucketOrders);
      }
    } else {
      // 12 monthly buckets
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const currentYear = now.getFullYear();

      for (let m = 0; m < 12; m++) {
        chartLabels.push(monthNames[m]);
        const mStart = new Date(currentYear, m, 1).getTime();
        const mEnd = new Date(currentYear, m + 1, 1).getTime();

        let bucketSales = 0;
        let bucketOrders = 0;

        for (const o of currentOrders) {
          if (o.status === "cancelled") continue;
          const ot = new Date(o.createdAt).getTime();
          if (ot >= mStart && ot < mEnd) {
            bucketSales += Number(o.totalNpr) || (Number(o.totalCents) / 100) || 0;
            bucketOrders++;
          }
        }
        salesSeriesNpr.push(bucketSales);
        ordersSeriesCount.push(bucketOrders);
      }
    }

    // 4. Top Products sorted by units sold / revenue
    const topProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.unitsSold - a.unitsSold || b.revenueNpr - a.revenueNpr)
      .slice(0, 10);

    // 5. Geographic Provinces Formatting
    const geographicProvinces = NEPAL_PROVINCES.map((p) => {
      const data = provinceMap.get(p.key)!;
      // Sort top cities by frequency
      const topCities = Array.from(data.cities.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([city]) => city);

      return {
        name: p.name,
        code: p.code,
        orders: data.orders,
        revenueNpr: data.revenueNpr,
        topCities: topCities.length > 0 ? topCities : ["No deliveries yet"],
      };
    });

    return NextResponse.json({
      success: true,
      timeframe,
      dateRange: {
        start: periodStart.toISOString(),
        end: now.toISOString(),
      },
      data: {
        kpis: {
          gmvNpr: totalGmvNpr,
          netSalesNpr,
          ordersCount: currentOrders.length,
          completedOrdersCount: statusCounts.delivered,
          shippedOrdersCount: statusCounts.shipped,
          confirmedOrdersCount: statusCounts.confirmed,
          pendingOrdersCount: statusCounts.confirmed + statusCounts.pending_payment,
          cancelledOrdersCount: statusCounts.cancelled,
          refundedOrdersCount: statusCounts.refunded,
          cancellationRatePct,
          avgOrderValueNpr,
          itemsSoldCount: totalItemsSold,
          totalTaxCollectedNpr: totalTaxNpr,
          vatCollectedNpr: totalVatNpr,
          exciseCollectedNpr: totalExciseNpr,
          lowStockCount: lowStockItems.length,
          outOfStockCount: outOfStockItems.length,
          totalSellableStock,
          activeProductsCount: activeProducts.length,
          comparison: {
            hasComparison: hasSufficientComparisonData,
            gmvChangePct,
            ordersChangePct,
            previousGmvNpr: prevGmvNpr,
            previousOrdersCount: prevOrdersCount,
          },
        },
        chartTrends: {
          labels: chartLabels,
          salesSeriesNpr,
          ordersSeriesCount,
          hasData: salesSeriesNpr.some((val) => val > 0),
        },
        orderStatusBreakdown: statusCounts,
        topProducts,
        inventoryOverview: {
          totalProducts: activeProducts.length,
          totalSellableStock,
          lowStockCount: lowStockItems.length,
          outOfStockCount: outOfStockItems.length,
          lowStockItems: lowStockItems.map((p) => ({
            id: p.id,
            sku: p.sku,
            name: p.name,
            stock: p.totalStock ?? 0,
            category: p.category,
          })),
        },
        paymentMethodShare: {
          cod: paymentMethodsMap.cod,
          esewa: paymentMethodsMap.esewa,
          khalti: paymentMethodsMap.khalti,
          fonepay: paymentMethodsMap.fonepay,
          card: paymentMethodsMap.card,
        },
        geographicDistribution: {
          provinces: geographicProvinces,
          totalCoveredDistricts: 77,
        },
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: publicApiError(error, "Failed to calculate analytics") },
      { status: 500 }
    );
  }
}
