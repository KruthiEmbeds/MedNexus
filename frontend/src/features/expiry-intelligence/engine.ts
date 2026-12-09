import type { ExpiryAlert, ExpirySeverity } from '../../types/domain';

export function classifyExpirySeverity(daysToExpiry: number): ExpirySeverity {
  if (daysToExpiry <= 15) return 'CRITICAL';
  if (daysToExpiry <= 30) return 'WARNING';
  return 'WATCH';
}

export function calculatePotentialWastage(
  quantity: number,
  dailyUsage: number,
  daysToExpiry: number,
  unitCostUsd: number
): { units: number; valueUsd: number } {
  const safeDays = Math.max(0, daysToExpiry);
  const expectedConsumed = Math.round(Math.max(0, dailyUsage) * safeDays);
  const units = Math.max(0, quantity - expectedConsumed);
  const valueUsd = Math.round(units * Math.max(0, unitCostUsd) * 100) / 100;
  return { units, valueUsd };
}

export function summarizeExpiryAlerts(alerts: ExpiryAlert[]) {
  let urgent15d = 0;
  let totalWastageUsd = 0;
  for (const a of alerts) {
    if (a.days_to_expiry <= 15) urgent15d += 1;
    totalWastageUsd += a.potential_wastage_usd;
  }
  return {
    totalAlerts: alerts.length,
    urgent15d,
    totalWastageUsd: Math.round(totalWastageUsd * 100) / 100,
  };
}
