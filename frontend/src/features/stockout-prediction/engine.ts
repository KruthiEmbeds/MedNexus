import type { RiskLevel, StockoutPrediction } from '../../types/domain';

export function classifyStockoutRisk(
  daysUntilStockout: number,
  leadTimeDays: number,
  safetyStockDays: number
): RiskLevel {
  if (daysUntilStockout <= 3.0) return 'CRITICAL';
  if (daysUntilStockout <= leadTimeDays) return 'HIGH';
  if (daysUntilStockout <= safetyStockDays) return 'MODERATE';
  return 'LOW';
}

export function computeDaysUntilStockout(currentQty: number, dailyUsage: number): number {
  const safeQty = Math.max(0, currentQty);
  const safeUsage = Math.max(0.1, dailyUsage);
  return Math.round((safeQty / safeUsage) * 10) / 10;
}

export function summarizeStockoutPredictions(predictions: StockoutPrediction[]) {
  let critical = 0;
  let high = 0;
  let moderate = 0;
  let low = 0;

  for (const p of predictions) {
    if (p.risk_level === 'CRITICAL') critical += 1;
    else if (p.risk_level === 'HIGH') high += 1;
    else if (p.risk_level === 'MODERATE') moderate += 1;
    else low += 1;
  }

  return { critical, high, moderate, low, total: predictions.length };
}
