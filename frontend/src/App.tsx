import { Suspense, lazy, useState } from 'react';
import { ErrorBoundary, SkeletonLoader } from './components/ui/Primitives';

const CommandCentreView = lazy(() => import('./features/command-centre/CommandCentreView'));
const FacilityNetworkView = lazy(() => import('./features/facility-network/FacilityNetworkView'));
const InventoryView = lazy(() => import('./features/inventory/InventoryView'));
const StockoutView = lazy(() => import('./features/stockout-prediction/StockoutView'));
const ExpiryView = lazy(() => import('./features/expiry-intelligence/ExpiryView'));
const RedistributionView = lazy(() => import('./features/redistribution/RedistributionView'));
const ProcurementView = lazy(() => import('./features/procurement/ProcurementView'));
const DecisionIntelligenceView = lazy(() => import('./features/decision-intelligence/DecisionIntelligenceView'));
const SimulationView = lazy(() => import('./features/simulation/SimulationView'));

const NAV_ITEMS = [
  { id: 'command', label: 'Command Centre', icon: 'dashboard' },
  { id: 'facilities', label: 'Facility Network', icon: 'domain' },
  { id: 'inventory', label: 'Inventory Intelligence', icon: 'inventory_2' },
  { id: 'stockouts', label: 'Stockout Predictor', icon: 'trending_down' },
  { id: 'expiry', label: 'Expiry Intelligence', icon: 'schedule' },
  { id: 'redistribution', label: 'Smart Redistribution', icon: 'swap_horiz' },
  { id: 'procurement', label: 'Procurement Intelligence', icon: 'shopping_cart' },
  { id: 'ai-decision', label: 'AI Decision Centre', icon: 'neurology' },
  { id: 'simulation', label: 'Simulation Lab', icon: 'science' },
] as const;

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('command');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  const renderScreen = () => {
    switch (activeTab) {
      case 'command':
        return <CommandCentreView onNavigate={setActiveTab} />;
      case 'facilities':
        return <FacilityNetworkView />;
      case 'inventory':
        return <InventoryView />;
      case 'stockouts':
        return <StockoutView />;
      case 'expiry':
        return <ExpiryView />;
      case 'redistribution':
        return <RedistributionView />;
      case 'procurement':
        return <ProcurementView />;
      case 'ai-decision':
        return <DecisionIntelligenceView />;
      case 'simulation':
        return <SimulationView />;
      default:
        return <CommandCentreView onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex">
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-[240px] bg-surface-container-lowest border-r border-outline-variant flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-outline-variant flex items-center gap-2.5">
          <span className="material-symbols-outlined text-secondary text-[26px]" aria-hidden="true">hub</span>
          <div>
            <span className="font-headline text-[16px] font-bold tracking-tight text-on-surface block leading-none">
              MEDNEXUS
            </span>
            <span className="font-mono text-[10px] text-primary tracking-wider uppercase">
              Supply Intelligence
            </span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded text-left font-label text-[13px] font-medium transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                  active
                    ? 'bg-surface-container-high text-primary border border-outline-variant'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <span className={`material-symbols-outlined text-[19px] ${active ? 'text-primary' : 'text-on-surface-variant'}`} aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-outline-variant text-[11px] text-on-surface-variant flex items-center justify-between">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-secondary" aria-hidden="true" />
            Telemetry Live
          </span>
          <span className="font-mono text-outline">v2.0</span>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-6 bg-surface-container-low border-b border-outline-variant flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-1.5 rounded bg-surface-container-high text-on-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              aria-label="Toggle navigation"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">menu</span>
            </button>
            <h1 className="font-headline text-[clamp(1.125rem,1.5vw,1.25rem)] font-semibold text-on-surface">
              {currentNav.label}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-surface-container-high border border-outline-variant font-mono text-[11px] text-secondary">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary" aria-hidden="true" />
              18 Facilities Synced
            </span>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-[1440px] w-full mx-auto">
          <ErrorBoundary>
            <Suspense fallback={<SkeletonLoader rows={6} label={`Loading ${currentNav.label}...`} />}>
              {renderScreen()}
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
