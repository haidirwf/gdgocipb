import type {
  BusinessDataset,
  DemandForecastItem,
  FinancialSummary,
  Product,
  Sale,
  Supplier,
  SupplierComparisonOption,
  SupplierProduct,
  Quotation,
} from "@/types/opsmate";

/**
 * Deterministic demand forecasting using weighted moving average:
 * 60% last-7-day velocity + 40% last-30-day velocity.
 * Never delegates numerical forecasting to an LLM.
 */
export function calculateDemandForecast(
  products: Product[],
  sales: Sale[],
  horizonDays = 10
): DemandForecastItem[] {
  const now = Date.now();
  const ms7d = 7 * 86400000;
  const ms30d = 30 * 86400000;

  const qty7d = new Map<string, number>();
  const qty30d = new Map<string, number>();

  for (const sale of sales) {
    if (sale.status === "refunded") continue;
    const age = now - new Date(sale.soldAt).getTime();
    if (age < 0 || age > ms30d) continue;

    for (const item of sale.items) {
      qty30d.set(item.productId, (qty30d.get(item.productId) ?? 0) + item.quantity);
      if (age <= ms7d) {
        qty7d.set(item.productId, (qty7d.get(item.productId) ?? 0) + item.quantity);
      }
    }
  }

  return products.map((product) => {
    const demand7dAvg = Number(((qty7d.get(product.id) ?? 0) / 7).toFixed(2));
    const demand30dAvg = Number(((qty30d.get(product.id) ?? 0) / 30).toFixed(2));
    const avgDailyDemand = Number(
      (demand7dAvg * 0.6 + demand30dAvg * 0.4).toFixed(2)
    );
    const projectedDemand = Math.ceil(avgDailyDemand * horizonDays);
    const safetyBuffer = Math.ceil(product.minStockThreshold);
    const daysOfCover =
      avgDailyDemand > 0
        ? Number((product.stockQty / avgDailyDemand).toFixed(1))
        : product.stockQty > 0
          ? 99
          : 0;

    const targetStock = projectedDemand + safetyBuffer;
    const shortageQty = Math.max(0, targetStock - product.stockQty);
    const recommendedOrderQty = shortageQty > 0 ? Math.ceil(shortageQty) : 0;
    const estimatedOrderCost = recommendedOrderQty * product.purchasePrice;

    let status: DemandForecastItem["status"] = "healthy";
    if (product.stockQty <= product.minStockThreshold || daysOfCover <= 4) {
      status = "critical";
    } else if (shortageQty > 0 || daysOfCover < horizonDays) {
      status = "low";
    } else if (daysOfCover > 45 && product.stockQty > product.minStockThreshold * 3) {
      status = "overstock";
    }

    return {
      productId: product.id,
      sku: product.sku,
      productName: product.name,
      unit: product.unit,
      stockQty: product.stockQty,
      minStockThreshold: product.minStockThreshold,
      avgDailyDemand,
      demand7dAvg,
      demand30dAvg,
      projectedDemand,
      safetyBuffer,
      daysOfCover,
      shortageQty,
      recommendedOrderQty,
      estimatedOrderCost,
      status,
    };
  });
}

/**
 * Deterministic financial engine strictly separating Revenue, COGS,
 * Gross Profit, Operating Expenses, Net Profit, and Cash Flow (PRD Section 3.4).
 */
export function calculateFinancialSummary(data: BusinessDataset): FinancialSummary {
  const activeSales = data.sales.filter((s) => s.status !== "refunded");
  const totalRevenue = activeSales.reduce((acc, s) => acc + s.totalRevenue, 0);
  const totalCogs = activeSales.reduce((acc, s) => acc + s.totalCogs, 0);
  const grossProfit = totalRevenue - totalCogs;
  const grossMarginPct = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

  const operatingExpenses = data.expenses
    .filter((e) => !e.referencePoId)
    .reduce((acc, e) => acc + e.amount, 0);
  const estimatedNetProfit = grossProfit - operatingExpenses;
  const netMarginPct =
    totalRevenue > 0 ? (estimatedNetProfit / totalRevenue) * 100 : 0;

  const paidSupplierTotal = data.payments
    .filter((p) => p.status === "confirmed")
    .reduce((acc, p) => acc + p.amount, 0);

  const cashInflow = totalRevenue;
  const cashOutflow = operatingExpenses + paidSupplierTotal;
  const netCashFlow = cashInflow - cashOutflow;

  const inventoryValue = data.products.reduce(
    (acc, p) => acc + p.stockQty * p.purchasePrice,
    0
  );

  const committedPoTotal = data.purchaseOrders
    .filter((po) =>
      ["submitted", "partially_received", "received"].includes(po.status)
    )
    .reduce((acc, po) => acc + po.totalAmount, 0);
  const accountsPayable = Math.max(0, committedPoTotal - paidSupplierTotal);

  return {
    totalRevenue,
    totalCogs,
    grossProfit,
    grossMarginPct,
    operatingExpenses,
    estimatedNetProfit,
    netMarginPct,
    cashInflow,
    cashOutflow,
    netCashFlow,
    inventoryValue,
    accountsPayable,
    paidSupplierTotal,
  };
}

