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
import { cn, formatDateTime } from "@/lib/utils";

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "utama" | "data" | "sistem";
}

const NAV_ITEMS: NavItem[] = [
  { id: "ai-workspace", label: "Asisten AI", icon: Bot, group: "utama" },
  { id: "overview", label: "Ringkasan", icon: LayoutDashboard, group: "utama" },
  { id: "inventory", label: "Stok & Produk", icon: Package, group: "data" },
  { id: "sales", label: "Penjualan", icon: ShoppingCart, group: "data" },
  { id: "procurement", label: "Pengadaan (PO)", icon: ClipboardList, group: "data" },
  { id: "suppliers", label: "Supplier", icon: Truck, group: "data" },
  { id: "finance", label: "Keuangan", icon: Wallet, group: "data" },
  { id: "analytics", label: "Analitik", icon: BarChart3, group: "data" },
  { id: "activity-logs", label: "Riwayat Log", icon: Activity, group: "sistem" },
  { id: "settings", label: "Pengaturan", icon: Settings, group: "sistem" },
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
            <div className="flex size-8 items-center justify-center rounded-[10px] bg-[var(--primary)] text-white">
              <Bot className="size-4" />
            </div>
            <span className="font-display text-[17px] font-extrabold tracking-[-0.02em] text-[var(--on-surface)]">
              OpsMate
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

  return (
    <div className="min-h-screen bg-[var(--surface)] text-[var(--on-surface)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[236px] lg:shrink-0 lg:flex-col border-r border-[var(--outline-variant)] bg-[var(--surface-card)] sticky top-0 h-screen">
        {renderSidebar()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B1C30]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-[250px] flex-col bg-[var(--surface-card)] border-r border-[var(--outline-variant)] shadow-xl">
            {renderSidebar()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean, Calm Top Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[var(--outline-variant)] bg-[var(--surface-card)]/95 px-4 lg:px-6 backdrop-blur-xs">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden size-8"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu"
            >
              <Menu className="size-4" />
            </Button>
            <h1 className="font-display text-[16px] font-bold text-[var(--on-surface)] truncate">
              {currentNav?.label ?? "Asisten AI"}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {activeSection !== "ai-workspace" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setActiveSection("ai-workspace")}
              >
                <Bot />
                Tanya Asisten AI
              </Button>
            )}

            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifikasi"
              >
                <Bell className="size-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-[5px] bg-[var(--error)] px-1 font-mono-data text-[9px] font-bold text-white">
                    {unreadNotifs}
                  </span>
                )}
              </Button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-[14px] border border-[var(--outline-variant)] bg-[var(--surface-card)] shadow-lg motion-surface">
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

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1360px] w-full mx-auto motion-surface">
          {children}
        </main>
      </div>
    </div>
  );
}
