import React, { useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  Building2,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import type { NavSection, UserRole } from "@/types/opsmate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { KeloolaMark } from "@/components/ui/KeloolaLogo";
import { cn, formatDateTime } from "@/lib/utils";

interface NavItem {
  id: NavSection;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "Utama" | "Operasional" | "Tata Kelola";
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "ai-workspace",
    label: "AI Agent",
    subtitle: "Otomasi misi operasional & persetujuan Human-in-the-Loop",
    icon: Bot,
    group: "Utama",
  },
  {
    id: "overview",
    label: "Ringkasan",
    subtitle: "Kesehatan bisnis, tren pendapatan & insight deterministik",
    icon: LayoutDashboard,
    group: "Utama",
  },
  {
    id: "operations",
    label: "Stok & Penjualan",
    subtitle: "Katalog produk, kartu stok, transaksi & impor CSV/Excel",
    icon: Package,
    group: "Operasional",
  },
  {
    id: "supply-chain",
    label: "Pengadaan & Supplier",
    subtitle: "Purchase order, penerimaan barang, penawaran & komunikasi supplier",
    icon: ClipboardList,
    group: "Operasional",
  },
  {
    id: "finance-analytics",
    label: "Keuangan & Analitik",
    subtitle: "Laporan laba rugi, arus kas & peramalan permintaan deterministik",
    icon: BarChart3,
    group: "Operasional",
  },
  {
    id: "audit-logs",
    label: "Jejak Audit AI",
    subtitle: "Log eksekusi tool backend, integritas hash & riwayat persetujuan",
    icon: Activity,
    group: "Tata Kelola",
  },
  {
    id: "settings",
    label: "Pengaturan",
    subtitle: "Profil bisnis, guardrails AI, anggota tim RBAC & multi-tenant",
    icon: Settings,
    group: "Tata Kelola",
  },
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
    isLiveSupabase,
    markAllNotificationsRead,
  } = useOpsMate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [activeSection]);

  const pendingApprovals = dataset.approvals.filter(
    (a) => a.status === "pending"
  ).length;
  const lowStockCount = dataset.products.filter(
    (p) => p.stockQty <= p.minStockThreshold
  ).length;
  const unreadNotifs = dataset.notifications.filter((n) => !n.isRead).length;

  const businessList = Object.values(state.businesses).map((b) => b.business);
  const isSplitWorkspace = activeSection === "ai-workspace";

  const renderNavContent = () => (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--outline-variant)] px-4 h-16 shrink-0">
        <div className="flex items-center gap-2.5">
          <KeloolaMark size="md" className="size-8" />
          <div className="flex flex-col">
            <span className="font-display text-[17px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--on-surface)]">
              Keloola
            </span>
            <span className="text-[11px] font-medium text-[var(--on-surface-variant)]">
              AI Operations Agent
            </span>
          </div>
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

      {/* Business Workspace Switcher */}
      <div className="border-b border-[var(--outline-variant)] p-3 shrink-0">
        <label className="mb-1 flex items-center gap-1.5 px-1 text-[10.5px] font-semibold uppercase tracking-[0.04em] text-[var(--outline)]">
          <Building2 className="size-3" />
          Workspace (Multi-Tenant)
        </label>
        <select
          value={state.activeBusinessId}
          onChange={(e) => switchBusiness(e.target.value)}
          className="h-9 w-full rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)] px-2.5 text-[12.5px] font-semibold text-[var(--on-surface)] focus:border-[var(--primary)] focus:outline-none cursor-pointer"
        >
          {businessList.map((biz) => (
            <option key={biz.id} value={biz.id}>
              {biz.name}
            </option>
          ))}
        </select>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-3">
        {(["Utama", "Operasional", "Tata Kelola"] as const).map((group) => (
          <div key={group} className="mb-4 last:mb-0">
            <p className="mb-1 px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[var(--outline)]">
              {group}
            </p>
            <div className="flex flex-col gap-0.5">
              {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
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
                      "flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-[13px] font-semibold motion-state cursor-pointer",
                      isActive
                        ? "bg-[var(--primary-container)] text-[var(--primary)]"
                        : "text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] hover:text-[var(--on-surface)]"
                    )}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="size-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === "ai-workspace" && pendingApprovals > 0 && (
                      <Badge variant="warning" className="font-mono-data">
                        {pendingApprovals}
                      </Badge>
                    )}
                    {item.id === "operations" && lowStockCount > 0 && (
                      <Badge variant="destructive" className="font-mono-data">
                        {lowStockCount}
                      </Badge>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer User & Role Switcher */}
      <div className="border-t border-[var(--outline-variant)] p-3 flex flex-col gap-2.5 shrink-0">
        <div className="rounded-[8px] border border-[var(--outline-variant)] bg-[var(--surface)] p-2.5">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-semibold text-[var(--on-surface-variant)] flex items-center gap-1">
              <Users className="size-3" />
              Peran Akses (RBAC)
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1">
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
                  "rounded-[6px] px-2 py-1 text-[12px] font-semibold motion-state cursor-pointer",
                  state.activeRole === r.id
                    ? "bg-[var(--primary)] text-white"
                    : "bg-white text-[var(--on-surface-variant)] hover:text-[var(--on-surface)] border border-[var(--outline-variant)]"
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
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
          <Button
            variant="ghost"
            size="icon"
            onClick={logout}
            title="Keluar sesi"
            aria-label="Keluar sesi"
          >
            <LogOut className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  const currentNav = NAV_ITEMS.find((i) => i.id === activeSection);

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[var(--surface)] text-[var(--on-surface)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[244px] lg:shrink-0 lg:flex-col border-r border-[var(--outline-variant)] bg-[var(--surface-card)] sticky top-0 h-screen">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B1C30]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-[264px] flex-col bg-[var(--surface-card)] border-r border-[var(--outline-variant)]">
            {renderNavContent()}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Single Authoritative Top Header Bar (No duplicate headings in pages) */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[var(--outline-variant)] bg-[var(--surface-card)] px-4 lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden shrink-0"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
            >
              <Menu className="size-4" />
            </Button>
            <div className="min-w-0">
              <h1 className="font-display text-[17px] font-bold leading-tight text-[var(--on-surface)] truncate">
                {currentNav?.label ?? "AI Agent"}
              </h1>
              <p className="text-[12px] text-[var(--on-surface-variant)] truncate">
                {currentNav?.subtitle ?? dataset.business.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge
              variant={isLiveSupabase ? "success" : "neutral"}
              className="hidden md:inline-flex"
            >
              <ShieldCheck className="size-3" />
              {isLiveSupabase ? "Supabase Live RLS" : "Sandbox Interaktif"}
            </Badge>

            {pendingApprovals > 0 && !isSplitWorkspace && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveSection("ai-workspace")}
                className="border-[#F59E0B]/40 bg-[var(--warning-container)]/60 text-[var(--on-warning-container)] hover:bg-[var(--warning-container)]"
              >
                <span className="font-mono-data font-bold">
                  {pendingApprovals}
                </span>
                <span className="hidden sm:inline">Menunggu Persetujuan</span>
              </Button>
            )}

            <div className="relative">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Notifikasi"
              >
                <Bell className="size-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-[5px] bg-[var(--error)] px-1 font-mono-data text-[10px] font-bold text-white">
                    {unreadNotifs}
                  </span>
                )}
              </Button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-[12px] border border-[var(--outline-variant)] bg-[var(--surface-card)] z-50 motion-surface">
                  <div className="flex items-center justify-between border-b border-[var(--outline-variant)] px-4 py-3">
                    <span className="font-display text-[14px] font-bold">
                      Notifikasi Operasional
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[12px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      Tandai dibaca
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[var(--outline-variant)]">
                    {dataset.notifications.length === 0 ? (
                      <p className="p-4 text-[13px] text-[var(--on-surface-variant)]">
                        Belum ada notifikasi baru.
                      </p>
                    ) : (
                      dataset.notifications.slice(0, 8).map((n) => (
                        <div
                          key={n.id}
                          className={cn(
                            "p-3.5 text-[13px]",
                            !n.isRead && "bg-[var(--primary-container)]/30"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span className="font-semibold text-[var(--on-surface)]">
                              {n.title}
                            </span>
                            <Badge
                              variant={
                                n.severity === "critical"
                                  ? "destructive"
                                  : n.severity === "warning"
                                    ? "warning"
                                    : n.severity === "success"
                                      ? "success"
                                      : "default"
                              }
                            >
                              {n.severity}
                            </Badge>
                          </div>
                          <p className="text-[12px] text-[var(--on-surface-variant)]">
                            {n.message}
                          </p>
                          <p className="mt-1 font-mono-data text-[11px] text-[var(--outline)]">
                            {formatDateTime(n.createdAt)}
                          </p>
                        </div>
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
                className="hidden sm:inline-flex"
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
              ? "flex-1 min-h-0 lg:h-[calc(100vh-64px)] lg:overflow-hidden"
              : "flex-1 p-4 lg:p-6 max-w-[1380px] w-full mx-auto motion-surface"
          }
        >
          {children}
        </main>
      </div>
    </div>
  );
}