/**
 * Deterministic supplier & quotation scoring engine.
 * Weighted score: 50% price competitiveness, 25% delivery speed, 25% reliability (onTime & fill rate).
 */
export function compareSuppliersForProduct(
  productId: string,
  requiredQty: number,
  suppliers: Supplier[],
  supplierProducts: SupplierProduct[],
  quotations: Quotation[]
): SupplierComparisonOption[] {
  const options: SupplierComparisonOption[] = [];

  for (const supplier of suppliers) {
    const quote = quotations.find(
      (q) =>
        q.productId === productId &&
        q.supplierId === supplier.id &&
        (q.status === "received" || q.status === "selected")
    );
    const catalog = supplierProducts.find(
      (sp) => sp.productId === productId && sp.supplierId === supplier.id && sp.isAvailable
    );

    if (!quote && !catalog) continue;

    const unitPrice = quote ? quote.quotedUnitPrice : catalog!.unitPrice;
    const minOrderQty = catalog?.minOrderQty ?? 1;
    const deliveryDays = quote ? quote.deliveryDays : catalog?.leadTimeDays ?? supplier.deliveryLeadDays;
    const orderQty = Math.max(requiredQty, minOrderQty);

    options.push({
      supplierId: supplier.id,
      supplierName: supplier.name,
      city: supplier.city,
      unitPrice,
      minOrderQty,
      orderQty,
      totalCost: orderQty * unitPrice,
      deliveryDays,
      onTimeRate: supplier.onTimeRate,
      fillRate: supplier.fillRate,
      paymentTerms: supplier.paymentTerms,
      score: 0,
      source: quote ? "quotation" : "catalog",
      quotationId: quote?.id,
    });
  }

  if (options.length === 0) return [];

  const minPrice = Math.min(...options.map((o) => o.unitPrice));
  const minLead = Math.min(...options.map((o) => Math.max(1, o.deliveryDays)));

  for (const opt of options) {
    const priceScore = (minPrice / Math.max(1, opt.unitPrice)) * 50;
    const speedScore = (minLead / Math.max(1, opt.deliveryDays)) * 25;
    const reliabilityScore = ((opt.onTimeRate * 0.6 + opt.fillRate * 0.4) / 100) * 25;
    opt.score = Number((priceScore + speedScore + reliabilityScore).toFixed(1));
  }

  return options.sort((a, b) => b.score - a.score);
}

export interface ProductPerformanceMetric {
  productId: string;
  sku: string;
  name: string;
  unit: string;
  unitsSold: number;
  revenue: number;
  cogs: number;
  profit: number;
  marginPct: number;
  stockQty: number;
  inventoryValue: number;
}

