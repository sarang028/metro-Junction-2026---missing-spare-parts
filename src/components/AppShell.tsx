import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Calculator,
  Camera,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Factory,
  FileSpreadsheet,
  Home,
  Layers,
  MapPin,
  Maximize2,
  Menu,
  Moon,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Siren,
  Sun,
  Truck,
  Warehouse,
  X,
} from 'lucide-react';
import {
  AppSection,
  HACKATHON_DEMO_STEPS,
  usePartBridge,
} from '../context/PartBridgeContext';
import { UserRole } from '../types/partbridge';

interface NavItem {
  id: AppSection;
  label: string;
  icon: React.ReactNode;
  roles: UserRole[];
  badge?: string;
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    role,
    setRole,
    activeSection,
    setActiveSection,
    darkMode,
    toggleDarkMode,
    lowPerfMode,
    toggleLowPerfMode,
    forceWebglFallback,
    toggleForceWebglFallback,
    setPresentationOpen,
    factories,
    suppliers,
    activeFactory,
    setActiveFactoryId,
    activeSupplier,
    setActiveSupplierId,
    requests,
    orders,
    toasts,
    dismissToast,
    demoModeActive,
    demoStep,
    startLiveDemo,
    nextDemoStep,
    prevDemoStep,
    exitDemo,
    resetDemoState,
  } = usePartBridge();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const openRequestsCount = requests.filter(
    (r) => r.status !== 'Production Restarted'
  ).length;
  const activeOrdersCount = orders.filter(
    (o) => o.currentStatus !== 'Production Restarted'
  ).length;

  const navItems: NavItem[] = [
    {
      id: 'landing',
      label: 'Platform Overview',
      icon: <Home className="w-4 h-4" />,
      roles: ['factory', 'supplier', 'admin'],
    },
    {
      id: 'factory-dashboard',
      label: 'Factory Dashboard',
      icon: <Factory className="w-4 h-4" />,
      roles: ['factory'],
    },
    {
      id: 'emergency-requests',
      label: 'Emergency Requests',
      icon: <Siren className="w-4 h-4" />,
      roles: ['factory'],
      badge: openRequestsCount > 0 ? String(openRequestsCount) : undefined,
    },
    {
      id: 'smart-search',
      label: 'Smart Part Discovery',
      icon: <Search className="w-4 h-4" />,
      roles: ['factory', 'admin'],
    },
    {
      id: 'ai-identify',
      label: 'Visual / OCR Identify',
      icon: <Camera className="w-4 h-4" />,
      roles: ['factory'],
    },
    {
      id: 'order-tracking',
      label: 'Order & Delivery Track',
      icon: <Truck className="w-4 h-4" />,
      roles: ['factory', 'supplier'],
      badge: activeOrdersCount > 0 ? String(activeOrdersCount) : undefined,
    },
    {
      id: 'supplier-dashboard',
      label: 'Supplier Operations',
      icon: <Warehouse className="w-4 h-4" />,
      roles: ['supplier'],
      badge: openRequestsCount > 0 ? String(openRequestsCount) : undefined,
    },
    {
      id: 'inventory-digitization',
      label: 'Inventory Digitization',
      icon: <FileSpreadsheet className="w-4 h-4" />,
      roles: ['supplier'],
    },
    {
      id: 'admin-dashboard',
      label: 'Network Admin Analytics',
      icon: <BarChart3 className="w-4 h-4" />,
      roles: ['admin'],
    },
    {
      id: 'network-map',
      label: 'Nagpur Cluster Map',
      icon: <MapPin className="w-4 h-4" />,
      roles: ['factory', 'supplier', 'admin'],
    },
    {
      id: 'downtime-calculator',
      label: 'Downtime Calculator',
      icon: <Calculator className="w-4 h-4" />,
      roles: ['factory', 'supplier', 'admin'],
    },
    {
      id: 'roadmap-business',
      label: 'Roadmap & Business Model',
      icon: <Layers className="w-4 h-4" />,
      roles: ['factory', 'supplier', 'admin'],
    },
  ];

  const visibleNav = navItems.filter((item) => item.roles.includes(role));
  const currentDemoStepInfo = HACKATHON_DEMO_STEPS[demoStep - 1] || HACKATHON_DEMO_STEPS[0];

  const handleNavClick = (id: AppSection) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1220] text-[#0B1220] dark:text-slate-100 transition-colors overflow-x-hidden">
        {/* Top Enterprise Bar */}
        <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0B1220]/95 backdrop-blur-sm">
          <div className="flex flex-wrap md:flex-nowrap items-center justify-between gap-2 px-3 sm:px-5 py-2 md:py-0 md:h-14">
            <div className="flex items-center gap-2 min-w-0 shrink-0">
              <button
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="lg:hidden p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
              <button
                onClick={() => handleNavClick('landing')}
                className="flex items-center gap-2 text-left group shrink-0"
              >
                <div className="w-8 h-8 rounded bg-[#0B1220] dark:bg-[#FF6B35] flex items-center justify-center text-white font-bold text-sm shrink-0 border border-slate-700 dark:border-orange-400">
                  PB
                </div>
                <div className="leading-tight hidden sm:block">
                  <div className="flex items-center gap-2">
                    <span className="font-bold tracking-tight text-sm text-slate-900 dark:text-white">
                      PartBridge AI
                    </span>
                    <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      Prototype / Demo
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Find the Part. Restart the Line.
                  </div>
                </div>
              </button>
            </div>

            {/* Instant Role Switcher */}
            <div className="order-3 md:order-2 w-full md:w-auto flex items-center justify-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 p-0.5">
              {(
                [
                  { id: 'factory', label: 'Factory / Buyer', short: 'Factory' },
                  { id: 'supplier', label: 'Spare Part Supplier', short: 'Supplier' },
                  { id: 'admin', label: 'Network Admin', short: 'Admin' },
                ] as const
              ).map((r) => {
                const active = role === r.id;
                return (
                  <button
                    key={r.id}
                    onClick={() => setRole(r.id)}
                    className={`flex-1 md:flex-none px-2.5 py-1 text-xs font-semibold rounded transition-colors ${
                      active
                        ? 'bg-[#0B1220] dark:bg-[#FF6B35] text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span className="hidden md:inline">{r.label}</span>
                    <span className="md:hidden">{r.short}</span>
                  </button>
                );
              })}
            </div>

            {/* Right Controls */}
            <div className="order-2 md:order-3 flex items-center gap-1.5 sm:gap-2 shrink-0">
              {role === 'factory' && (
                <select
                  aria-label="Active Demo Factory"
                  value={activeFactory.id}
                  onChange={(e) => setActiveFactoryId(e.target.value)}
                  className="hidden 2xl:block max-w-[190px] truncate px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                >
                  {factories.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              )}
              {role === 'supplier' && (
                <select
                  aria-label="Active Demo Supplier"
                  value={activeSupplier.id}
                  onChange={(e) => setActiveSupplierId(e.target.value)}
                  className="hidden 2xl:block max-w-[190px] truncate px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}

              <button
                onClick={() => setPresentationOpen(true)}
                className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#FF6B35]"
                title="Fullscreen Cinematic Presentation Mode"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#FF6B35]" />
                Pitch Mode
              </button>

              <button
                onClick={startLiveDemo}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold rounded bg-[#FF6B35] text-white hover:bg-[#e55a27] shadow-sm transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span className="hidden sm:inline">Start Live Demo</span>
                <span className="sm:hidden">Demo</span>
              </button>

              <button
                onClick={toggleDarkMode}
                className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Guided 13-Step Hackathon Live Demo Bar */}
          {demoModeActive && (
            <div className="border-t border-orange-500/30 bg-[#0B1220] text-white px-3 sm:px-5 py-2.5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 max-w-[1600px] mx-auto">
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <span className="px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider rounded bg-[#FF6B35] text-white shrink-0">
                    Demo Step {demoStep} / {HACKATHON_DEMO_STEPS.length}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-orange-300">
                      {currentDemoStepInfo.title}
                    </div>
                    <p className="text-xs text-slate-200 leading-snug">
                      {currentDemoStepInfo.instruction}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={prevDemoStep}
                    disabled={demoStep <= 1}
                    className="px-2.5 py-1 text-xs font-medium rounded border border-slate-600 hover:bg-slate-800 disabled:opacity-40"
                  >
                    Previous Step
                  </button>
                  <button
                    onClick={nextDemoStep}
                    disabled={demoStep >= HACKATHON_DEMO_STEPS.length}
                    className="px-2.5 py-1 text-xs font-semibold rounded bg-[#FF6B35] hover:bg-[#e55a27] disabled:opacity-40"
                  >
                    Next Step
                  </button>
                  <button
                    onClick={resetDemoState}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-600 hover:bg-slate-800"
                    title="Reset demo dataset"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset Demo
                  </button>
                  <button
                    onClick={exitDemo}
                    className="px-2.5 py-1 text-xs font-medium rounded text-slate-300 hover:text-white hover:bg-slate-800"
                  >
                    Exit Demo
                  </button>
                </div>
              </div>
            </div>
          )}
        </header>

        <div className="flex-1 flex relative min-w-0">
          {/* Desktop Collapsible Sidebar */}
          <aside
            className={`hidden lg:flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1220] transition-all duration-200 shrink-0 ${
              sidebarCollapsed ? 'w-16' : 'w-60'
            }`}
          >
            <div className="p-2 flex justify-end border-b border-slate-100 dark:border-slate-800/80">
              <button
                onClick={() => setSidebarCollapsed((v) => !v)}
                className="p-1.5 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {sidebarCollapsed ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronLeft className="w-4 h-4" />
                )}
              </button>
            </div>

            <nav className="flex-1 p-2 space-y-1 overflow-y-auto" aria-label="Primary Sidebar">
              {visibleNav.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-[#0B1220] dark:bg-slate-800 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className={isActive ? 'text-[#FF6B35]' : 'text-slate-400'}>
                        {item.icon}
                      </span>
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </span>
                    {!sidebarCollapsed && item.badge && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-[#FF6B35]/20 text-[#FF6B35]">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {!sidebarCollapsed && (
              <div className="p-3 m-2 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
                  Nagpur Demo Cluster
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  LocalStorage synced. Fictional entities & simulated pricing for Junction 2027.
                </p>
                <div className="pt-1 space-y-1">
                  <button
                    onClick={toggleLowPerfMode}
                    className={`w-full inline-flex items-center justify-between px-2 py-1 text-[11px] font-medium rounded border ${
                      lowPerfMode
                        ? 'border-[#FF6B35] bg-orange-500/10 text-[#FF6B35]'
                        : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      <Cpu className="w-3 h-3" />
                      Low-Perf 3D
                    </span>
                    <span>{lowPerfMode ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    onClick={toggleForceWebglFallback}
                    className={`w-full inline-flex items-center justify-between px-2 py-1 text-[11px] font-medium rounded border ${
                      forceWebglFallback
                        ? 'border-amber-500 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span>2D/SVG Fallback</span>
                    <span>{forceWebglFallback ? 'ON' : 'AUTO'}</span>
                  </button>
                </div>
                <button
                  onClick={resetDemoState}
                  className="w-full mt-1 inline-flex items-center justify-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-200/60 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Demo Data
                </button>
              </div>
            )}
          </aside>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <div
                className="fixed inset-0 bg-slate-950/60"
                onClick={() => setMobileMenuOpen(false)}
              />
              <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0B1220] border-r border-slate-200 dark:border-slate-800 flex flex-col p-3 space-y-2 z-10">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                  <span className="font-bold text-sm">PartBridge AI Navigation</span>
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <nav className="space-y-1 flex-1 overflow-y-auto">
                  {visibleNav.map((item) => {
                    const isActive = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleNavClick(item.id)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-xs font-medium ${
                          isActive
                            ? 'bg-[#0B1220] dark:bg-slate-800 text-white'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          {item.icon}
                          {item.label}
                        </span>
                        {item.badge && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-[#FF6B35]/20 text-[#FF6B35]">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
                <button
                  onClick={resetDemoState}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded border border-slate-300 dark:border-slate-700"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Demo State
                </button>
              </aside>
            </div>
          )}

          {/* Main Workspace */}
          <main className="flex-1 min-w-0 p-4 sm:p-6 max-w-[1600px] mx-auto w-full overflow-x-hidden">
            {children}
          </main>
        </div>

        {/* Footer Disclaimer */}
        <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1220] px-5 py-3 text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-[#FF6B35]" />
            <span>
              <strong>PartBridge AI</strong> — Prototype / Demo Environment (Junction 2027 Hackathon Submission).
            </span>
          </div>
          <span>
            All factories, suppliers, inventory counts, delivery ETAs, and savings estimates are simulated demonstration data.
          </span>
        </footer>

        {/* Toast Notifications */}
        <div
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
          aria-live="polite"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className="pointer-events-auto flex items-start justify-between gap-3 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-lg"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      t.type === 'success'
                        ? 'bg-emerald-500'
                        : t.type === 'error'
                          ? 'bg-red-500'
                          : t.type === 'warning'
                            ? 'bg-amber-500'
                            : 'bg-blue-500'
                    }`}
                  />
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    {t.title}
                  </span>
                </div>
                {t.description && (
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
                    {t.description}
                  </p>
                )}
              </div>
              <button
                onClick={() => dismissToast(t.id)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
