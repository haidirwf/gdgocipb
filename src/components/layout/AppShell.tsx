import React, { useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import type { NavSection } from "@/types/opsmate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { KeloolaMark } from "@/components/ui/KeloolaLogo";
import { cn, formatDateTime } from "@/lib/utils";

interface NavItem {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "utama" | "data" | "sistem";
}

const NAV_ITEMS: NavItem[] = [
  { id: "ai-workspace", label: "Asisten AI", shortLabel: "Asisten", icon: Bot, group: "utama" },
  { id: "overview", label: "Ringkasan", shortLabel: "Ringkasan", icon: LayoutDashboard, group: "utama" },
  { id: "inventory", label: "Stok & Produk", shortLabel: "Stok", icon: Package, group: "data" },
  { id: "sales", label: "Penjualan", shortLabel: "Jual", icon: ShoppingCart, group: "data" },
  { id: "procurement", label: "Pengadaan (PO)", shortLabel: "PO", icon: ClipboardList, group: "data" },
  { id: "suppliers", label: "Supplier", shortLabel: "Supplier", icon: Truck, group: "data" },
  { id: "finance", label: "Keuangan", shortLabel: "Kas", icon: Wallet, group: "data" },
  { id: "analytics", label: "Analitik", shortLabel: "Analitik", icon: BarChart3, group: "data" },
  { id: "activity-logs", label: "Riwayat Log", shortLabel: "Log", icon: Activity, group: "sistem" },
  { id: "settings", label: "Pengaturan", shortLabel: "Atur", icon: Settings, group: "sistem" },
];

const MOBILE_BOTTOM_TABS: NavSection[] = [
  "ai-workspace",
  "overview",
  "inventory",
  "sales",
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    state,
    dataset,
    activeSection,
    setActiveSection,
    switchBusiness,
    switchRole,
    logout,
    markAllNotificationsRead,
  } = useOpsMate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const pendingApprovals = dataset.approvals.filter(
    (a) => a.status === "pending"
  ).length;
  const lowStockCount = dataset.products.filter(
    (p) => p.stockQty <= p.minStockThreshold
  ).length;
  const unreadNotifs = dataset.notifications.filter((n) => !n.isRead).length;

  const businessList = Object.values(state.businesses).map((b) => b.business);

  const renderNavGroup = (items: NavItem[], title?: string) => (
    <div className="mb-4 last:mb-0">
      {title && (
        <p className="mb-1 px-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--outline)]">
          {title}
        </p>
      )}
      <div className="flex flex-col gap-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-[10px] px-2.5 py-2 text-[13px] font-semibold motion-state cursor-pointer",
                isActive
                  ? "bg-[var(--primary-container)] text-[var(--primary)]"
                  : "text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] hover:text-[var(--on-surface)]"
              )}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.id === "ai-workspace" && pendingApprovals > 0 && (
                <Badge variant="warning" className="font-mono-data">
                  {pendingApprovals}
                </Badge>
              )}
              {item.id === "inventory" && lowStockCount > 0 && (
                <Badge variant="destructive" className="font-mono-data">
                  {lowStockCount}
                </Badge>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderSidebar = () => (
    <div className="flex h-full flex-col">
      {/* Brand + Workspace */}
      <div className="border-b border-[var(--outline-variant)] p-3.5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <KeloolaMark size="md" />
            <span className="font-display text-[17px] font-extrabold tracking-[-0.02em] text-[var(--on-surface)]">
              Keloola
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-[8px] p-1.5 text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="size-4" />
          </button>
        </div>

        <select
          aria-label="Pilih Workspace Bisnis"
          value={state.activeBusinessId}
          onChange={(e) => switchBusiness(e.target.value)}
          className="h-8 w-full rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)] px-2.5 text-[12px] font-semibold text-[var(--on-surface)] focus:border-[var(--primary)] focus:outline-none"
        >
          {businessList.map((biz) => (
            <option key={biz.id} value={biz.id}>
              {biz.name}
            </option>
          ))}
        </select>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3">
        {renderNavGroup(NAV_ITEMS.filter((i) => i.group === "utama"))}
        {renderNavGroup(
          NAV_ITEMS.filter((i) => i.group === "data"),
          "Operasional"
        )}
        {renderNavGroup(
          NAV_ITEMS.filter((i) => i.group === "sistem"),
          "Sistem"
        )}
      </nav>

      {/* Compact User Footer */}
      <div className="border-t border-[var(--outline-variant)] p-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-[var(--on-surface)]">
            {state.currentUser?.fullName}
          </p>
          <button
            type="button"
            onClick={() =>
              switchRole(state.activeRole === "owner" ? "staff" : "owner")
            }
            title="Klik untuk ganti peran Owner / Staff"
            className="text-[11px] font-medium text-[var(--primary)] hover:underline cursor-pointer"
          >
            Peran: {state.activeRole === "owner" ? "Owner" : "Staff"} (ganti)
          </button>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={logout}
          title="Keluar"
          aria-label="Keluar"
        >
          <LogOut className="size-4" />
        </Button>
      </div>
    </div>
  );

  const currentNav = NAV_ITEMS.find((i) => i.id === activeSection);
  const isMoreSectionActive = !MOBILE_BOTTOM_TABS.includes(activeSection);

  const isChatView = activeSection === "ai-workspace";

  return (
    <div
      className={cn(
        "bg-[var(--surface)] text-[var(--on-surface)] flex",
        isChatView ? "h-screen overflow-hidden" : "min-h-screen"
      )}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[236px] lg:shrink-0 lg:flex-col border-r border-[var(--outline-variant)] bg-[var(--surface-card)] sticky top-0 h-screen">
        {renderSidebar()}
      </aside>

      {/* Mobile Full Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B1C30]/45 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-[276px] max-w-[85vw] flex-col bg-[var(--surface-card)] border-r border-[var(--outline-variant)]">
            {renderSidebar()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div
        className={cn(
          "flex-1 min-w-0 flex flex-col",
          isChatView && "h-screen overflow-hidden"
        )}
      >
        {/* Clean, Calm Top Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--outline-variant)] bg-[var(--surface-card)]/95 px-4 lg:px-6 backdrop-blur-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden shrink-0">
              <KeloolaMark size="sm" />
            </div>
            <div className="min-w-0">
              {/* Mobile header always shows page title + business name */}
              <h1 className="lg:hidden font-display text-[15px] sm:text-[16px] font-bold text-[var(--on-surface)] truncate leading-tight">
                {currentNav?.label ?? "Asisten AI"}
              </h1>
              <p className="lg:hidden text-[11px] text-[var(--on-surface-variant)] truncate">
                {dataset.business.name}
              </p>

              {/* Desktop header avoids duplicating the inner page heading */}
              {activeSection === "ai-workspace" || activeSection === "overview" ? (
                <h1 className="hidden lg:block font-display text-[16px] font-bold text-[var(--on-surface)] truncate leading-tight">
                  {currentNav?.label ?? "Asisten AI"}
                </h1>
              ) : (
                <p className="hidden lg:block text-[13px] font-medium text-[var(--on-surface-variant)] truncate">
                  {dataset.business.name}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeSection !== "ai-workspace" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setActiveSection("ai-workspace")}
                className="hidden sm:inline-flex"
              >
                <Bot />
                Tanya Asisten AI
              </Button>
            )}

            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifikasi"
              >
                <Bell className="size-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-[5px] bg-[var(--error)] px-1 font-mono-data text-[9px] font-bold text-white">
                    {unreadNotifs}
                  </span>
                )}
              </Button>

              {notifOpen && (
                <div className="fixed sm:absolute right-3 sm:right-0 top-14 sm:top-auto sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-80 rounded-[14px] border border-[var(--outline-variant)] bg-[var(--surface-card)] motion-surface z-40">
                  <div className="flex items-center justify-between border-b border-[var(--outline-variant)] px-4 py-2.5">
                    <span className="font-display text-[13px] font-bold">
                      Notifikasi
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[12px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      Tandai dibaca
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[var(--outline-variant)]">
                    {dataset.notifications.length === 0 ? (
                      <p className="p-4 text-[12px] text-[var(--on-surface-variant)]">
                        Tidak ada notifikasi baru.
                      </p>
                    ) : (
                      dataset.notifications.slice(0, 6).map((n) => (
                        <div
                          key={n.id}
                          className={cn(
                            "p-3 text-[12px]",
                            !n.isRead && "bg-[var(--primary-container)]/30"
                          )}
                        >
                          <p className="font-semibold text-[var(--on-surface)]">
                            {n.title}
                          </p>
                          <p className="text-[var(--on-surface-variant)] mt-0.5">
                            {n.message}
                          </p>
                          <p className="mt-1 font-mono-data text-[10px] text-[var(--outline)]">
                            {formatDateTime(n.createdAt)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content (edge-to-edge full-height on AI Assistant for ChatGPT/Gemini feel) */}
        <main
          className={cn(
            "flex-1 w-full mx-auto motion-surface",
            isChatView
              ? "p-0 pb-16 lg:pb-0 min-h-0 overflow-hidden"
              : "p-4 pb-24 lg:p-6 lg:pb-6 max-w-[1360px]"
          )}
        >
          {children}
        </main>
      </div>

      {/* Mobile Sticky Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi utama mobile"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-[var(--outline-variant)] bg-[var(--surface-card)]/95 backdrop-blur-sm lg:hidden"
      >
        <div className="grid grid-cols-5 h-16 px-1">
          {MOBILE_BOTTOM_TABS.map((tabId) => {
            const item = NAV_ITEMS.find((i) => i.id === tabId)!;
            const Icon = item.icon;
            const isActive = activeSection === tabId;
            const badgeCount =
              tabId === "ai-workspace"
                ? pendingApprovals
                : tabId === "inventory"
                  ? lowStockCount
                  : 0;
            return (
              <button
                key={tabId}
                type="button"
                onClick={() => setActiveSection(tabId)}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-1 rounded-[10px] text-[11px] font-semibold motion-state cursor-pointer",
                  isActive
                    ? "text-[var(--primary)]"
                    : "text-[var(--on-surface-variant)]"
                )}
              >
                <div
                  className={cn(
                    "relative flex items-center justify-center rounded-[8px] px-3 py-1",
                    isActive && "bg-[var(--primary-container)]"
                  )}
                >
                  <Icon className="size-4" />
                  {badgeCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-[5px] bg-[var(--error)] px-1 font-mono-data text-[9px] font-bold text-white">
                      {badgeCount}
                    </span>
                  )}
                </div>
                <span className="truncate">{item.shortLabel}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={cn(
              "flex flex-col items-center justify-center gap-1 rounded-[10px] text-[11px] font-semibold motion-state cursor-pointer",
              isMoreSectionActive
                ? "text-[var(--primary)]"
                : "text-[var(--on-surface-variant)]"
            )}
          >
            <div
              className={cn(
                "flex items-center justify-center rounded-[8px] px-3 py-1",
                isMoreSectionActive && "bg-[var(--primary-container)]"
              )}
            >
              <Menu className="size-4" />
            </div>
            <span>Lainnya</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
