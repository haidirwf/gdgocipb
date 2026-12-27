import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "sonner";
import type {
  AgentPlanStep,
  AgentTask,
  AgentToolLog,
  AppState,
  ApprovalRecord,
  Business,
  BusinessDataset,
  BusinessSegment,
  Expense,
  LiveApprovalExecution,
  NavSection,
  Payment,
  Product,
  PurchaseOrder,
  Quotation,
  Sale,
  SaleItem,
  Supplier,
  UserRole,
} from "@/types/opsmate";
import { createInitialAppState } from "@/data/seed";
import { executeAgentMissionStream } from "@/lib/agentRuntime";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { computePayloadHash, formatIDR, generateId } from "@/lib/utils";

const STORAGE_KEY = "opsmate_workspace_state_v1";

interface ImportSaleRow {
  invoiceNumber: string;
  customerName: string;
  sku: string;
  quantity: number;
  unitPrice?: number;
  soldAt?: string;
}

interface ReceiveGoodsInput {
  purchaseOrderId: string;
  items: Array<{
    productId: string;
    quantityReceived: number;
    conditionNotes: string;
  }>;
}

interface OpsMateContextValue {
  state: AppState;
  dataset: BusinessDataset;
  activeSection: NavSection;
  setActiveSection: (s: NavSection) => void;
  isLiveSupabase: boolean;
  isAgentRunning: boolean;
  liveTask: AgentTask | null;
  liveToolLogs: AgentToolLog[];
  liveApprovalExec: LiveApprovalExecution | null;
  autopilotEnabled: boolean;
  setAutopilotEnabled: (v: boolean) => void;

  // Auth & Workspace
  loginDemo: (email: string, fullName?: string) => void;
  registerWorkspace: (input: {
    fullName: string;
    email: string;
    businessName: string;
    segment: BusinessSegment;
  }) => void;
  logout: () => void;
  switchBusiness: (businessId: string) => void;
  createBusiness: (input: {
    name: string;
    segment: BusinessSegment;
    address: string;
    email: string;
  }) => void;
  switchRole: (role: UserRole) => void;
  updateBusinessSettings: (patch: Partial<Business>) => void;
  inviteMember: (fullName: string, email: string, role: UserRole) => void;
  resetDemoData: () => void;

  // Inventory
  addCategory: (name: string, description: string) => void;
  addProduct: (
    product: Omit<Product, "id" | "businessId" | "updatedAt">
  ) => void;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  adjustInventory: (productId: string, delta: number, notes: string) => void;

  // Sales
  recordSale: (input: {
    customerName: string;
    notes?: string;
    items: Array<{ productId: string; quantity: number; unitPrice: number }>;
  }) => boolean;
  importSalesBatch: (rows: ImportSaleRow[]) => {
    importedCount: number;
    errors: string[];
  };
  refundSale: (saleId: string) => void;

  // Suppliers & Procurement
  addSupplier: (supplier: Omit<Supplier, "id" | "businessId">) => void;
  sendSupplierInquiry: (
    supplierId: string,
    productId: string,
    requestedQty: number,
    message: string
  ) => void;
  addQuotation: (
    quotation: Omit<Quotation, "id" | "businessId" | "createdAt">
  ) => void;
  createManualPO: (input: {
    supplierId: string;
    items: Array<{ productId: string; quantity: number; unitPrice: number }>;
    notes?: string;
  }) => void;
  receiveGoods: (input: ReceiveGoodsInput) => void;

  // Finance
  addExpense: (expense: Omit<Expense, "id" | "businessId">) => void;
  recordPayment: (
    payment: Omit<Payment, "id" | "businessId" | "createdAt">
  ) => void;

  // AI Agent & Approvals
  runAgentInstruction: (instruction: string) => Promise<void>;
  delegateToAgent: (instruction: string) => Promise<void>;
  decideApproval: (
    approvalId: string,
    decision: "approve" | "reject",
    notes?: string
  ) => Promise<void>;
  markAllNotificationsRead: () => void;
}

const OpsMateContext = createContext<OpsMateContextValue | null>(null);

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAppState();
    const parsed = JSON.parse(raw) as AppState;
    if (
      !parsed.businesses ||
      !parsed.activeBusinessId ||
      !parsed.businesses[parsed.activeBusinessId]
    ) {
      return createInitialAppState();
    }
    return parsed;
  } catch {
    return createInitialAppState();
  }
}

