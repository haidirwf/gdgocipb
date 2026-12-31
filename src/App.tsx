import { Toaster } from "sonner";
import { OpsMateProvider, useOpsMate } from "@/context/OpsMateContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AppShell } from "@/components/layout/AppShell";
import { AuthPage } from "@/pages/AuthPage";
import { AIWorkspacePage } from "@/pages/AIWorkspacePage";
import { OverviewPage } from "@/pages/OverviewPage";
import { OperationsPage } from "@/pages/OperationsPage";
import { SupplyChainPage } from "@/pages/SupplyChainPage";
import { FinanceAnalyticsPage } from "@/pages/FinanceAnalyticsPage";
import { ActivityLogsPage } from "@/pages/ActivityLogsPage";
import { SettingsPage } from "@/pages/SettingsPage";

function KeloolaRouter() {
  const { state, activeSection } = useOpsMate();

  if (!state.currentUser) {
    return <AuthPage />;
  }

  const renderSection = () => {
    switch (activeSection) {
      case "ai-workspace":
        return <AIWorkspacePage />;
      case "overview":
        return <OverviewPage />;
      case "operations":
        return <OperationsPage />;
      case "supply-chain":
        return <SupplyChainPage />;
      case "finance-analytics":
        return <FinanceAnalyticsPage />;
      case "audit-logs":
        return <ActivityLogsPage />;
      case "settings":
        return <SettingsPage />;
    }
  };

  return <AppShell>{renderSection()}</AppShell>;
}

export function App() {
  return (
    <ErrorBoundary>
      <OpsMateProvider>
        <KeloolaRouter />
        <Toaster position="top-right" richColors closeButton />
      </OpsMateProvider>
    </ErrorBoundary>
  );
}

export default App;
