import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataTable, type TableColumn } from '../components/ui/Primitives';
import RedistributionView from './redistribution/RedistributionView';
import SimulationView from './simulation/SimulationView';
import { api } from '../services/api';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function expectNoAxeViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      'color-contrast': { enabled: false }, // jsdom does not compute CSS styles
    },
  });
  expect(results.violations).toEqual([]);
}

describe('MEDNEXUS UI Components & Accessibility', () => {
  it('renders DataTable with caption, scope="col", empty state, and zero axe violations', async () => {
    interface Row {
      id: string;
      name: string;
    }
    const cols: TableColumn<Row>[] = [
      { key: 'id', label: 'ID', render: (r) => r.id },
      { key: 'name', label: 'Name', render: (r) => r.name },
    ];

    const { container, rerender } = render(
      <DataTable caption="Test medicine table" columns={cols} rows={[{ id: 'MED-1', name: 'Meropenem' }]} rowKey={(r) => r.id} />
    );

    expect(screen.getByText('Test medicine table')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'ID' })).toHaveAttribute('scope', 'col');
    expect(screen.getByText('Meropenem')).toBeInTheDocument();
    await expectNoAxeViolations(container);

    rerender(<DataTable caption="Empty table" columns={cols} rows={[]} rowKey={(r) => r.id} emptyMessage="No batches available." />);
    expect(screen.getByText('No batches available.')).toBeInTheDocument();
  });

  it('renders RedistributionView, handles approval, and passes axe audit', async () => {
    vi.spyOn(api, 'getRedistribution').mockResolvedValue({
      recommendations: [
        {
          transfer_code: 'TR-9001',
          medicine_id: 1,
          medicine_code: 'MED-4092',
          medicine_name: 'Meropenem 1g IV',
          unit: 'vials',
          donor_facility_id: 1,
          donor_code: 'FAC-101',
          donor_name: 'St. Jude Central',
          donor_days_cover: 30,
          recipient_facility_id: 2,
          recipient_code: 'FAC-102',
          recipient_name: 'Mercy North',
          recipient_days_cover: 2.1,
          recommended_qty: 120,
          distance_km: 14.2,
          eta_hours: 0.6,
          savings_usd: 3420,
          priority: 'URGENT',
        },
      ],
      approved_orders: [],
    });
    const approveSpy = vi.spyOn(api, 'approveRedistribution').mockResolvedValue({ status: 'approved', transfer_code: 'TR-9001' });

    const { container } = render(<RedistributionView />);
    await waitFor(() => expect(screen.getByText('TR-9001')).toBeInTheDocument());
    await expectNoAxeViolations(container);

    fireEvent.click(screen.getByRole('button', { name: /Approve Transfer/i }));
    await waitFor(() => expect(approveSpy).toHaveBeenCalledTimes(1));
    expect(screen.getByText(/Transfer TR-9001 approved/i)).toBeInTheDocument();
  });

  it('renders SimulationView, recalculates on slider/button interaction, and passes axe audit', async () => {
    const simSpy = vi.spyOn(api, 'runSimulation').mockResolvedValue({
      parameters: { demand_multiplier: 1.0, inventory_multiplier: 1.0, lead_time_delta: 0 },
      summary: {
        critical_stockouts: 13,
        high_stockouts: 7,
        feasible_transfers: 38,
        immediate_pos: 19,
        total_po_cost_usd: 674205.65,
      },
      top_stockouts: [],
      top_transfers: [],
    });

    const { container } = render(<SimulationView />);
    await waitFor(() => expect(screen.getByText(/Projected PO Spend/i)).toBeInTheDocument());
    await expectNoAxeViolations(container);

    const demandSlider = screen.getByLabelText('Demand Multiplier');
    fireEvent.change(demandSlider, { target: { value: '1.5' } });
    fireEvent.click(screen.getByRole('button', { name: /Run Simulation/i }));
    await waitFor(() => expect(simSpy).toHaveBeenCalledWith({ demand_multiplier: 1.5, inventory_multiplier: 1.0, lead_time_delta: 0 }));
  });
});
