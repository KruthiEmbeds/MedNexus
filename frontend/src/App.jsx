import React, { useState } from 'react';
import CommandCentre from './screens/CommandCentre';
import FacilityNetwork from './screens/FacilityNetwork';
import InventoryIntelligence from './screens/InventoryIntelligence';
import StockoutPredictor from './screens/StockoutPredictor';
import ExpiryIntelligence from './screens/ExpiryIntelligence';
import SmartRedistribution from './screens/SmartRedistribution';
import ProcurementIntelligence from './screens/ProcurementIntelligence';
import AIDecisionCentre from './screens/AIDecisionCentre';
import SimulationLab from './screens/SimulationLab';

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
];

export default function App() {
  const [activeTab, setActiveTab] = useState('command');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  const renderScreen = () => {
    switch (activeTab) {
      case 'command':
        return <CommandCentre onNavigate={setActiveTab} />;
      case 'facilities':
        return <FacilityNetwork />;
      case 'inventory':
        return <InventoryIntelligence />;
      case 'stockouts':
        return <StockoutPredictor />;
      case 'expiry':
        return <ExpiryIntelligence />;
      case 'redistribution':
        return <SmartRedistribution />;
      case 'procurement':
        return <ProcurementIntelligence />;
      case 'ai-decision':
        return <AIDecisionCentre />;
      case 'simulation':
        return <SimulationLab />;
      default:
        return <CommandCentre onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex">
      {/* Persistent 240px Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-[240px] bg-surface-container-lowest border-r border-outline-variant flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-outline-variant flex items-center gap-2.5">
          <span className="material-symbols-outlined text-secondary text-[26px]">hub</span>
          <div>
            <span className="font-headline text-[16px] font-bold tracking-tight text-on-surface block leading-none">
              MEDNEXUS
            </span>
            <span className="font-mono text-[10px] text-primary tracking-wider uppercase">
              Supply Intelligence
            </span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const active = item.id === activeTab;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded text-left font-label text-[13px] font-medium transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${
                  active
                    ? 'bg-surface-container-high text-primary border border-outline-variant'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <span className={`material-symbols-outlined text-[19px] ${active ? 'text-primary' : 'text-on-surface-variant'}`}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-outline-variant text-[11px] text-on-surface-variant flex items-center justify-between">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-secondary" />
            Telemetry Live
          </span>
          <span className="font-mono text-outline">v1.0</span>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 64px Top Utility Bar */}
        <header className="h-16 px-6 bg-surface-container-low border-b border-outline-variant flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-1.5 rounded bg-surface-container-high text-on-surface"
              aria-label="Toggle navigation"
            >
              <span className="material-symbols-outlined text-[20px]">menu</span>
            </button>
            <h1 className="font-headline text-[20px] font-semibold text-on-surface">
              {currentNav.label}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-surface-container-high border border-outline-variant font-mono text-[11px] text-secondary">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
              18 Facilities Synced
            </span>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-[1440px] w-full mx-auto">
          {renderScreen()}
        </main>
      </div>
    </div>
  );
}
