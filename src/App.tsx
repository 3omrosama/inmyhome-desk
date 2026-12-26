import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { DashboardView } from './components/dashboard/DashboardView';
import { TicketsView } from './components/views/TicketsView';
import { AssetsView } from './components/views/AssetsView';
import { InventoryView } from './components/views/InventoryView';
import { DirectoryModuleView } from './components/views/DirectoryModuleView';
import { ReportsView } from './components/views/ReportsView';
import { SettingsView } from './components/views/SettingsView';
import { TicketDetailDrawer } from './components/modals/TicketDetailDrawer';
import { AssetDetailDrawer } from './components/modals/AssetDetailDrawer';
import { QuickActionModal } from './components/modals/QuickActionModal';

const ActiveWorkspace: React.FC = () => {
  const { activeSection } = useApp();

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardView />;
      case 'tickets':
        return <TicketsView />;
      case 'assets':
        return <AssetsView />;
      case 'inventory':
        return <InventoryView />;
      case 'maintenance':
        return <DirectoryModuleView section="maintenance" />;
      case 'employees':
        return <DirectoryModuleView section="employees" />;
      case 'departments':
        return <DirectoryModuleView section="departments" />;
      case 'locations':
        return <DirectoryModuleView section="locations" />;
      case 'vendors':
        return <DirectoryModuleView section="vendors" />;
      case 'reports':
        return <ReportsView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <AppShell>
      {renderSection()}
      <TicketDetailDrawer />
      <AssetDetailDrawer />
      <QuickActionModal />
    </AppShell>
  );
};

export default function App() {
  return (
    <AppProvider>
      <ActiveWorkspace />
    </AppProvider>
  );
}