export function calculateProductPerformance(
  products: Product[],
  sales: Sale[]
): ProductPerformanceMetric[] {
  const agg = new Map<
    string,
    { units: number; revenue: number; cogs: number }
  >();

  for (const sale of sales) {
    if (sale.status === "refunded") continue;
    for (const item of sale.items) {
      const cur = agg.get(item.productId) ?? { units: 0, revenue: 0, cogs: 0 };
      cur.units += item.quantity;
      cur.revenue += item.subtotal;
      cur.cogs += item.quantity * item.unitCost;
      agg.set(item.productId, cur);
    }
  }

  return products
    .map((p) => {
      const stats = agg.get(p.id) ?? { units: 0, revenue: 0, cogs: 0 };
      const profit = stats.revenue - stats.cogs;
      const marginPct =
        stats.revenue > 0 ? (profit / stats.revenue) * 100 : 0;
      return {
        productId: p.id,
        sku: p.sku,
        name: p.name,
        unit: p.unit,
        unitsSold: stats.units,
        revenue: stats.revenue,
        cogs: stats.cogs,
        profit,
        marginPct,
        stockQty: p.stockQty,
        inventoryValue: p.stockQty * p.purchasePrice,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);
}

export function buildDailySalesSeries(sales: Sale[], days = 14) {
  const buckets = new Map<
    string,
    { date: string; label: string; revenue: number; profit: number; orders: number }
  >();
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const label = new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
    }).format(d);
    buckets.set(key, { date: key, label, revenue: 0, profit: 0, orders: 0 });
  }

  for (const sale of sales) {
    if (sale.status === "refunded") continue;
    const key = sale.soldAt.slice(0, 10);
    const b = buckets.get(key);
    if (b) {
      b.revenue += sale.totalRevenue;
      b.profit += sale.totalRevenue - sale.totalCogs;
      b.orders += 1;
    }
  }

  return Array.from(buckets.values());
}

export interface DeterministicInsight {
  id: string;
  severity: "critical" | "warning" | "info" | "success";
  title: string;
  detail: string;
  metricLabel: string;
}

export function generateDeterministicInsights(
  data: BusinessDataset
): DeterministicInsight[] {
  const forecasts = calculateDemandForecast(data.products, data.sales, 10);
  const fin = calculateFinancialSummary(data);
  const insights: DeterministicInsight[] = [];

  const criticalItems = forecasts.filter((f) => f.status === "critical");
  if (criticalItems.length > 0) {
    const top = criticalItems.sort((a, b) => a.daysOfCover - b.daysOfCover)[0];
    insights.push({
      id: "ins-stockout",
      severity: "critical",
      title: `${criticalItems.length} SKU kritis berisiko kehabisan stok`,
      detail: `${top.productName} (${top.sku}) tersisa ${top.stockQty} ${top.unit} dengan estimasi habis dalam ${top.daysOfCover} hari. Rekomendasi restock ${top.recommendedOrderQty} ${top.unit}.`,
      metricLabel: `${top.daysOfCover} hari tersisa`,
    });
  }

  const pendingApprovals = data.approvals.filter((a) => a.status === "pending");
  if (pendingApprovals.length > 0) {
    const sum = pendingApprovals.reduce((acc, a) => acc + a.amount, 0);
    insights.push({
      id: "ins-approval",
      severity: "warning",
      title: `${pendingApprovals.length} tindakan kritis menunggu persetujuan`,
      detail: `Terdapat draft eksekusi dari AI Agent senilai Rp ${Math.round(sum).toLocaleString("id-ID")} yang membutuhkan otorisasi Business Owner.`,
      metricLabel: `${pendingApprovals.length} menunggu`,
    });
  }

  const overstockItems = forecasts.filter((f) => f.status === "overstock");
  if (overstockItems.length > 0) {
    const lockedValue = overstockItems.reduce(
      (acc, item) => acc + item.stockQty * (data.products.find((p) => p.id === item.productId)?.purchasePrice ?? 0),
      0
    );
    insights.push({
      id: "ins-overstock",
      severity: "info",
      title: `${overstockItems.length} produk terdeteksi overstock (>45 hari)`,
      detail: `Modal tertahan sebesar Rp ${Math.round(lockedValue).toLocaleString("id-ID")} pada produk lambat bergerak (${overstockItems.map((i) => i.productName).join(", ")}).`,
      metricLabel: `>45 hari stok`,
    });
  }

  insights.push({
    id: "ins-margin",
    severity: fin.netMarginPct >= 15 ? "success" : "warning",
    title: `Margin laba kotor ${fin.grossMarginPct.toFixed(1)}% & laba bersih ${fin.netMarginPct.toFixed(1)}%`,
    detail: `Arus kas bersih periode aktif tercatat Rp ${Math.round(fin.netCashFlow).toLocaleString("id-ID")} dengan kewajiban supplier Rp ${Math.round(fin.accountsPayable).toLocaleString("id-ID")}.`,
    metricLabel: `Net ${fin.netMarginPct.toFixed(1)}%`,
  });

  return insights;
}