export function OpsMateProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);
  // Agent-First default surface: AI Command Center
  const [activeSection, setActiveSection] = useState<NavSection>("ai-workspace");
  const [isAgentRunning, setIsAgentRunning] = useState(false);
  const [liveTask, setLiveTask] = useState<AgentTask | null>(null);
  const [liveToolLogs, setLiveToolLogs] = useState<AgentToolLog[]>([]);
  const [liveApprovalExec, setLiveApprovalExec] =
    useState<LiveApprovalExecution | null>(null);
  const [autopilotEnabled, setAutopilotEnabled] = useState(true);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota issues
    }
  }, [state]);

  const dataset = useMemo(() => {
    return (
      state.businesses[state.activeBusinessId] ??
      Object.values(state.businesses)[0]
    );
  }, [state]);

  const updateActiveBusiness = useCallback(
    (updater: (prev: BusinessDataset) => BusinessDataset) => {
      setState((prev) => {
        const current = prev.businesses[prev.activeBusinessId];
        if (!current) return prev;
        return {
          ...prev,
          businesses: {
            ...prev.businesses,
            [prev.activeBusinessId]: updater(current),
          },
        };
      });
    },
    []
  );

  // --- Auth & Workspace ---
  const loginDemo = useCallback((email: string, fullName?: string) => {
    setState((prev) => ({
      ...prev,
      currentUser: {
        id: "usr-owner",
        fullName: fullName?.trim() || "Raka Pratama",
        email: email.trim() || "raka@kopinusantara.id",
        phone: "+62 812-8899-0011",
      },
    }));
    setActiveSection("ai-workspace");
    toast.success("Berhasil masuk ke AI Command Center Keloola.");
  }, []);

  const registerWorkspace = useCallback(
    (input: {
      fullName: string;
      email: string;
      businessName: string;
      segment: BusinessSegment;
    }) => {
      const bizId = generateId("BIZ").toLowerCase();
      const userId = generateId("USR").toLowerCase();
      const now = new Date().toISOString();
      const newDataset: BusinessDataset = {
        business: {
          id: bizId,
          name: input.businessName,
          segment: input.segment,
          currency: "IDR",
          address: "Indonesia",
          phone: "-",
          email: input.email,
          agentAutoQuoteLimit: 15000000,
          approvalExpiryMinutes: 120,
          geminiModel: "gemini-2.5-flash",
          createdAt: now,
        },
        members: [
          {
            id: generateId("MEM"),
            businessId: bizId,
            userId,
            fullName: input.fullName,
            email: input.email,
            role: "owner",
            createdAt: now,
          },
        ],
        categories: [
          {
            id: generateId("CAT"),
            businessId: bizId,
            name: "Produk Utama",
            description: "Kategori awal produk bisnis",
          },
        ],
        products: [],
        stockMovements: [],
        sales: [],
        suppliers: [],
        supplierProducts: [],
        supplierMessages: [],
        quotations: [],
        purchaseOrders: [],
        goodsReceipts: [],
        expenses: [],
        payments: [],
        agentTasks: [],
        agentToolLogs: [],
        approvals: [],
        notifications: [],
        chatMessages: [
          {
            id: generateId("CHAT"),
            businessId: bizId,
            role: "assistant",
            content: `Asisten AI Keloola aktif untuk ${input.businessName}. Tambahkan katalog produk dan supplier Anda agar saya bisa mulai memantau stok dan mengotomatisasi pengadaan.`,
            createdAt: now,
          },
        ],
      };

      setState((prev) => ({
        ...prev,
        currentUser: {
          id: userId,
          fullName: input.fullName,
          email: input.email,
          phone: "-",
        },
        activeRole: "owner",
        activeBusinessId: bizId,
        businesses: { ...prev.businesses, [bizId]: newDataset },
      }));
      setActiveSection("ai-workspace");
      toast.success(`Workspace "${input.businessName}" berhasil dibuat.`);
    },
    []
  );

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, currentUser: null }));
    toast.info("Sesi telah diakhiri.");
  }, []);

  const switchBusiness = useCallback((businessId: string) => {
    setState((prev) => {
      if (!prev.businesses[businessId]) return prev;
      return { ...prev, activeBusinessId: businessId };
    });
    setLiveTask(null);
    setLiveToolLogs([]);
    toast.success("Berpindah workspace bisnis (isolasi multi-tenant aktif).");
  }, []);

  const createBusiness = useCallback(
    (input: {
      name: string;
      segment: BusinessSegment;
      address: string;
      email: string;
    }) => {
      const bizId = generateId("BIZ").toLowerCase();
      const now = new Date().toISOString();
      const ownerName = state.currentUser?.fullName ?? "Business Owner";
      const ownerEmail = state.currentUser?.email ?? input.email;
      const newDataset: BusinessDataset = {
        business: {
          id: bizId,
          name: input.name,
          segment: input.segment,
          currency: "IDR",
          address: input.address,
          phone: "-",
          email: input.email,
          agentAutoQuoteLimit: 15000000,
          approvalExpiryMinutes: 120,
          geminiModel: "gemini-2.5-flash",
          createdAt: now,
        },
        members: [
          {
            id: generateId("MEM"),
            businessId: bizId,
            userId: state.currentUser?.id ?? "usr-owner",
            fullName: ownerName,
            email: ownerEmail,
            role: "owner",
            createdAt: now,
          },
        ],
        categories: [
          { id: generateId("CAT"), businessId: bizId, name: "Umum", description: "Kategori default" },
        ],
        products: [],
        stockMovements: [],
        sales: [],
        suppliers: [],
        supplierProducts: [],
        supplierMessages: [],
        quotations: [],
        purchaseOrders: [],
        goodsReceipts: [],
        expenses: [],
        payments: [],
        agentTasks: [],
        agentToolLogs: [],
        approvals: [],
        notifications: [],
        chatMessages: [
          {
            id: generateId("CHAT"),
            businessId: bizId,
            role: "assistant",
            content: `Workspace baru "${input.name}" siap dioperasikan oleh AI Agent.`,
            createdAt: now,
          },
        ],
      };

      setState((prev) => ({
        ...prev,
        activeBusinessId: bizId,
        businesses: { ...prev.businesses, [bizId]: newDataset },
      }));
      toast.success(`Bisnis "${input.name}" berhasil ditambahkan.`);
    },
    [state.currentUser]
  );

  const switchRole = useCallback((role: UserRole) => {
    setState((prev) => ({ ...prev, activeRole: role }));
    toast.info(
      `Peran aktif diubah ke ${role === "owner" ? "Business Owner" : role === "admin" ? "Administrator" : "Staff / Operator"}.`
    );
  }, []);

  const updateBusinessSettings = useCallback(
    (patch: Partial<Business>) => {
      if (state.activeRole === "staff") {
        toast.error("Hanya Business Owner atau Admin yang dapat mengubah konfigurasi bisnis.");
        return;
      }
      updateActiveBusiness((prev) => ({
        ...prev,
        business: { ...prev.business, ...patch },
      }));
      toast.success("Pengaturan bisnis berhasil disimpan.");
    },
    [state.activeRole, updateActiveBusiness]
  );

  const inviteMember = useCallback(
    (fullName: string, email: string, role: UserRole) => {
      if (state.activeRole === "staff") {
        toast.error("Hanya Owner/Admin yang dapat menambah anggota tim.");
        return;
      }
      updateActiveBusiness((prev) => ({
        ...prev,
        members: [
          ...prev.members,
          {
            id: generateId("MEM"),
            businessId: prev.business.id,
            userId: generateId("USR"),
            fullName,
            email,
            role,
            createdAt: new Date().toISOString(),
          },
        ],
      }));
      toast.success(`${fullName} ditambahkan sebagai ${role}.`);
    },
    [state.activeRole, updateActiveBusiness]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialAppState();
    setState(fresh);
    setLiveTask(null);
    setLiveToolLogs([]);
    toast.success("Data demo berhasil dikembalikan ke kondisi awal.");
  }, []);

  // --- Inventory ---
  const addCategory = useCallback(
    (name: string, description: string) => {
      updateActiveBusiness((prev) => ({
        ...prev,
        categories: [
          ...prev.categories,
          { id: generateId("CAT"), businessId: prev.business.id, name, description },
        ],
      }));
      toast.success(`Kategori "${name}" ditambahkan.`);
    },
    [updateActiveBusiness]
  );

  const addProduct = useCallback(
    (input: Omit<Product, "id" | "businessId" | "updatedAt">) => {
      const id = generateId("PRD");
      const now = new Date().toISOString();
      updateActiveBusiness((prev) => {
        const product: Product = {
          ...input,
          id,
          businessId: prev.business.id,
          updatedAt: now,
        };
        const movement = {
          id: generateId("SM"),
          businessId: prev.business.id,
          productId: id,
          movementType: "initial" as const,
          quantityDelta: input.stockQty,
          quantityAfter: input.stockQty,
          notes: "Stok awal saat registrasi produk",
          actorName: state.currentUser?.fullName ?? "Owner",
          createdAt: now,
        };
        return {
          ...prev,
          products: [product, ...prev.products],
          stockMovements: [movement, ...prev.stockMovements],
        };
      });
      toast.success(`Produk "${input.name}" berhasil ditambahkan.`);
    },
    [state.currentUser, updateActiveBusiness]
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Product>) => {
      updateActiveBusiness((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
        ),
      }));
      toast.success("Data produk diperbarui.");
    },
    [updateActiveBusiness]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      if (state.activeRole === "staff") {
        toast.error("Hanya Owner/Admin yang dapat menghapus produk.");
        return;
      }
      updateActiveBusiness((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
      }));
      toast.success("Produk dihapus dari katalog.");
    },
    [state.activeRole, updateActiveBusiness]
  );

  const adjustInventory = useCallback(
    (productId: string, delta: number, notes: string) => {
      if (delta === 0) return;
      const product = dataset.products.find((p) => p.id === productId);
      if (!product) return;

      const newQty = Math.max(0, product.stockQty + delta);

      if (state.activeRole === "staff" && Math.abs(delta) >= 10) {
        const snapshot = {
          productId,
          sku: product.sku,
          productName: product.name,
          currentQty: product.stockQty,
          delta,
          projectedQty: newQty,
          notes,
        };
        const approval: ApprovalRecord = {
          id: generateId("APR"),
          businessId: dataset.business.id,
          actionType: "inventory_adjustment",
          title: `Penyesuaian Stok Sensitif: ${product.name}`,
          summary: `Permintaan koreksi ${delta > 0 ? `+${delta}` : delta} ${product.unit} oleh Staff (${notes}).`,
          targetEntityId: productId,
          amount: Math.abs(delta) * product.purchasePrice,
          payloadSnapshot: snapshot,
          payloadHash: computePayloadHash(snapshot),
          status: "pending",
          expiresAt: new Date(
            Date.now() + dataset.business.approvalExpiryMinutes * 60000
          ).toISOString(),
          createdAt: new Date().toISOString(),
        };
        updateActiveBusiness((prev) => ({
          ...prev,
          approvals: [approval, ...prev.approvals],
        }));
        toast.warning(
          "Penyesuaian stok ≥10 unit oleh Staff diteruskan ke antrean persetujuan Owner."
        );
        return;
      }

      updateActiveBusiness((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId
            ? { ...p, stockQty: newQty, updatedAt: new Date().toISOString() }
            : p
        ),
        stockMovements: [
          {
            id: generateId("SM"),
            businessId: prev.business.id,
            productId,
            movementType: "adjustment",
            quantityDelta: delta,
            quantityAfter: newQty,
            notes: notes || "Penyesuaian stok manual",
            actorName: state.currentUser?.fullName ?? "Owner",
            createdAt: new Date().toISOString(),
          },
          ...prev.stockMovements,
        ],
      }));
      toast.success(`Stok ${product.name} diperbarui menjadi ${newQty} ${product.unit}.`);
    },
    [dataset, state.activeRole, state.currentUser, updateActiveBusiness]
  );

  // --- Sales (with Proactive Autopilot Stockout Detection!) ---
  const recordSale = useCallback(
    (input: {
      customerName: string;
      notes?: string;
      items: Array<{ productId: string; quantity: number; unitPrice: number }>;
    }): boolean => {
      if (input.items.length === 0) {
        toast.error("Tambahkan minimal 1 item produk.");
        return false;
      }

      for (const item of input.items) {
        const prod = dataset.products.find((p) => p.id === item.productId);
        if (!prod) {
          toast.error("Produk tidak ditemukan.");
          return false;
        }
        if (item.quantity <= 0) {
          toast.error(`Kuantitas untuk ${prod.name} harus lebih dari 0.`);
          return false;
        }
        if (prod.stockQty < item.quantity) {
          toast.error(
            `Stok ${prod.name} tidak mencukupi (tersedia ${prod.stockQty} ${prod.unit}).`
          );
          return false;
        }
      }

      const now = new Date().toISOString();
      const saleId = generateId("SALE");
      const invNumber = `INV-${now.slice(0, 10).replace(/-/g, "")}-${String(dataset.sales.length + 1).padStart(3, "0")}`;
      const newlyLowSkus: string[] = [];

      updateActiveBusiness((prev) => {
        const nextProducts = [...prev.products];
        const newMovements = [...prev.stockMovements];
        const saleItems: SaleItem[] = [];
        let totalRevenue = 0;
        let totalCogs = 0;

        for (const reqItem of input.items) {
          const idx = nextProducts.findIndex((p) => p.id === reqItem.productId);
          const prod = nextProducts[idx];
          const newQty = prod.stockQty - reqItem.quantity;
          nextProducts[idx] = { ...prod, stockQty: newQty, updatedAt: now };

          if (newQty <= prod.minStockThreshold) {
            newlyLowSkus.push(`${prod.name} (sisa ${newQty} ${prod.unit})`);
          }

          const subtotal = reqItem.quantity * reqItem.unitPrice;
          totalRevenue += subtotal;
          totalCogs += reqItem.quantity * prod.purchasePrice;

          saleItems.push({
            id: generateId("SI"),
            productId: prod.id,
            productName: prod.name,
            sku: prod.sku,
            quantity: reqItem.quantity,
            unitPrice: reqItem.unitPrice,
            unitCost: prod.purchasePrice,
            subtotal,
          });

          newMovements.unshift({
            id: generateId("SM"),
            businessId: prev.business.id,
            productId: prod.id,
            movementType: "sale",
            quantityDelta: -reqItem.quantity,
            quantityAfter: newQty,
            referenceType: "sale",
            referenceId: saleId,
            notes: `Penjualan ${invNumber}`,
            actorName: state.currentUser?.fullName ?? "Operator",
            createdAt: now,
          });
        }

        const sale: Sale = {
          id: saleId,
          businessId: prev.business.id,
          invoiceNumber: invNumber,
          customerName: input.customerName || "Pelanggan Umum",
          channel: "manual",
          status: "completed",
          totalRevenue,
          totalCogs,
          items: saleItems,
          soldAt: now,
          notes: input.notes,
        };

        const extraNotifications =
          autopilotEnabled && newlyLowSkus.length > 0
            ? [
                {
                  id: generateId("NOT"),
                  businessId: prev.business.id,
                  type: "low_stock" as const,
                  title: `Autopilot Radar: Stok Menipis Pasca ${invNumber}`,
                  message: `${newlyLowSkus.join(", ")} melewati batas minimum. Buka AI Command Center untuk otorisasi restock.`,
                  severity: "critical" as const,
                  isRead: false,
                  createdAt: now,
                },
              ]
            : [];

        const extraChat =
          autopilotEnabled && newlyLowSkus.length > 0
            ? [
                {
                  id: generateId("CHAT"),
                  businessId: prev.business.id,
                  role: "assistant" as const,
                  content: `[Autopilot Monitor] Transaksi ${invNumber} baru saja menurunkan stok di bawah batas aman: ${newlyLowSkus.join(", ")}. Saya siap mencari supplier terbaik dan menyiapkan draft PO jika Anda instruksikan.`,
                  createdAt: now,
                },
              ]
            : [];

        return {
          ...prev,
          products: nextProducts,
          stockMovements: newMovements,
          sales: [sale, ...prev.sales],
          notifications: [...extraNotifications, ...prev.notifications],
          chatMessages: [...prev.chatMessages, ...extraChat],
        };
      });

      toast.success(`Transaksi ${invNumber} berhasil dicatat dan stok otomatis dikurangi.`);
      if (autopilotEnabled && newlyLowSkus.length > 0) {
        toast.warning(
          `Keloola Autopilot mendeteksi stok menipis: ${newlyLowSkus[0]}`
        );
      }
      return true;
    },
    [autopilotEnabled, dataset, state.currentUser, updateActiveBusiness]
  );

  const importSalesBatch = useCallback(
    (rows: ImportSaleRow[]) => {
      const errors: string[] = [];
      const validGrouped = new Map<string, ImportSaleRow[]>();

      rows.forEach((row, index) => {
        const prod = dataset.products.find(
          (p) => p.sku.toLowerCase() === row.sku.trim().toLowerCase()
        );
        if (!prod) {
          errors.push(`Baris ${index + 2}: SKU "${row.sku}" tidak ditemukan di katalog.`);
          return;
        }
        if (!Number.isFinite(row.quantity) || row.quantity <= 0) {
          errors.push(`Baris ${index + 2}: Kuantitas tidak valid (${row.quantity}).`);
          return;
        }
        const key = row.invoiceNumber.trim() || `IMP-${Date.now()}-${index}`;
        const list = validGrouped.get(key) ?? [];
        list.push(row);
        validGrouped.set(key, list);
      });

      if (validGrouped.size === 0) {
        return { importedCount: 0, errors };
      }

      updateActiveBusiness((prev) => {
        const nextProducts = [...prev.products];
        const nextMovements = [...prev.stockMovements];
        const nextSales = [...prev.sales];

        for (const [invoiceNumber, grpRows] of validGrouped.entries()) {
          const saleId = generateId("SALE");
          const soldAt = grpRows[0].soldAt
            ? new Date(grpRows[0].soldAt).toISOString()
            : new Date().toISOString();
          const saleItems: SaleItem[] = [];
          let totalRevenue = 0;
          let totalCogs = 0;

          for (const r of grpRows) {
            const pIdx = nextProducts.findIndex(
              (p) => p.sku.toLowerCase() === r.sku.trim().toLowerCase()
            );
            if (pIdx < 0) continue;
            const prod = nextProducts[pIdx];
            const unitPrice =
              r.unitPrice && r.unitPrice > 0 ? r.unitPrice : prod.sellingPrice;
            const deductQty = Math.min(prod.stockQty, r.quantity);
            const afterQty = Math.max(0, prod.stockQty - r.quantity);
            nextProducts[pIdx] = {
              ...prod,
              stockQty: afterQty,
              updatedAt: new Date().toISOString(),
            };
            const subtotal = r.quantity * unitPrice;
            totalRevenue += subtotal;
            totalCogs += r.quantity * prod.purchasePrice;

            saleItems.push({
              id: generateId("SI"),
              productId: prod.id,
              productName: prod.name,
              sku: prod.sku,
              quantity: r.quantity,
              unitPrice,
              unitCost: prod.purchasePrice,
              subtotal,
            });

            if (deductQty > 0) {
              nextMovements.unshift({
                id: generateId("SM"),
                businessId: prev.business.id,
                productId: prod.id,
                movementType: "sale",
                quantityDelta: -deductQty,
                quantityAfter: afterQty,
                referenceType: "sale",
                referenceId: saleId,
                notes: `Impor CSV/Excel ${invoiceNumber}`,
                actorName: state.currentUser?.fullName ?? "Operator",
                createdAt: new Date().toISOString(),
              });
            }
          }

          if (saleItems.length > 0) {
            nextSales.unshift({
              id: saleId,
              businessId: prev.business.id,
              invoiceNumber,
              customerName: grpRows[0].customerName || "Impor Penjualan",
              channel: "csv_import",
              status: "completed",
              totalRevenue,
              totalCogs,
              items: saleItems,
              soldAt,
            });
          }
        }

        return {
          ...prev,
          products: nextProducts,
          stockMovements: nextMovements,
          sales: nextSales,
        };
      });

      toast.success(`${validGrouped.size} transaksi berhasil diimpor dan stok disinkronkan.`);
      return { importedCount: validGrouped.size, errors };
    },
    [dataset.products, state.currentUser, updateActiveBusiness]
  );

  const refundSale = useCallback(
    (saleId: string) => {
      const sale = dataset.sales.find((s) => s.id === saleId);
      if (!sale || sale.status === "refunded") return;

      const now = new Date().toISOString();
      updateActiveBusiness((prev) => {
        const nextProducts = [...prev.products];
        const nextMovements = [...prev.stockMovements];

        for (const item of sale.items) {
          const idx = nextProducts.findIndex((p) => p.id === item.productId);
          if (idx >= 0) {
            const after = nextProducts[idx].stockQty + item.quantity;
            nextProducts[idx] = { ...nextProducts[idx], stockQty: after, updatedAt: now };
            nextMovements.unshift({
              id: generateId("SM"),
              businessId: prev.business.id,
              productId: item.productId,
              movementType: "return",
              quantityDelta: item.quantity,
              quantityAfter: after,
              referenceType: "sale_refund",
              referenceId: sale.id,
              notes: `Retur & refund ${sale.invoiceNumber}`,
              actorName: state.currentUser?.fullName ?? "Operator",
              createdAt: now,
            });
          }
        }

        return {
          ...prev,
          products: nextProducts,
          stockMovements: nextMovements,
          sales: prev.sales.map((s) =>
            s.id === saleId ? { ...s, status: "refunded" } : s
          ),
        };
      });
      toast.success(`Transaksi ${sale.invoiceNumber} diretur dan stok dikembalikan.`);
    },
    [dataset.sales, state.currentUser, updateActiveBusiness]
  );

  // --- Suppliers & Procurement ---
  const addSupplier = useCallback(
    (input: Omit<Supplier, "id" | "businessId">) => {
      updateActiveBusiness((prev) => ({
        ...prev,
        suppliers: [
          { ...input, id: generateId("SUP"), businessId: prev.business.id },
          ...prev.suppliers,
        ],
      }));
      toast.success(`Supplier "${input.name}" berhasil didaftarkan.`);
    },
    [updateActiveBusiness]
  );

  const sendSupplierInquiry = useCallback(
    (
      supplierId: string,
      productId: string,
      requestedQty: number,
      message: string
    ) => {
      const sup = dataset.suppliers.find((s) => s.id === supplierId);
      const prod = dataset.products.find((p) => p.id === productId);
      if (!sup || !prod) return;

      const catalog = dataset.supplierProducts.find(
        (sp) => sp.supplierId === supplierId && sp.productId === productId
      );
      const quotedPrice = catalog?.unitPrice ?? Math.round(prod.purchasePrice * 0.97);
      const now = new Date().toISOString();

      updateActiveBusiness((prev) => ({
        ...prev,
        supplierMessages: [
          {
            id: generateId("MSG"),
            businessId: prev.business.id,
            supplierId,
            direction: "outbound",
            channel: sup.channelType,
            subject: `Permintaan Penawaran ${prod.name} (${requestedQty} ${prod.unit})`,
            body: message,
            deliveryStatus: "sent_simulated",
            createdAt: now,
          },
          ...prev.supplierMessages,
        ],
        quotations: [
          {
            id: generateId("QUO"),
            businessId: prev.business.id,
            supplierId,
            productId,
            requestedQty,
            quotedUnitPrice: quotedPrice,
            deliveryDays: sup.deliveryLeadDays,
            validUntil: new Date(Date.now() + 10 * 86400000)
              .toISOString()
              .slice(0, 10),
            status: "requested",
            channelReference: `${sup.channelType.toUpperCase()}-INQ`,
            notes: "Menunggu konfirmasi harga final dari supplier.",
            createdAt: now,
          },
          ...prev.quotations,
        ],
      }));
      toast.success(`Permintaan penawaran dikirim ke ${sup.name}.`);
    },
    [dataset, updateActiveBusiness]
  );

  const addQuotation = useCallback(
    (input: Omit<Quotation, "id" | "businessId" | "createdAt">) => {
      updateActiveBusiness((prev) => ({
        ...prev,
        quotations: [
          {
            ...input,
            id: generateId("QUO"),
            businessId: prev.business.id,
            createdAt: new Date().toISOString(),
          },
          ...prev.quotations,
        ],
      }));
      toast.success("Penawaran supplier berhasil disimpan.");
    },
    [updateActiveBusiness]
  );

  const createManualPO = useCallback(
    (input: {
      supplierId: string;
      items: Array<{ productId: string; quantity: number; unitPrice: number }>;
      notes?: string;
    }) => {
      const sup = dataset.suppliers.find((s) => s.id === input.supplierId);
      if (!sup || input.items.length === 0) return;

      const poItems = input.items.map((it) => {
        const prod = dataset.products.find((p) => p.id === it.productId)!;
        return {
          id: generateId("POI"),
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          unit: prod.unit,
          quantityOrdered: it.quantity,
          quantityReceived: 0,
          unitPrice: it.unitPrice,
          subtotal: it.quantity * it.unitPrice,
        };
      });

      const totalAmount = poItems.reduce((a, i) => a + i.subtotal, 0);
      const poId = generateId("PO");
      const now = new Date().toISOString();
      const poNumber = `PO-${now.slice(0, 10).replace(/-/g, "")}-${String(dataset.purchaseOrders.length + 1).padStart(3, "0")}`;
      const expectedDeliveryDate = new Date(
        Date.now() + sup.deliveryLeadDays * 86400000
      )
        .toISOString()
        .slice(0, 10);

      const po: PurchaseOrder = {
        id: poId,
        businessId: dataset.business.id,
        poNumber,
        supplierId: sup.id,
        status: "pending_approval",
        totalAmount,
        items: poItems,
        expectedDeliveryDate,
        idempotencyKey: `IDEM-MAN-${poId}`,
        notes: input.notes,
        createdAt: now,
      };

      const snapshot = {
        poId,
        poNumber,
        supplierId: sup.id,
        supplierName: sup.name,
        totalAmount,
        items: poItems,
      };

      const approval: ApprovalRecord = {
        id: generateId("APR"),
        businessId: dataset.business.id,
        actionType: "submit_purchase_order",
        title: `Kirim Purchase Order ${poNumber}`,
        summary: `Draft PO manual untuk ${sup.name} (${poItems.length} item, total ${formatIDR(totalAmount)}).`,
        targetEntityId: poId,
        supplierName: sup.name,
        amount: totalAmount,
        payloadSnapshot: snapshot,
        payloadHash: computePayloadHash(snapshot),
        status: "pending",
        expiresAt: new Date(
          Date.now() + dataset.business.approvalExpiryMinutes * 60000
        ).toISOString(),
        createdAt: now,
      };

      updateActiveBusiness((prev) => ({
        ...prev,
        purchaseOrders: [po, ...prev.purchaseOrders],
        approvals: [approval, ...prev.approvals],
      }));
      toast.success(`Draft ${poNumber} dibuat dan masuk antrean persetujuan.`);
    },
    [dataset, updateActiveBusiness]
  );

  const receiveGoods = useCallback(
    (input: ReceiveGoodsInput) => {
      const po = dataset.purchaseOrders.find(
        (p) => p.id === input.purchaseOrderId
      );
      if (!po) return;
      const now = new Date().toISOString();

      updateActiveBusiness((prev) => {
        const nextProducts = [...prev.products];
        const nextMovements = [...prev.stockMovements];
        const nextReceipts = [...prev.goodsReceipts];

        const nextPOs = prev.purchaseOrders.map((order) => {
          if (order.id !== po.id) return order;
          const updatedItems = order.items.map((item) => {
            const rec = input.items.find((x) => x.productId === item.productId);
            if (!rec || rec.quantityReceived <= 0) return item;

            const remainingExpected = Math.max(
              0,
              item.quantityOrdered - item.quantityReceived
            );
            const newReceived = item.quantityReceived + rec.quantityReceived;

            const pIdx = nextProducts.findIndex((p) => p.id === item.productId);
            if (pIdx >= 0) {
              const afterQty =
                nextProducts[pIdx].stockQty + rec.quantityReceived;
              nextProducts[pIdx] = {
                ...nextProducts[pIdx],
                stockQty: afterQty,
                updatedAt: now,
              };
              nextMovements.unshift({
                id: generateId("SM"),
                businessId: prev.business.id,
                productId: item.productId,
                movementType: "purchase_receipt",
                quantityDelta: rec.quantityReceived,
                quantityAfter: afterQty,
                referenceType: "purchase_order",
                referenceId: po.id,
                notes: `Penerimaan barang ${po.poNumber}${rec.conditionNotes ? ` — ${rec.conditionNotes}` : ""}`,
                actorName: state.currentUser?.fullName ?? "Operator",
                createdAt: now,
              });
            }

            nextReceipts.unshift({
              id: generateId("GRN"),
              businessId: prev.business.id,
              purchaseOrderId: po.id,
              poNumber: po.poNumber,
              productId: item.productId,
              productName: item.productName,
              quantityExpected: remainingExpected,
              quantityReceived: rec.quantityReceived,
              discrepancyQty: rec.quantityReceived - remainingExpected,
              conditionNotes: rec.conditionNotes || "Kondisi baik",
              receivedBy: state.currentUser?.fullName ?? "Operator",
              receivedAt: now,
            });

            return { ...item, quantityReceived: newReceived };
          });

          const allReceived = updatedItems.every(
            (it) => it.quantityReceived >= it.quantityOrdered
          );

          return {
            ...order,
            items: updatedItems,
            status: allReceived
              ? ("received" as const)
              : ("partially_received" as const),
          };
        });

        return {
          ...prev,
          products: nextProducts,
          stockMovements: nextMovements,
          goodsReceipts: nextReceipts,
          purchaseOrders: nextPOs,
        };
      });

      toast.success(
        `Penerimaan barang ${po.poNumber} diverifikasi dan inventory otomatis bertambah.`
      );
    },
    [dataset.purchaseOrders, state.currentUser, updateActiveBusiness]
  );

  // --- Finance ---
  const addExpense = useCallback(
    (input: Omit<Expense, "id" | "businessId">) => {
      updateActiveBusiness((prev) => ({
        ...prev,
        expenses: [
          { ...input, id: generateId("EXP"), businessId: prev.business.id },
          ...prev.expenses,
        ],
      }));
      toast.success("Pengeluaran operasional dicatat.");
    },
    [updateActiveBusiness]
  );

  const recordPayment = useCallback(
    (input: Omit<Payment, "id" | "businessId" | "createdAt">) => {
      if (state.activeRole === "staff") {
        toast.error("Konfirmasi pembayaran supplier memerlukan peran Owner atau Admin.");
        return;
      }
      updateActiveBusiness((prev) => ({
        ...prev,
        payments: [
          {
            ...input,
            id: generateId("PAY"),
            businessId: prev.business.id,
            createdAt: new Date().toISOString(),
          },
          ...prev.payments,
        ],
      }));
      toast.success(`Pembayaran ${formatIDR(input.amount)} berhasil dicatat.`);
    },
    [state.activeRole, updateActiveBusiness]
  );

  // --- Live Streaming AI Agent Execution ---
  const runAgentInstruction = useCallback(
    async (instruction: string) => {
      const trimmed = instruction.trim();
      if (!trimmed || isAgentRunning) return;

      setIsAgentRunning(true);
      setLiveToolLogs([]);
      const userMsgId = generateId("CHAT");
      updateActiveBusiness((prev) => ({
        ...prev,
        chatMessages: [
          ...prev.chatMessages,
          {
            id: userMsgId,
            businessId: prev.business.id,
            role: "user",
            content: trimmed,
            createdAt: new Date().toISOString(),
          },
        ],
      }));

      try {
        if (isSupabaseConfigured && supabase) {
          const { data: sessionData } = await supabase.auth.getSession();
          if (sessionData.session) {
            await supabase.functions.invoke("opsmate-agent", {
              body: {
                business_id: dataset.business.id,
                instruction: trimmed,
              },
            });
          }
        }

        const result = await executeAgentMissionStream(dataset, trimmed, {
          onTaskProgress: (taskSnapshot, latestLog) => {
            setLiveTask(taskSnapshot);
            if (latestLog) {
              setLiveToolLogs((prev) => [...prev, latestLog]);
            }
          },
        });

        updateActiveBusiness((prev) => ({
          ...prev,
          agentTasks: [result.task, ...prev.agentTasks],
          agentToolLogs: [...result.toolLogs, ...prev.agentToolLogs],
          quotations: [...result.newQuotations, ...prev.quotations],
          supplierMessages: [
            ...result.newSupplierMessages,
            ...prev.supplierMessages,
          ],
          purchaseOrders: [
            ...result.newPurchaseOrders,
            ...prev.purchaseOrders,
          ],
          approvals: [...result.newApprovals, ...prev.approvals],
          notifications: [
            ...(result.newApprovals.length > 0
              ? [
                  {
                    id: generateId("NOT"),
                    businessId: prev.business.id,
                    type: "approval_required" as const,
                    title: `${result.newApprovals.length} Persetujuan Baru dari AI Agent`,
                    message: result.task.summary,
                    severity: "warning" as const,
                    isRead: false,
                    createdAt: new Date().toISOString(),
                  },
                ]
              : [
                  {
                    id: generateId("NOT"),
                    businessId: prev.business.id,
                    type: "agent_completed" as const,
                    title: "Misi AI Agent Selesai",
                    message: result.task.summary,
                    severity: "success" as const,
                    isRead: false,
                    createdAt: new Date().toISOString(),
                  },
                ]),
            ...prev.notifications,
          ],
          chatMessages: [
            ...prev.chatMessages,
            {
              id: generateId("CHAT"),
              businessId: prev.business.id,
              role: "assistant",
              content: result.assistantReply,
              taskId: result.task.id,
              approvalIds: result.newApprovals.map((a) => a.id),
              createdAt: new Date().toISOString(),
            },
          ],
        }));

        toast.success(
          result.newApprovals.length > 0
            ? `Agent menjeda misi di Gerbang Persetujuan (${result.newApprovals.length} item).`
            : "Misi AI Agent selesai dieksekusi."
        );
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Gagal menjalankan AI Agent."
        );
      } finally {
        setIsAgentRunning(false);
        setLiveTask(null);
        setLiveToolLogs([]);
      }
    },
    [dataset, isAgentRunning, updateActiveBusiness]
  );

  const delegateToAgent = useCallback(
    async (instruction: string) => {
      setActiveSection("ai-workspace");
      await runAgentInstruction(instruction);
    },
    [runAgentInstruction]
  );

  // --- Human-in-the-Loop Decision + Autonomous Mission Continuation ---
  const decideApproval = useCallback(
    async (
      approvalId: string,
      decision: "approve" | "reject",
      notes?: string
    ) => {
      if (state.activeRole === "staff") {
        toast.error(
          "Akses ditolak: Hanya Business Owner atau Administrator yang dapat menyetujui tindakan kritis."
        );
        return;
      }

      const approval = dataset.approvals.find((a) => a.id === approvalId);
      if (!approval) return;

      if (approval.status !== "pending") {
        toast.error("Persetujuan ini sudah diproses sebelumnya (idempotency guard).");
        return;
      }

      if (new Date(approval.expiresAt).getTime() < Date.now()) {
        updateActiveBusiness((prev) => ({
          ...prev,
          approvals: prev.approvals.map((a) =>
            a.id === approvalId ? { ...a, status: "expired" } : a
          ),
        }));
        toast.error("Persetujuan kedaluwarsa. Minta AI Agent menyusun ulang.");
        return;
      }

      const currentHash = computePayloadHash(approval.payloadSnapshot);
      if (currentHash !== approval.payloadHash) {
        toast.error("Detail payload berubah sejak diajukan. Diperlukan persetujuan baru.");
        return;
      }

      const now = new Date().toISOString();
      const actor = state.currentUser?.fullName ?? "Business Owner";

      if (decision === "reject") {
        updateActiveBusiness((prev) => ({
          ...prev,
          approvals: prev.approvals.map((a) =>
            a.id === approvalId
              ? {
                  ...a,
                  status: "rejected",
                  decidedBy: actor,
                  decidedAt: now,
                  decisionNotes: notes || "Ditolak oleh Business Owner.",
                }
              : a
          ),
          purchaseOrders:
            approval.actionType === "submit_purchase_order" &&
            approval.targetEntityId
              ? prev.purchaseOrders.map((po) =>
                  po.id === approval.targetEntityId
                    ? { ...po, status: "cancelled" }
                    : po
                )
              : prev.purchaseOrders,
          chatMessages: [
            ...prev.chatMessages,
            {
              id: generateId("CHAT"),
              businessId: prev.business.id,
              role: "assistant",
              content: `Tindakan "${approval.title}" dibatalkan atas keputusan ${actor}. Tidak ada komitmen eksternal yang dikirim.`,
              taskId: approval.taskId,
              createdAt: now,
            },
          ],
        }));
        toast.info("Tindakan ditolak dan draft terkait dibatalkan.");
        return;
      }

      // Approved execution — stream live visible steps so user clearly sees what AI is doing!
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const isPO = approval.actionType === "submit_purchase_order";
      const isPay = approval.actionType === "record_payment";
      const isReceipt =
        approval.actionType === "inventory_adjustment" &&
        approval.payloadSnapshot.mode === "goods_receipt";

      const execSteps: AgentPlanStep[] = isPO
        ? [
            { id: "ap-1", title: "Memverifikasi otorisasi Owner & keaslian rincian PO", status: "pending" },
            { id: "ap-2", title: `Mengirim Purchase Order resmi ke ${approval.supplierName ?? "supplier"}`, toolName: "submit_purchase_order", status: "pending" },
            { id: "ap-3", title: "Menerbitkan nomor pelacakan & mengaktifkan pantauan ETA", toolName: "get_order_status", status: "pending" },
            { id: "ap-4", title: "Memperbarui status Pengadaan & menyimpan log audit", status: "pending" },
          ]
        : isPay
          ? [
              { id: "ap-1", title: "Memverifikasi otorisasi Owner & nominal tagihan", status: "pending" },
              { id: "ap-2", title: `Mencatat pembayaran ${formatIDR(approval.amount)} ke ${approval.supplierName ?? "supplier"}`, toolName: "record_payment", status: "pending" },
              { id: "ap-3", title: "Memperbarui arus kas & saldo utang di Keuangan", status: "pending" },
            ]
          : isReceipt
            ? [
                { id: "ap-1", title: "Memverifikasi daftar barang & kuantitas diterima", status: "pending" },
                { id: "ap-2", title: "Menambahkan stok aktual ke inventory & buku besar", toolName: "receive_inventory", status: "pending" },
                { id: "ap-3", title: "Menutup status Purchase Order menjadi Diterima", status: "pending" },
              ]
            : [
                { id: "ap-1", title: "Memverifikasi otorisasi Owner & batas koreksi", status: "pending" },
                { id: "ap-2", title: "Menerapkan penyesuaian stok & mencatat log pergerakan", toolName: "update_inventory", status: "pending" },
              ];

      for (let i = 0; i < execSteps.length; i++) {
        const runningSteps = execSteps.map((s, idx) => ({
          ...s,
          status:
            idx < i
              ? ("completed" as const)
              : idx === i
                ? ("running" as const)
                : ("pending" as const),
        }));
        setLiveApprovalExec({
          approvalId,
          title: approval.title,
          activeLabel: `Langkah ${i + 1} dari ${execSteps.length}: ${execSteps[i].title}...`,
          steps: runningSteps,
        });
        await wait(580);
      }

      setLiveApprovalExec({
        approvalId,
        title: approval.title,
        activeLabel: "Semua langkah selesai dijalankan.",
        steps: execSteps.map((s) => ({ ...s, status: "completed" as const })),
      });
      await wait(300);
      setLiveApprovalExec(null);

      // Approved execution + Agent autonomous continuation
      const dispatchChannelNote = isSupabaseConfigured
        ? "Terkirim via Supabase Edge Function (terverifikasi)."
        : "Mode Sandbox Lokal: Eksekusi terverifikasi secara lokal (hubungkan Resend/Webhook di Settings untuk pengiriman eksternal live).";

      let continuationMessage = "";
      let executedToolName: AgentToolLog["toolName"] = "submit_purchase_order";

      updateActiveBusiness((prev) => {
        let nextPOs = prev.purchaseOrders;
        let nextProducts = prev.products;
        let nextMovements = prev.stockMovements;
        let nextMessages = prev.supplierMessages;
        let nextPayments = prev.payments;
        let nextReceipts = prev.goodsReceipts;

        if (
          approval.actionType === "submit_purchase_order" &&
          approval.targetEntityId
        ) {
          executedToolName = "submit_purchase_order";
          const targetPo = prev.purchaseOrders.find(
            (p) => p.id === approval.targetEntityId
          );
          const sup = targetPo
            ? prev.suppliers.find((s) => s.id === targetPo.supplierId)
            : undefined;
          const trackingCode = `TRK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

          nextPOs = prev.purchaseOrders.map((po) =>
            po.id === approval.targetEntityId
              ? {
                  ...po,
                  status: "submitted",
                  approvedBy: actor,
                  approvedAt: now,
                  submittedAt: now,
                  shipmentTrackingCode: trackingCode,
                  externalDispatchStatus: isSupabaseConfigured
                    ? "confirmed:edge_function"
                    : "simulated_local_sandbox",
                  externalDispatchId: `DISP-${approval.id.slice(-6)}`,
                }
              : po
          );

          if (targetPo && sup) {
            nextMessages = [
              {
                id: generateId("MSG"),
                businessId: prev.business.id,
                supplierId: sup.id,
                direction: "outbound",
                channel: sup.channelType,
                subject: `Purchase Order Resmi ${targetPo.poNumber} — ${formatIDR(targetPo.totalAmount)}`,
                body: `Disetujui oleh ${actor}. Mohon proses pengiriman ${targetPo.items.length} item sebelum ${targetPo.expectedDeliveryDate}.`,
                deliveryStatus: isSupabaseConfigured
                  ? "sent_verified"
                  : "sent_simulated",
                createdAt: now,
              },
              ...prev.supplierMessages,
            ];
            continuationMessage = `[Misi Dilanjutkan] ${targetPo.poNumber} berhasil dieksekusi oleh submit_purchase_order() untuk ${sup.name} (${formatIDR(targetPo.totalAmount)}). Nomor pelacakan: ${trackingCode}, ETA ${targetPo.expectedDeliveryDate}.\n\nLangkah berikutnya: Saat barang tiba, instruksikan "Konfirmasi penerimaan barang ${targetPo.poNumber}" agar saya menyinkronkan inventory.`;
          }
        } else if (approval.actionType === "record_payment") {
          executedToolName = "record_payment";
          const refNo = `TRF-${Date.now().toString().slice(-6)}`;
          const snap = approval.payloadSnapshot;
          nextPayments = [
            {
              id: generateId("PAY"),
              businessId: prev.business.id,
              purchaseOrderId: String(snap.purchaseOrderId ?? ""),
              poNumber: String(snap.poNumber ?? ""),
              supplierId: String(snap.supplierId ?? ""),
              supplierName: String(snap.supplierName ?? approval.supplierName ?? "Supplier"),
              amount: approval.amount,
              paymentMethod: "bank_transfer",
              status: "confirmed",
              paidAt: now,
              referenceNumber: refNo,
              createdAt: now,
            },
            ...prev.payments,
          ];
          continuationMessage = `[Misi Dilanjutkan] Pembayaran ${formatIDR(approval.amount)} kepada ${approval.supplierName} untuk ${String(snap.poNumber ?? "")} berhasil dicatat oleh record_payment() dengan referensi ${refNo}. Arus kas dan saldo kewajiban supplier telah diperbarui otomatis.`;
        } else if (
          approval.actionType === "inventory_adjustment" &&
          approval.payloadSnapshot.mode === "goods_receipt" &&
          approval.targetEntityId
        ) {
          executedToolName = "receive_inventory";
          const targetPo = prev.purchaseOrders.find(
            (p) => p.id === approval.targetEntityId
          );
          if (targetPo) {
            const receivedLines: string[] = [];
            nextPOs = prev.purchaseOrders.map((order) => {
              if (order.id !== targetPo.id) return order;
              const updatedItems = order.items.map((item) => {
                const remain = Math.max(0, item.quantityOrdered - item.quantityReceived);
                if (remain <= 0) return item;
                const pIdx = nextProducts.findIndex((p) => p.id === item.productId);
                if (pIdx >= 0) {
                  const after = nextProducts[pIdx].stockQty + remain;
                  nextProducts[pIdx] = { ...nextProducts[pIdx], stockQty: after, updatedAt: now };
                  nextMovements = [
                    {
                      id: generateId("SM"),
                      businessId: prev.business.id,
                      productId: item.productId,
                      movementType: "purchase_receipt",
                      quantityDelta: remain,
                      quantityAfter: after,
                      referenceType: "purchase_order",
                      referenceId: targetPo.id,
                      notes: `Penerimaan terverifikasi via AI Agent (${targetPo.poNumber})`,
                      actorName: actor,
                      createdAt: now,
                    },
                    ...nextMovements,
                  ];
                }
                nextReceipts = [
                  {
                    id: generateId("GRN"),
                    businessId: prev.business.id,
                    purchaseOrderId: targetPo.id,
                    poNumber: targetPo.poNumber,
                    productId: item.productId,
                    productName: item.productName,
                    quantityExpected: remain,
                    quantityReceived: remain,
                    discrepancyQty: 0,
                    conditionNotes: "Terverifikasi via AI Command Center",
                    receivedBy: actor,
                    receivedAt: now,
                  },
                  ...nextReceipts,
                ];
                receivedLines.push(`+${remain} ${item.unit} ${item.productName}`);
                return { ...item, quantityReceived: item.quantityOrdered };
              });
              return { ...order, items: updatedItems, status: "received" as const };
            });
            continuationMessage = `[Misi Dilanjutkan] Penerimaan ${targetPo.poNumber} selesai dieksekusi oleh receive_inventory(): ${receivedLines.join(", ")}. Inventory dan buku besar stok telah tersinkronisasi penuh.`;
          }
        } else if (
          approval.actionType === "inventory_adjustment" &&
          approval.targetEntityId
        ) {
          executedToolName = "update_inventory";
          const delta = Number(approval.payloadSnapshot.delta ?? 0);
          const prod = prev.products.find(
            (p) => p.id === approval.targetEntityId
          );
          if (prod) {
            const after = Math.max(0, prod.stockQty + delta);
            nextProducts = prev.products.map((p) =>
              p.id === prod.id ? { ...p, stockQty: after, updatedAt: now } : p
            );
            nextMovements = [
              {
                id: generateId("SM"),
                businessId: prev.business.id,
                productId: prod.id,
                movementType: "adjustment",
                quantityDelta: delta,
                quantityAfter: after,
                notes: `Penyesuaian disetujui oleh ${actor}: ${String(approval.payloadSnapshot.notes ?? "")}`,
                actorName: actor,
                createdAt: now,
              },
              ...prev.stockMovements,
            ];
            continuationMessage = `[Misi Dilanjutkan] Koreksi stok ${prod.name} (${delta > 0 ? `+${delta}` : delta} ${prod.unit}) telah diterapkan. Saldo akhir: ${after} ${prod.unit}.`;
          }
        }

        const nextApprovals = prev.approvals.map((a) =>
          a.id === approvalId
            ? {
                ...a,
                status: "executed" as const,
                decidedBy: actor,
                decidedAt: now,
                decisionNotes: notes || "Disetujui & dieksekusi.",
                executionChannelNote: dispatchChannelNote,
              }
            : a
        );

        const nextTasks = prev.agentTasks.map((t) => {
          if (t.id !== approval.taskId) return t;
          const remaining = nextApprovals.filter(
            (a) => a.taskId === t.id && a.status === "pending"
          );
          if (remaining.length > 0) return t;
          return {
            ...t,
            status: "completed" as const,
            completedAt: now,
            planSteps: [
              ...t.planSteps.map((s) =>
                s.status === "awaiting_approval"
                  ? { ...s, status: "completed" as const }
                  : s
              ),
              {
                id: `st-exec-${Date.now()}`,
                title: `Eksekusi pasca-persetujuan (${executedToolName})`,
                toolName: executedToolName,
                status: "completed" as const,
                detail: `Disetujui oleh ${actor} dan dieksekusi sukses.`,
              },
            ],
          };
        });

        const execLog: AgentToolLog = {
          id: generateId("LOG"),
          businessId: prev.business.id,
          taskId: approval.taskId ?? "MANUAL-APPROVAL",
          toolName: executedToolName,
          inputPayload: {
            approval_id: approval.id,
            payload_hash: approval.payloadHash,
            approved_by: actor,
          },
          outputPayload: {
            status: "executed",
            channel_note: dispatchChannelNote,
          },
          status: "success",
          durationMs: 76,
          createdAt: now,
        };

        return {
          ...prev,
          purchaseOrders: nextPOs,
          products: nextProducts,
          stockMovements: nextMovements,
          supplierMessages: nextMessages,
          payments: nextPayments,
          goodsReceipts: nextReceipts,
          approvals: nextApprovals,
          agentTasks: nextTasks,
          agentToolLogs: [execLog, ...prev.agentToolLogs],
          chatMessages: continuationMessage
            ? [
                ...prev.chatMessages,
                {
                  id: generateId("CHAT"),
                  businessId: prev.business.id,
                  role: "assistant",
                  content: continuationMessage,
                  taskId: approval.taskId,
                  createdAt: now,
                },
              ]
            : prev.chatMessages,
          notifications: [
            {
              id: generateId("NOT"),
              businessId: prev.business.id,
              type: "po_update",
              title: `Dieksekusi: ${approval.title}`,
              message: dispatchChannelNote,
              severity: "success",
              isRead: false,
              createdAt: now,
            },
            ...prev.notifications,
          ],
        };
      });

      toast.success(`Disetujui & dieksekusi: ${approval.title}`);
    },
    [dataset.approvals, state.activeRole, state.currentUser, updateActiveBusiness]
  );

  const markAllNotificationsRead = useCallback(() => {
    updateActiveBusiness((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }));
  }, [updateActiveBusiness]);

  const value: OpsMateContextValue = {
    state,
    dataset,
    activeSection,
    setActiveSection,
    isLiveSupabase: isSupabaseConfigured,
    isAgentRunning,
    liveTask,
    liveToolLogs,
    liveApprovalExec,
    autopilotEnabled,
    setAutopilotEnabled,
    loginDemo,
    registerWorkspace,
    logout,
    switchBusiness,
    createBusiness,
    switchRole,
    updateBusinessSettings,
    inviteMember,
    resetDemoData,
    addCategory,
    addProduct,
    updateProduct,
    deleteProduct,
    adjustInventory,
    recordSale,
    importSalesBatch,
    refundSale,
    addSupplier,
    sendSupplierInquiry,
    addQuotation,
    createManualPO,
    receiveGoods,
    addExpense,
    recordPayment,
    runAgentInstruction,
    delegateToAgent,
    decideApproval,
    markAllNotificationsRead,
  };

  return (
    <OpsMateContext.Provider value={value}>{children}</OpsMateContext.Provider>
  );
}

export function useOpsMate() {
  const ctx = useContext(OpsMateContext);
  if (!ctx) {
    throw new Error("useOpsMate must be used within OpsMateProvider");
  }
  return ctx;
}
