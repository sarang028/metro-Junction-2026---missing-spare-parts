import React, { Suspense, lazy } from 'react';
import { PartBridgeProvider, usePartBridge } from './context/PartBridgeContext';
import { AppShell } from './components/AppShell';
import { PresentationModeModal } from './components/PresentationModeModal';

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const FactoryDashboardPage = lazy(() =>
  import('./pages/FactoryDashboardPage').then((m) => ({ default: m.FactoryDashboardPage }))
);
const SmartPartDiscoveryPage = lazy(() =>
  import('./pages/SmartPartDiscoveryPage').then((m) => ({ default: m.SmartPartDiscoveryPage }))
);
const AiSparePartIdentifyPage = lazy(() =>
  import('./pages/AiSparePartIdentifyPage').then((m) => ({ default: m.AiSparePartIdentifyPage }))
);
const EmergencyRequestsPage = lazy(() =>
  import('./pages/EmergencyRequestsPage').then((m) => ({ default: m.EmergencyRequestsPage }))
);
const OrderTrackingPage = lazy(() =>
  import('./pages/OrderTrackingPage').then((m) => ({ default: m.OrderTrackingPage }))
);
const SupplierDashboardPage = lazy(() =>
  import('./pages/SupplierDashboardPage').then((m) => ({ default: m.SupplierDashboardPage }))
);
const InventoryDigitizationPage = lazy(() =>
  import('./pages/InventoryDigitizationPage').then((m) => ({
    default: m.InventoryDigitizationPage,
  }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const NetworkMapPage = lazy(() =>
  import('./pages/NetworkMapPage').then((m) => ({ default: m.NetworkMapPage }))
);
const DowntimeCalculatorPage = lazy(() =>
  import('./pages/DowntimeCalculatorPage').then((m) => ({ default: m.DowntimeCalculatorPage }))
);
const RoadmapBusinessPage = lazy(() =>
  import('./pages/RoadmapBusinessPage').then((m) => ({ default: m.RoadmapBusinessPage }))
);

const RouteSkeleton: React.FC = () => (
  <div className="space-y-4 animate-pulse">
    <div className="h-24 rounded-lg bg-slate-200 dark:bg-slate-800/80" />
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="h-28 rounded-lg bg-slate-200 dark:bg-slate-800/80" />
      <div className="h-28 rounded-lg bg-slate-200 dark:bg-slate-800/80" />
      <div className="h-28 rounded-lg bg-slate-200 dark:bg-slate-800/80" />
    </div>
    <div className="h-64 rounded-lg bg-slate-200 dark:bg-slate-800/80" />
  </div>
);

const ActiveView: React.FC = () => {
  const { activeSection } = usePartBridge();

  const renderPage = () => {
    switch (activeSection) {
      case 'landing':
        return <LandingPage />;
      case 'factory-dashboard':
        return <FactoryDashboardPage />;
      case 'smart-search':
        return <SmartPartDiscoveryPage />;
      case 'ai-identify':
        return <AiSparePartIdentifyPage />;
      case 'emergency-requests':
        return <EmergencyRequestsPage />;
      case 'order-tracking':
        return <OrderTrackingPage />;
      case 'supplier-dashboard':
        return <SupplierDashboardPage />;
      case 'inventory-digitization':
        return <InventoryDigitizationPage />;
      case 'admin-dashboard':
        return <AdminDashboardPage />;
      case 'network-map':
        return <NetworkMapPage />;
      case 'downtime-calculator':
        return <DowntimeCalculatorPage />;
      case 'roadmap-business':
        return <RoadmapBusinessPage />;
      default:
        return <LandingPage />;
    }
  };

  return <Suspense fallback={<RouteSkeleton />}>{renderPage()}</Suspense>;
};

export function App() {
  return (
    <PartBridgeProvider>
      <AppShell>
        <ActiveView />
      </AppShell>
      <PresentationModeModal />
    </PartBridgeProvider>
  );
}

export default App;
