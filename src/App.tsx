import React from 'react';
import { PartBridgeProvider, usePartBridge } from './context/PartBridgeContext';
import { AppShell } from './components/AppShell';
import { LandingPage } from './pages/LandingPage';
import { FactoryDashboardPage } from './pages/FactoryDashboardPage';
import { SmartPartDiscoveryPage } from './pages/SmartPartDiscoveryPage';
import { AiSparePartIdentifyPage } from './pages/AiSparePartIdentifyPage';
import { EmergencyRequestsPage } from './pages/EmergencyRequestsPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { SupplierDashboardPage } from './pages/SupplierDashboardPage';
import { InventoryDigitizationPage } from './pages/InventoryDigitizationPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { NetworkMapPage } from './pages/NetworkMapPage';
import { DowntimeCalculatorPage } from './pages/DowntimeCalculatorPage';
import { RoadmapBusinessPage } from './pages/RoadmapBusinessPage';

const ActiveView: React.FC = () => {
  const { activeSection } = usePartBridge();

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

export function App() {
  return (
    <PartBridgeProvider>
      <AppShell>
        <ActiveView />
      </AppShell>
    </PartBridgeProvider>
  );
}

export default App;
