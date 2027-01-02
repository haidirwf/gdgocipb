import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  X,
} from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import type { NavSection, UserRole } from "@/types/opsmate";
import { Button } from "@/components/ui/button";
import { KeloolaMark } from "@/components/ui/KeloolaLogo";
import {
  OnboardingTour,
  hasSeenOnboardingTour,
} from "@/components/onboarding/OnboardingTour";
import { cn, formatDateTime } from "@/lib/utils";

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "Utama" | "Operasional" | "Tata Kelola";
}

const NAV_ITEMS: NavItem[] = [
  { id: "ai-workspace", label: "AI Agent", icon: Bot, group: "Utama" },
  { id: "overview", label: "Ringkasan", icon: LayoutDashboard, group: "Utama" },
  { id: "operations", label: "Stok & Penjualan", icon: Package, group: "Operasional" },
  { id: "supply-chain", label: "Pengadaan & Supplier", icon: ClipboardList, group: "Operasional" },
  { id: "finance-analytics", label: "Keuangan & Analitik", icon: BarChart3, group: "Operasional" },
  { id: "audit-logs", label: "Jejak Audit AI", icon: Activity, group: "Tata Kelola" },
  { id: "settings", label: "Pengaturan", icon: Settings, group: "Tata Kelola" },
];

export function AppShell({
  children,
  onGoHome,
}: {
  children: React.ReactNode;
  onGoHome?: () => void;
}) {
  const {
    state,
    dataset,
    activeSection,
    setActiveSection,
    navigateTo,
    openApproval,
    switchRole,
    logout,
    isLiveSupabase,
    markNotificationRead,
    markAllNotificationsRead,
  } = useOpsMate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [activeSection]);

  useEffect(() => {
    if (hasSeenOnboardingTour()) return;
    const timer = window.setTimeout(() => {
      setActiveSection("ai-workspace");
      setTourOpen(true);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [setActiveSection]);

  const handleReplayTour = () => {
    setNotifOpen(false);
    setMobileMenuOpen(false);
    setActiveSection("ai-workspace");
    window.setTimeout(() => setTourOpen(true), 80);
  };

  const pendingApprovals = dataset.approvals.filter(
    (a) => a.status === "pending"
  ).length;
  const lowStockCount = dataset.products.filter(
    (p) => p.stockQty <= p.minStockThreshold
  ).length;
  const unreadNotifs = dataset.notifications.filter((n) => !n.isRead).length;

  const isSplitWorkspace = activeSection === "ai-workspace";
  const currentNav = NAV_ITEMS.find((i) => i.id === activeSection);

  const renderNavContent = () => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center justify-between gap-2 px-4 h-14 shrink-0 border-b border-[var(--outline-variant)]">
        <button
          type="button"
          onClick={() => onGoHome?.()}
          title="Kembali ke beranda"
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
        >
          <KeloolaMark size="sm" className="size-7 shrink-0" />
          <div className="min-w-0">
            <p className="font-display text-[15px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--on-surface)] group-hover:text-[var(--primary)] motion-state">
              Keloola
            </p>
            <p className="truncate text-[11px] text-[var(--on-surface-variant)]">
              {dataset.business.name}
            </p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-[6px] p-1 text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] lg:hidden"
          aria-label="Tutup menu"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav data-tour="sidebar-nav" className="flex-1 overflow-y-auto px-2.5 py-3">
        {(["Utama", "Operasional", "Tata Kelola"] as const).map((group) => (
          <div key={group} className="mb-4 last:mb-0">
            <p className="mb-1 px-2 text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[var(--outline)]">
              {group}
            </p>
            <div className="flex flex-col gap-0.5">
              {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                const count =
                  item.id === "ai-workspace"
                    ? pendingApprovals
                    : item.id === "operations"
                      ? lowStockCount
                      : 0;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-[13px] font-medium motion-state cursor-pointer",
                      isActive
                        ? "bg-[var(--primary-container)] text-[var(--primary)] font-semibold"
                        : "text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] hover:text-[var(--on-surface)]"
                    )}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="size-4 shrink-0 opacity-85" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {count > 0 && (
                      <span
                        className={cn(
                          "font-mono-data text-[11px] font-semibold px-1.5 py-0.5 rounded-[5px]",
                          item.id === "ai-workspace"
                            ? "bg-[var(--warning-container)] text-[var(--on-warning-container)]"
                            : "bg-[var(--error-container)] text-[var(--on-error-container)]"
                        )}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer: Clean Role Toggle + User */}
      <div className="border-t border-[var(--outline-variant)] p-3 flex flex-col gap-2.5 shrink-0">
        <div
          data-tour="role-switcher"
          className="grid grid-cols-2 rounded-[8px] bg-[var(--surface-container)] p-0.5 text-[12px]"
        >
          {(
            [
              { id: "owner", label: "Owner" },
              { id: "staff", label: "Staff" },
            ] as Array<{ id: UserRole; label: string }>
          ).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => switchRole(r.id)}
              className={cn(
                "rounded-[6px] py-1 font-medium motion-state cursor-pointer",
                state.activeRole === r.id
                  ? "bg-white text-[var(--on-surface)] font-semibold border border-[var(--outline-variant)]"
                  : "text-[var(--on-surface-variant)] hover:text-[var(--on-surface)]"
              )}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="truncate text-[12.5px] font-semibold text-[var(--on-surface)]">
              {state.currentUser?.fullName}
            </p>
            <p className="truncate text-[11px] text-[var(--on-surface-variant)]">
              {state.currentUser?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            title="Keluar sesi"
            aria-label="Keluar sesi"
            className="rounded-[6px] p-1.5 text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] hover:text-[var(--on-surface)] motion-state cursor-pointer"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={cn(
        "w-full max-w-full overflow-x-clip bg-[var(--surface)] text-[var(--on-surface)] flex",
        isSplitWorkspace ? "h-[100dvh] overflow-hidden" : "min-h-screen"
      )}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[228px] lg:shrink-0 lg:flex-col border-r border-[var(--outline-variant)] bg-[var(--surface-card)] sticky top-0 h-screen">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-[#0B1C30]/40 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
              className="relative z-10 flex w-[256px] flex-col bg-[var(--surface-card)] border-r border-[var(--outline-variant)]"
            >
              {renderNavContent()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div
        className={cn(
          "flex-1 min-w-0 flex flex-col",
          isSplitWorkspace ? "h-[100dvh] overflow-hidden" : "min-h-screen"
        )}
      >
        {/* Minimal Single-Row Header */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 sm:gap-4 border-b border-[var(--outline-variant)] bg-[var(--surface-card)] px-3 sm:px-4 lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="outline"
              size="icon"
              data-tour="mobile-menu-btn"
              className="lg:hidden shrink-0 size-8"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
            >
              <Menu className="size-4" />
            </Button>
            <div className="flex items-baseline gap-2.5 min-w-0">
              <h1 className="font-display text-[16px] font-bold text-[var(--on-surface)] truncate">
                {currentNav?.label ?? "AI Agent"}
              </h1>
              <span className="hidden sm:inline text-[12px] text-[var(--outline)] truncate">
                {dataset.business.name}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-tour="header-guide"
              onClick={handleReplayTour}
              title="Putar panduan cepat"
              className="inline-flex items-center gap-1.5 h-8 rounded-[8px] border border-[var(--outline-variant)] bg-white px-2.5 text-[12px] font-medium text-[var(--on-surface-variant)] hover:text-[var(--on-surface)] hover:bg-[var(--surface-container)] motion-state cursor-pointer"
            >
              <BookOpen className="size-3.5" />
              <span className="hidden sm:inline">Panduan</span>
            </button>

            {isLiveSupabase ? (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-[7px] border border-[#0D9488]/25 bg-[#F0FDFA] px-2.5 py-1 text-[11.5px] font-semibold text-[#003732]">
                Akun Terhubung
              </span>
            ) : (
              <button
                type="button"
                onClick={() => logout(true)}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-[7px] border border-[#F59E0B]/40 bg-[#FFFBEB] px-2.5 py-1 text-[11.5px] font-semibold text-[#855300] hover:bg-[#FEF3C7] motion-state cursor-pointer"
              >
                Mode Demo · Masuk Akun
              </button>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifikasi"
                className="relative flex size-8 items-center justify-center rounded-[8px] border border-[var(--outline-variant)] bg-white text-[var(--on-surface-variant)] hover:text-[var(--on-surface)] hover:bg-[var(--surface-container)] motion-state cursor-pointer"
              >
                <Bell className="size-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-[5px] bg-[var(--error)] px-1 font-mono-data text-[10px] font-bold text-white">
                    {unreadNotifs}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed inset-x-3 top-16 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface-card)] z-50 motion-surface">
                  <div className="flex items-center justify-between border-b border-[var(--outline-variant)] px-4 py-2.5">
                    <span className="font-display text-[13px] font-bold">
                      Notifikasi
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[12px] font-medium text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      Tandai dibaca
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[var(--outline-variant)]">
                    {dataset.notifications.length === 0 ? (
                      <p className="p-4 text-[13px] text-[var(--on-surface-variant)]">
                        Belum ada notifikasi baru.
                      </p>
                    ) : (
                      dataset.notifications.slice(0, 6).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                            if (n.type === "low_stock") {
                              navigateTo("operations", "inventory");
                            } else if (n.type === "approval_required") {
                              openApproval(n.id);
                            } else if (n.type === "po_update") {
                              navigateTo("supply-chain", "orders");
                            } else {
                              navigateTo("ai-workspace");
                            }
                          }}
                          className={cn(
                            "w-full text-left px-4 py-3 text-[12.5px] hover:bg-[var(--surface-container)]/70 motion-state cursor-pointer",
                            !n.isRead && "bg-[var(--primary-container)]/25"
                          )}
                        >
                          <p className="font-semibold text-[var(--on-surface)]">
                            {n.title}
                          </p>
                          <p className="text-[12px] text-[var(--on-surface-variant)] mt-0.5">
                            {n.message}
                          </p>
                          <p className="mt-1 font-mono-data text-[11px] text-[var(--outline)]">
                            {formatDateTime(n.createdAt)}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {!isSplitWorkspace && (
              <Button
                size="sm"
                onClick={() => setActiveSection("ai-workspace")}
                className="h-8"
              >
                <Bot />
                AI Agent
              </Button>
            )}
          </div>
        </header>

        {/* Page Body */}
        <main
          className={
            isSplitWorkspace
              ? "flex-1 min-h-0 overflow-hidden"
              : "flex-1 p-3.5 sm:p-4 lg:p-6 max-w-[1360px] w-full mx-auto motion-surface"
          }
        >
          {children}
        </main>
      </div>

      <OnboardingTour open={tourOpen} onClose={() => setTourOpen(false)} />
    </div>
  );
}
