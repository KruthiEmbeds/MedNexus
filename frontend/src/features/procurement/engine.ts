import type { ProcurementOrder } from '../../types/domain';

export function calculateReorderPoint(
  dailyUsage: number,
  safetyStockDays: number,
  leadTimeDays: number
): number {
  return Math.ceil(Math.max(0.1, dailyUsage) * (Math.max(0, safetyStockDays) + Math.max(1, leadTimeDays)));
}

export function calculateRecommendedOrderQty(
  currentQty: number,
  incomingQty: number,
  dailyUsage: number,
  safetyStockDays: number,
  leadTimeDays: number
): number {
  const netPosition = Math.max(0, currentQty) + Math.max(0, incomingQty);
  const reorderPoint = calculateReorderPoint(dailyUsage, safetyStockDays, leadTimeDays);
  if (netPosition >= reorderPoint) return 0;
  const targetStock = Math.ceil(Math.max(0.1, dailyUsage) * (safetyStockDays + leadTimeDays + 14));
  return Math.max(20, targetStock - netPosition);
}

export function summarizeProcurementOrders(orders: ProcurementOrder[]) {
  let immediate = 0;
  let totalCostUsd = 0;
  for (const o of orders) {
    if (o.urgency === 'IMMEDIATE') immediate += 1;
    totalCostUsd += o.estimated_cost_usd;
  }
  return {
    total: orders.length,
    immediate,
    totalCostUsd: Math.round(totalCostUsd * 100) / 100,
  };
}
