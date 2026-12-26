import { Toaster } from "sonner";
import { OpsMateProvider, useOpsMate } from "@/context/OpsMateContext";
import { AppShell } from "@/components/layout/AppShell";
import { AuthPage } from "@/pages/AuthPage";
import { OverviewPage } from "@/pages/OverviewPage";
import { InventoryPage } from "@/pages/InventoryPage";
import { SalesPage } from "@/pages/SalesPage";
import { ProcurementPage } from "@/pages/ProcurementPage";
import { SuppliersPage } from "@/pages/SuppliersPage";
import { FinancePage } from "@/pages/FinancePage";
import { AnalyticsPage } from "@/pages/AnalyticsPage";
import { AIWorkspacePage } from "@/pages/AIWorkspacePage";
import { ActivityLogsPage } from "@/pages/ActivityLogsPage";
import { SettingsPage } from "@/pages/SettingsPage";

function OpsMateRouter() {
  const { state, activeSection } = useOpsMate();

  if (!state.currentUser) {
    return <AuthPage />;
  }

  const renderSection = () => {
    switch (activeSection) {
      case "overview":
        return <OverviewPage />;
      case "inventory":
        return <InventoryPage />;
      case "sales":
        return <SalesPage />;
      case "procurement":
        return <ProcurementPage />;
      case "suppliers":
        return <SuppliersPage />;
      case "finance":
        return <FinancePage />;
      case "analytics":
        return <AnalyticsPage />;
      case "ai-workspace":
        return <AIWorkspacePage />;
      case "activity-logs":
        return <ActivityLogsPage />;
      case "settings":
        return <SettingsPage />;
    }
  };

  return <AppShell>{renderSection()}</AppShell>;
}

export function App() {
  return (
    <OpsMateProvider>
      <OpsMateRouter />
      <Toaster position="top-right" richColors closeButton />
    </OpsMateProvider>
  );
}

export default App;
