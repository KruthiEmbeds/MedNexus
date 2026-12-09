import type { TransferProposal } from '../../types/domain';

export function validateTransferProposal(proposal: TransferProposal): {
  valid: boolean;
  reason?: string;
} {
  if (proposal.recommended_qty <= 0) {
    return { valid: false, reason: 'Transfer quantity must be positive.' };
  }
  if (proposal.donor_facility_id === proposal.recipient_facility_id) {
    return { valid: false, reason: 'Donor and recipient facilities must differ.' };
  }
  if (proposal.donor_days_cover <= proposal.recipient_days_cover) {
    return { valid: false, reason: 'Donor facility does not have higher days-of-cover than recipient.' };
  }
  return { valid: true };
}

export function summarizeTransfers(proposals: TransferProposal[]) {
  let urgentCount = 0;
  let totalSavingsUsd = 0;
  for (const p of proposals) {
    if (p.priority === 'URGENT') urgentCount += 1;
    totalSavingsUsd += p.savings_usd;
  }
  return {
    total: proposals.length,
    urgentCount,
    totalSavingsUsd: Math.round(totalSavingsUsd * 100) / 100,
  };
}
