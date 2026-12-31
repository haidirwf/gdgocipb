import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import { OpsMateProvider, useOpsMate } from "@/context/OpsMateContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AppShell } from "@/components/layout/AppShell";
import { LandingPage } from "@/pages/LandingPage";
import { AuthPage } from "@/pages/AuthPage";
import { AIWorkspacePage } from "@/pages/AIWorkspacePage";
import { OverviewPage } from "@/pages/OverviewPage";
import { OperationsPage } from "@/pages/OperationsPage";
import { SupplyChainPage } from "@/pages/SupplyChainPage";
import { FinanceAnalyticsPage } from "@/pages/FinanceAnalyticsPage";
import { ActivityLogsPage } from "@/pages/ActivityLogsPage";
import { SettingsPage } from "@/pages/SettingsPage";

type ViewMode = "landing" | "auth" | "app";

function getInitialViewMode(): ViewMode {
  if (typeof window === "undefined") return "landing";
  const path = window.location.pathname;
  if (path === "/app" || path.startsWith("/app/")) return "app";
  if (path === "/login" || path.startsWith("/login/")) return "auth";
  return "landing";
}

function KeloolaRouter() {
  const { state, activeSection, isLiveSupabase, loginDemo } = useOpsMate();
  const [viewMode, setViewMode] = useState<ViewMode>(getInitialViewMode);

  const navigate = (next: ViewMode, replace = false) => {
    setViewMode(next);
    if (typeof window !== "undefined") {
      const targetPath = next === "app" ? "/app" : next === "auth" ? "/login" : "/";
      if (window.location.pathname !== targetPath) {
        if (replace) {
          window.history.replaceState({}, "", targetPath);
        } else {
          window.history.pushState({}, "", targetPath);
        }
      }
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  useEffect(() => {
    const onPopState = () => {
      setViewMode(getInitialViewMode());
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Only redirect away from /login when an active live Supabase session is already authenticated.
  // Never force-redirect from "/" so users can always inspect the Landing Page.
  useEffect(() => {
    if (isLiveSupabase && state.currentUser && viewMode === "auth") {
      navigate("app", true);
    }
  }, [isLiveSupabase, state.currentUser, viewMode]);

  // If user logs out while in app, transition to auth page
  useEffect(() => {
    if (viewMode === "app" && !state.currentUser) {
      navigate("auth", true);
    }
  }, [viewMode, state.currentUser]);

  const handleEnterDemo = () => {
    if (!state.currentUser) {
      loginDemo("raka@kopinusantara.id", "Raka Pratama");
    }
    navigate("app");
  };

  if (viewMode === "landing") {
    return (
      <LandingPage
        onEnterDemo={handleEnterDemo}
        onOpenAuth={() => navigate("auth")}
      />
    );
  }

  if (viewMode === "auth" || !state.currentUser) {
    return (
      <AuthPage
        onBackToLanding={() => navigate("landing")}
        onAuthenticated={() => navigate("app")}
      />
    );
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

  return (
    <AppShell onGoHome={() => navigate("landing")}>{renderSection()}</AppShell>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <OpsMateProvider>
          <KeloolaRouter />
          <Toaster position="top-right" richColors closeButton />
        </OpsMateProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default App;
