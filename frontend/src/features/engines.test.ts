import { describe, expect, it } from 'vitest';
import { classifyStockoutRisk, computeDaysUntilStockout } from './stockout-prediction/engine';
import { calculatePotentialWastage, classifyExpirySeverity } from './expiry-intelligence/engine';
import { validateTransferProposal } from './redistribution/engine';
import { calculateRecommendedOrderQty, calculateReorderPoint } from './procurement/engine';
import { parseNarrativeLines } from './decision-intelligence/engine';

describe('MEDNEXUS Core Intelligence Engines', () => {
  it('computes days until stockout and classifies risk accurately', () => {
    expect(computeDaysUntilStockout(30, 10)).toBe(3.0);
    expect(classifyStockoutRisk(2.5, 7, 14)).toBe('CRITICAL');
    expect(classifyStockoutRisk(5.0, 7, 14)).toBe('HIGH');
    expect(classifyStockoutRisk(10.0, 7, 14)).toBe('MODERATE');
    expect(classifyStockoutRisk(20.0, 7, 14)).toBe('LOW');
  });

  it('calculates expiry severity and potential wastage units/USD', () => {
    expect(classifyExpirySeverity(10)).toBe('CRITICAL');
    expect(classifyExpirySeverity(25)).toBe('WARNING');
    expect(classifyExpirySeverity(60)).toBe('WATCH');

    const wastage = calculatePotentialWastage(500, 10, 20, 25);
    expect(wastage.units).toBe(300);
    expect(wastage.valueUsd).toBe(7500);
  });

  it('validates redistribution proposals against safety and facility rules', () => {
    const valid = validateTransferProposal({
      transfer_code: 'TR-100',
      medicine_id: 1,
      medicine_code: 'MED-1',
      medicine_name: 'Meropenem 1g IV',
      unit: 'vials',
      donor_facility_id: 1,
      donor_code: 'FAC-101',
      donor_name: 'St. Jude',
      donor_days_cover: 32,
      recipient_facility_id: 2,
      recipient_code: 'FAC-102',
      recipient_name: 'Mercy North',
      recipient_days_cover: 2.5,
      recommended_qty: 100,
      distance_km: 15,
      eta_hours: 0.6,
      savings_usd: 2850,
      priority: 'URGENT',
    });
    expect(valid.valid).toBe(true);

    const sameFacility = validateTransferProposal({
      transfer_code: 'TR-101',
      medicine_id: 1,
      medicine_code: 'MED-1',
      medicine_name: 'Meropenem 1g IV',
      unit: 'vials',
      donor_facility_id: 1,
      donor_code: 'FAC-101',
      donor_name: 'St. Jude',
      donor_days_cover: 32,
      recipient_facility_id: 1,
      recipient_code: 'FAC-101',
      recipient_name: 'St. Jude',
      recipient_days_cover: 2.5,
      recommended_qty: 100,
      distance_km: 0,
      eta_hours: 0.3,
      savings_usd: 2850,
      priority: 'URGENT',
    });
    expect(sameFacility.valid).toBe(false);
  });

  it('calculates procurement reorder points and order quantities', () => {
    expect(calculateReorderPoint(10, 14, 7)).toBe(210);
    expect(calculateRecommendedOrderQty(250, 0, 10, 14, 7)).toBe(0);
    expect(calculateRecommendedOrderQty(50, 20, 10, 14, 7)).toBe(280);
  });

  it('parses AI decision narrative markdown bold segments safely', () => {
    const parsed = parseNarrativeLines('• **Critical Stockout:** 14 alerts');
    expect(parsed[0][1]).toEqual({ text: 'Critical Stockout:', bold: true });
    expect(parsed[0][2]).toEqual({ text: ' 14 alerts', bold: false });
  });
});
