import React, { useState } from "react";
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  Building2,
  ClipboardList,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
  Send,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import type { NavSection, UserRole } from "@/types/opsmate";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatDateTime } from "@/lib/utils";

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "Pusat Kendali Agent" | "Operasional Bisnis" | "Audit & Konfigurasi";
}

const NAV_ITEMS: NavItem[] = [
  { id: "ai-workspace", label: "AI Command Center", icon: Bot, group: "Pusat Kendali Agent" },
  { id: "overview", label: "Overview", icon: LayoutDashboard, group: "Operasional Bisnis" },
  { id: "inventory", label: "Inventory", icon: Package, group: "Operasional Bisnis" },
  { id: "sales", label: "Sales", icon: ShoppingCart, group: "Operasional Bisnis" },
  { id: "procurement", label: "Procurement", icon: ClipboardList, group: "Operasional Bisnis" },
  { id: "suppliers", label: "Suppliers", icon: Truck, group: "Operasional Bisnis" },
  { id: "finance", label: "Finance", icon: Wallet, group: "Operasional Bisnis" },
  { id: "analytics", label: "Analytics", icon: BarChart3, group: "Operasional Bisnis" },
  { id: "activity-logs", label: "Activity Logs", icon: Activity, group: "Audit & Konfigurasi" },
  { id: "settings", label: "Settings", icon: Settings, group: "Audit & Konfigurasi" },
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
    isAgentRunning,
    delegateToAgent,
    markAllNotificationsRead,
  } = useOpsMate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickPrompt, setQuickPrompt] = useState("");

  const pendingApprovals = dataset.approvals.filter(
    (a) => a.status === "pending"
  ).length;
  const lowStockCount = dataset.products.filter(
    (p) => p.stockQty <= p.minStockThreshold
  ).length;
  const unreadNotifs = dataset.notifications.filter((n) => !n.isRead).length;

  const businessList = Object.values(state.businesses).map((b) => b.business);

  const handleGlobalCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim() || isAgentRunning) return;
    const text = quickPrompt;
    setQuickPrompt("");
    await delegateToAgent(text);
  };

  const renderNavContent = () => (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--outline-variant)] px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-[10px] bg-[var(--primary)] text-white shadow-xs">
            <Bot className="size-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-[17px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--on-surface)]">
              OpsMate
            </span>
            <span className="text-[11px] font-medium text-[var(--on-surface-variant)]">
              Agentic Operations OS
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
      <div className="border-b border-[var(--outline-variant)] p-3">
        <label className="mb-1 flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--on-surface-variant)]">
          <Building2 className="size-3" />
          Workspace Bisnis
        </label>
        <select
          value={state.activeBusinessId}
          onChange={(e) => switchBusiness(e.target.value)}
          className="h-9 w-full rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-container)]/60 px-2.5 text-[13px] font-semibold text-[var(--on-surface)] focus:border-[var(--primary)] focus:outline-none"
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
        {(
          [
            "Pusat Kendali Agent",
            "Operasional Bisnis",
            "Audit & Konfigurasi",
          ] as const
        ).map((group) => (
          <div key={group} className="mb-4 last:mb-0">
            <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--outline)]">
              {group}
            </p>
            <div className="flex flex-col gap-0.5">
              {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                const isCommandCenter = item.id === "ai-workspace";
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
                        ? isCommandCenter
                          ? "bg-[var(--primary)] text-white shadow-xs"
                          : "bg-[var(--primary-container)] text-[var(--primary)]"
                        : isCommandCenter
                          ? "border border-[var(--primary)]/25 bg-[var(--primary-container)]/40 text-[var(--on-primary-container)] hover:bg-[var(--primary-container)]"
                          : "text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] hover:text-[var(--on-surface)]"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="size-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {isCommandCenter && pendingApprovals > 0 && (
                      <Badge
                        variant={isActive ? "neutral" : "warning"}
                        className="font-mono-data"
                      >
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
        ))}
      </nav>

      {/* Footer User & Role Switcher */}
      <div className="border-t border-[var(--outline-variant)] p-3 flex flex-col gap-2.5">
        <div className="rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface-container)]/50 p-2.5">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-semibold text-[var(--on-surface-variant)] flex items-center gap-1">
              <Users className="size-3" />
              Simulasi Peran (RBAC)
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
                  "rounded-[8px] px-2 py-1 text-[12px] font-semibold motion-state cursor-pointer",
                  state.activeRole === r.id
                    ? "bg-[var(--primary)] text-white"
                    : "bg-[var(--surface-card)] text-[var(--on-surface-variant)] hover:text-[var(--on-surface)] border border-[var(--outline-variant)]"
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-[var(--on-surface)]">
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
    <div className="min-h-screen bg-[var(--surface)] text-[var(--on-surface)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[256px] lg:shrink-0 lg:flex-col border-r border-[var(--outline-variant)] bg-[var(--surface-card)] sticky top-0 h-screen">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B1C30]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-[270px] flex-col bg-[var(--surface-card)] border-r border-[var(--outline-variant)] shadow-xl">
            {renderNavContent()}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar with Persistent Global Agent Command Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--outline-variant)] bg-[var(--surface-card)]/95 px-4 lg:px-6 backdrop-blur-xs">
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <Button
              variant="outline"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
            >
              <Menu className="size-4" />
            </Button>
            <div className="min-w-0">
              <h1 className="font-display text-[17px] font-bold leading-tight text-[var(--on-surface)] truncate">
                {currentNav?.label ?? "AI Command Center"}
              </h1>
              <p className="text-[11px] text-[var(--on-surface-variant)] truncate">
                {dataset.business.name}
              </p>
            </div>
          </div>

          {/* Always-On Global Agent Command Bar when browsing operational modules */}
          {activeSection !== "ai-workspace" && (
            <form
              onSubmit={handleGlobalCommand}
              className="hidden md:flex flex-1 max-w-lg items-center gap-1.5 rounded-[10px] border border-[var(--outline-variant)] bg-[var(--surface)] px-2.5 py-1 focus-within:border-[var(--primary)] focus-within:ring-2 focus-within:ring-[var(--primary)]/15"
            >
              <Bot className="size-4 text-[var(--primary)] shrink-0" />
              <input
                type="text"
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder="Perintahkan OpsMate Agent (mis. Restock stok 10 hari)..."
                disabled={isAgentRunning}
                className="flex-1 bg-transparent text-[13px] text-[var(--on-surface)] placeholder:text-[var(--outline)] focus:outline-none"
              />
              <Button
                type="submit"
                size="sm"
                className="h-7 px-2.5 text-[11px]"
                disabled={isAgentRunning || !quickPrompt.trim()}
              >
                {isAgentRunning ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  <Send className="size-3" />
                )}
                Jalankan
              </Button>
            </form>
          )}

          <div className="flex items-center gap-2 shrink-0">
            <Badge
              variant={isLiveSupabase ? "success" : "neutral"}
              className="hidden xl:inline-flex"
            >
              <ShieldCheck className="size-3" />
              {isLiveSupabase ? "Supabase Live RLS" : "Sandbox Lokal"}
            </Badge>

            {pendingApprovals > 0 && activeSection !== "ai-workspace" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveSection("ai-workspace")}
                className="border-[#F59E0B]/40 bg-[var(--warning-container)]/60 text-[var(--on-warning-container)] hover:bg-[var(--warning-container)]"
              >
                <span className="font-mono-data font-bold">
                  {pendingApprovals}
                </span>
                <span className="hidden sm:inline">Approval</span>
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
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-[6px] bg-[var(--error)] px-1 font-mono-data text-[10px] font-bold text-white">
                    {unreadNotifs}
                  </span>
                )}
              </Button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-[14px] border border-[var(--outline-variant)] bg-[var(--surface-card)] shadow-lg motion-surface">
                  <div className="flex items-center justify-between border-b border-[var(--outline-variant)] px-4 py-3">
                    <span className="font-display text-[14px] font-bold">
                      Notifikasi & Radar Autopilot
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
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto motion-surface">
          {children}
        </main>
      </div>
    </div>
  );
}
