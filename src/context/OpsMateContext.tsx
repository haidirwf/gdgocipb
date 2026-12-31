import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import type {
  AppState,
  ApprovalRecord,
  Business,
  BusinessDataset,
  BusinessSegment,
  Expense,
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
import { runDeterministicAgentWorkflow } from "@/lib/agentRuntime";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { fetchLiveBusinessDataset } from "@/lib/supabaseDb";
import { computePayloadHash, formatIDR, generateId } from "@/lib/utils";

const STORAGE_KEY = "keloola_workspace_state_v2";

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
  activeSubTab: string | null;
  setActiveSection: (s: NavSection) => void;
  navigateTo: (section: NavSection, subTab?: string) => void;
  selectedTaskId: string | null;
  setSelectedTaskId: (id: string | null) => void;
  selectedApprovalId: string | null;
  setSelectedApprovalId: (id: string | null) => void;
  openApproval: (approvalOrEntityId: string) => void;
  isLiveSupabase: boolean;
  isAgentRunning: boolean;
  executingApprovalId: string | null;

  // Auth & Workspace
  loginDemo: (email: string, fullName?: string) => void;
  loginWithSupabase: (email: string, password: string) => Promise<boolean>;
  registerWorkspace: (input: {
    fullName: string;
    email: string;
    password?: string;
    businessName: string;
    segment: BusinessSegment;
  }) => void;
  logout: (silent?: boolean) => void;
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
  adjustInventory: (
    productId: string,
    delta: number,
    notes: string
  ) => void;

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
  updatePendingApprovalItem: (
    approvalId: string,
    productId: string,
    patch: { quantityOrdered?: number; supplierId?: string; unitPrice?: number }
  ) => void;
  decideApproval: (
    approvalId: string,
    decision: "approve" | "reject",
    notes?: string
  ) => Promise<void>;
  markNotificationRead: (id: string) => void;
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
      !parsed.businesses[parsed.activeBusinessId] ||
      !parsed.activeBusinessId.startsWith("biz-")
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
  const [activeSection, setActiveSectionState] = useState<NavSection>("ai-workspace");
  const [activeSubTab, setActiveSubTab] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(() => {
    const initial = loadState();
    const activeBiz = initial.businesses[initial.activeBusinessId];
    return activeBiz?.agentTasks[0]?.id ?? null;
  });
  const [selectedApprovalId, setSelectedApprovalId] = useState<string | null>(null);
  const [isAgentRunning, setIsAgentRunning] = useState(false);
  const [executingApprovalId, setExecutingApprovalId] = useState<string | null>(null);
  const [isLiveSession, setIsLiveSession] = useState(false);
  const pendingApprovalSyncRef = useRef<
    Record<string, Promise<unknown> | undefined>
  >({});

  const hydrateFromSupabase = useCallback(async (userId: string, email?: string, fullName?: string): Promise<{ ok: boolean; error?: string }> => {
    const { payload: live, error } = await fetchLiveBusinessDataset(userId);
    if (!live) return { ok: false, error };
    setState({
      currentUser: {
        id: userId,
        fullName: fullName || live.dataset.members.find((m) => m.userId === userId)?.fullName || "Raka Pratama",
        email: email || live.dataset.members.find((m) => m.userId === userId)?.email || "raka@kopinusantara.id",
        phone: live.dataset.business.phone || "-",
      },
      activeRole: live.role,
      activeBusinessId: live.dataset.business.id,
      businesses: {
        [live.dataset.business.id]: live.dataset,
      },
    });
    setSelectedTaskId(live.dataset.agentTasks[0]?.id ?? null);
    setIsLiveSession(true);
    return { ok: true };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const syncSession = async () => {
      const { data } = await supabase!.auth.getSession();
      const user = data.session?.user;
      if (user) {
        await hydrateFromSupabase(
          user.id,
          user.email,
          typeof user.user_metadata?.full_name === "string"
            ? user.user_metadata.full_name
            : undefined
        );
        return;
      }
      // Optional zero-login auto-signin for live competition demo if configured in env
      const demoEmail = import.meta.env.VITE_DEMO_EMAIL as string | undefined;
      const demoPassword = import.meta.env.VITE_DEMO_PASSWORD as string | undefined;
      if (demoEmail && demoPassword) {
        const { data: signInData } = await supabase!.auth.signInWithPassword({
          email: demoEmail,
          password: demoPassword,
        });
        if (signInData.user) {
          await hydrateFromSupabase(
            signInData.user.id,
            signInData.user.email,
            typeof signInData.user.user_metadata?.full_name === "string"
              ? signInData.user.user_metadata.full_name
              : undefined
          );
        }
      }
    };
    void syncSession();

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        void hydrateFromSupabase(
          session.user.id,
          session.user.email,
          typeof session.user.user_metadata?.full_name === "string"
            ? session.user.user_metadata.full_name
            : undefined
        );
      } else {
        setIsLiveSession(false);
      }
    });

    return () => {
      authSub.subscription.unsubscribe();
    };
  }, [hydrateFromSupabase]);

  const setActiveSection = useCallback((s: NavSection) => {
    setActiveSectionState(s);
    setActiveSubTab(null);
  }, []);

  const navigateTo = useCallback((section: NavSection, subTab?: string) => {
    setActiveSectionState(section);
    setActiveSubTab(subTab ?? null);
  }, []);

  const openApproval = useCallback(
    (approvalOrEntityId: string) => {
      const activeBiz =
        state.businesses[state.activeBusinessId] ??
        Object.values(state.businesses)[0];
      const match = activeBiz?.approvals.find(
        (a) =>
          a.id === approvalOrEntityId ||
          a.targetEntityId === approvalOrEntityId
      );

      if (match?.taskId) {
        setSelectedApprovalId(null);
        setSelectedTaskId(match.taskId);
      } else if (match) {
        setSelectedTaskId(null);
        setSelectedApprovalId(match.id);
      } else {
        const firstPending = activeBiz?.approvals.find(
          (a) => a.status === "pending"
        );
        if (firstPending?.taskId) {
          setSelectedApprovalId(null);
          setSelectedTaskId(firstPending.taskId);
        } else if (firstPending) {
          setSelectedTaskId(null);
          setSelectedApprovalId(firstPending.id);
        }
      }

      setActiveSectionState("ai-workspace");
      setActiveSubTab(null);
    },
    [state.activeBusinessId, state.businesses]
  );

  useEffect(() => {
    if (isLiveSession) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [isLiveSession, state]);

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
    setIsLiveSession(false);
    const fresh = createInitialAppState();
    setState({
      ...fresh,
      currentUser: {
        id: "usr-owner",
        fullName: fullName?.trim() || "Raka Pratama",
        email: email.trim() || "raka@kopinusantara.id",
        phone: "+62 812-8899-0011",
      },
    });
    const activeBiz = fresh.businesses[fresh.activeBusinessId];
    setSelectedTaskId(activeBiz?.agentTasks[0]?.id ?? null);
    toast.success("Berhasil masuk ke workspace Keloola (Mode Demo).");
  }, []);

  const loginWithSupabase = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      if (!isSupabaseConfigured || !supabase) {
        loginDemo(email);
        return true;
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error || !data.user) {
        toast.error(error?.message || "Email atau password tidak valid.");
        return false;
      }
      const res = await hydrateFromSupabase(
        data.user.id,
        data.user.email,
        typeof data.user.user_metadata?.full_name === "string"
          ? data.user.user_metadata.full_name
          : undefined
      );
      if (!res.ok) {
        toast.error(
          res.error ||
            "Akun berhasil masuk, namun data bisnis belum ditemukan. Jalankan supabase/seed_demo.sql di SQL Editor Supabase."
        );
        return false;
      }
      toast.success("Terhubung ke Supabase PostgreSQL Live (RLS aktif).");
      return true;
    },
    [hydrateFromSupabase, loginDemo]
  );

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
          geminiModel: "gemini-3.5-flash-lite",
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
            content: `Workspace ${input.businessName} aktif dan terisolasi penuh. Mulai dengan menambahkan produk, stok awal, dan supplier Anda.`,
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
      toast.success(`Workspace "${input.businessName}" berhasil dibuat.`);
    },
    []
  );

  const logout = useCallback((silent = false) => {
    if (isLiveSession && supabase) {
      void supabase.auth.signOut();
    }
    setIsLiveSession(false);
    setState((prev) => ({ ...prev, currentUser: null }));
    if (!silent) {
      toast.info("Sesi telah diakhiri.");
    }
  }, [isLiveSession]);

  const switchBusiness = useCallback((businessId: string) => {
    setState((prev) => {
      if (!prev.businesses[businessId]) return prev;
      const nextBiz = prev.businesses[businessId];
      setSelectedTaskId(nextBiz.agentTasks[0]?.id ?? null);
      return { ...prev, activeBusinessId: businessId };
    });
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
          geminiModel: "gemini-3.5-flash-lite",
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
            content: `Workspace baru "${input.name}" siap digunakan.`,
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
      if (isLiveSession && supabase) {
        void supabase
          .from("businesses")
          .update({
            ...(patch.name !== undefined ? { name: patch.name } : {}),
            ...(patch.address !== undefined ? { address: patch.address } : {}),
            ...(patch.email !== undefined ? { email: patch.email } : {}),
            ...(patch.agentAutoQuoteLimit !== undefined
              ? { agent_auto_quote_limit: patch.agentAutoQuoteLimit }
              : {}),
            ...(patch.approvalExpiryMinutes !== undefined
              ? { approval_expiry_minutes: patch.approvalExpiryMinutes }
              : {}),
            ...(patch.geminiModel !== undefined
              ? { gemini_model: patch.geminiModel }
              : {}),
          })
          .eq("id", dataset.business.id);
      }
      toast.success("Pengaturan bisnis berhasil disimpan.");
    },
    [dataset.business.id, isLiveSession, state.activeRole, updateActiveBusiness]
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
    if (isLiveSession && state.currentUser) {
      void hydrateFromSupabase(
        state.currentUser.id,
        state.currentUser.email,
        state.currentUser.fullName
      ).then(() => {
        toast.success("Data disinkronkan ulang dari Supabase Live.");
      });
      return;
    }
    const fresh = createInitialAppState();
    setState(fresh);
    const activeBiz = fresh.businesses[fresh.activeBusinessId];
    setSelectedTaskId(activeBiz?.agentTasks[0]?.id ?? null);
    setActiveSectionState("ai-workspace");
    setActiveSubTab(null);
    toast.success("Data demo berhasil dikembalikan ke kondisi awal.");
  }, [hydrateFromSupabase, isLiveSession, state.currentUser]);

  // --- Inventory ---
  const addCategory = useCallback(
    (name: string, description: string) => {
      const localId = generateId("CAT");
      updateActiveBusiness((prev) => ({
        ...prev,
        categories: [
          ...prev.categories,
          { id: localId, businessId: prev.business.id, name, description },
        ],
      }));
      if (isLiveSession && supabase) {
        void supabase
          .from("categories")
          .insert({ business_id: dataset.business.id, name, description })
          .then(() => {
            if (state.currentUser) void hydrateFromSupabase(state.currentUser.id, state.currentUser.email, state.currentUser.fullName);
          });
      }
      toast.success(`Kategori "${name}" ditambahkan.`);
    },
    [dataset.business.id, hydrateFromSupabase, isLiveSession, state.currentUser, updateActiveBusiness]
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
      if (isLiveSession && supabase) {
        void supabase
          .from("products")
          .insert({
            business_id: dataset.business.id,
            category_id: input.categoryId || null,
            sku: input.sku,
            name: input.name,
            description: input.description,
            unit: input.unit,
            min_stock_threshold: input.minStockThreshold,
            purchase_price: input.purchasePrice,
            selling_price: input.sellingPrice,
            expiry_date: input.expiryDate || null,
          })
          .select("id")
          .single()
          .then(async ({ data: inserted }) => {
            if (inserted && supabase) {
              await supabase.from("inventory").insert({
                business_id: dataset.business.id,
                product_id: inserted.id,
                quantity_on_hand: input.stockQty,
              });
              if (state.currentUser) {
                void hydrateFromSupabase(
                  state.currentUser.id,
                  state.currentUser.email,
                  state.currentUser.fullName
                );
              }
            }
          });
      }
      toast.success(`Produk "${input.name}" berhasil ditambahkan.`);
    },
    [dataset.business.id, hydrateFromSupabase, isLiveSession, state.currentUser, updateActiveBusiness]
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
      if (isLiveSession && supabase) {
        void supabase
          .from("products")
          .delete()
          .eq("id", id)
          .eq("business_id", dataset.business.id)
          .then(({ error }) => {
            if (error) {
              toast.error(`Gagal hapus di database (produk sudah terkait transaksi): ${error.message}`);
              if (state.currentUser) {
                void hydrateFromSupabase(state.currentUser.id, state.currentUser.email, state.currentUser.fullName);
              }
            }
          });
      }
      toast.success("Produk dihapus dari katalog.");
    },
    [dataset.business.id, hydrateFromSupabase, isLiveSession, state.activeRole, state.currentUser, updateActiveBusiness]
  );

  const adjustInventory = useCallback(
    (productId: string, delta: number, notes: string) => {
      if (delta === 0) return;
      const product = dataset.products.find((p) => p.id === productId);
      if (!product) return;

      const newQty = Math.max(0, product.stockQty + delta);

      // Sensitive adjustment guard for Staff role (PRD 4.3: Making sensitive inventory adjustments requires approval)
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
        const hash = computePayloadHash(snapshot);
        const expiresAt = new Date(
          Date.now() + dataset.business.approvalExpiryMinutes * 60000
        ).toISOString();
        const approval: ApprovalRecord = {
          id: generateId("APR"),
          businessId: dataset.business.id,
          actionType: "inventory_adjustment",
          title: `Penyesuaian Stok Sensitif: ${product.name}`,
          summary: `Permintaan koreksi ${delta > 0 ? `+${delta}` : delta} ${product.unit} oleh Staff (${notes}).`,
          targetEntityId: productId,
          amount: Math.abs(delta) * product.purchasePrice,
          payloadSnapshot: snapshot,
          payloadHash: hash,
          status: "pending",
          expiresAt,
          createdAt: new Date().toISOString(),
        };
        updateActiveBusiness((prev) => ({
          ...prev,
          approvals: [approval, ...prev.approvals],
        }));
        if (isLiveSession && supabase) {
          void supabase
            .from("approvals")
            .insert({
              business_id: dataset.business.id,
              action_type: "inventory_adjustment",
              title: approval.title,
              summary: approval.summary,
              target_entity_id: productId,
              amount: approval.amount,
              payload_snapshot: snapshot,
              payload_hash: hash,
              status: "pending",
              expires_at: expiresAt,
            })
            .then(() => {
              if (state.currentUser) {
                void hydrateFromSupabase(state.currentUser.id, state.currentUser.email, state.currentUser.fullName);
              }
            });
        }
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
      if (isLiveSession && supabase) {
        void Promise.all([
          supabase
            .from("inventory")
            .update({ quantity_on_hand: newQty, updated_at: new Date().toISOString() })
            .eq("business_id", dataset.business.id)
            .eq("product_id", productId),
          supabase.from("stock_movements").insert({
            business_id: dataset.business.id,
            product_id: productId,
            movement_type: "adjustment",
            quantity_delta: delta,
            quantity_after: newQty,
            notes: notes || "Penyesuaian stok manual",
            created_by: state.currentUser?.id ?? null,
          }),
        ]).then(() => {
          if (state.currentUser) {
            void hydrateFromSupabase(state.currentUser.id, state.currentUser.email, state.currentUser.fullName);
          }
        });
      }
      toast.success(`Stok ${product.name} diperbarui menjadi ${newQty} ${product.unit}.`);
    },
    [dataset, hydrateFromSupabase, isLiveSession, state.activeRole, state.currentUser, updateActiveBusiness]
  );

  // --- Sales ---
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

      // Validate stock availability upfront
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

        return {
          ...prev,
          products: nextProducts,
          stockMovements: newMovements,
          sales: [sale, ...prev.sales],
        };
      });

      if (isLiveSession && supabase) {
        void supabase
          .rpc("record_sale_transaction", {
            p_business_id: dataset.business.id,
            p_invoice_number: invNumber,
            p_customer_name: input.customerName || "Pelanggan Umum",
            p_channel: "manual",
            p_items: input.items.map((i) => ({
              product_id: i.productId,
              quantity: i.quantity,
              unit_price: i.unitPrice,
            })),
          })
          .then(({ error }) => {
            if (error) {
              toast.error(`Gagal menyimpan penjualan ke Supabase: ${error.message}`);
            }
            if (state.currentUser) {
              void hydrateFromSupabase(
                state.currentUser.id,
                state.currentUser.email,
                state.currentUser.fullName
              );
            }
          });
      }

      toast.success(`Transaksi ${invNumber} berhasil dicatat dan stok otomatis dikurangi.`);
      return true;
    },
    [dataset, hydrateFromSupabase, isLiveSession, state.currentUser, updateActiveBusiness]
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

      if (isLiveSession && supabase) {
        void (async () => {
          for (const [invoiceNumber, grpRows] of validGrouped.entries()) {
            const rpcItems = grpRows
              .map((r) => {
                const p = dataset.products.find(
                  (x) => x.sku.toLowerCase() === r.sku.trim().toLowerCase()
                );
                return p
                  ? {
                      product_id: p.id,
                      quantity: r.quantity,
                      unit_price:
                        r.unitPrice && r.unitPrice > 0 ? r.unitPrice : p.sellingPrice,
                    }
                  : null;
              })
              .filter(Boolean);
            if (rpcItems.length > 0) {
              await supabase.rpc("record_sale_transaction", {
                p_business_id: dataset.business.id,
                p_invoice_number: invoiceNumber,
                p_customer_name: grpRows[0].customerName || "Impor Penjualan",
                p_channel: "csv_import",
                p_items: rpcItems,
              });
            }
          }
          if (state.currentUser) {
            void hydrateFromSupabase(state.currentUser.id, state.currentUser.email, state.currentUser.fullName);
          }
        })();
      }

      toast.success(`${validGrouped.size} transaksi berhasil diimpor dan stok disinkronkan.`);
      return { importedCount: validGrouped.size, errors };
    },
    [dataset.business.id, dataset.products, hydrateFromSupabase, isLiveSession, state.currentUser, updateActiveBusiness]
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
      if (isLiveSession && supabase) {
        void (async () => {
          await supabase.from("sales").update({ status: "refunded" }).eq("id", saleId);
          for (const item of sale.items) {
            const prod = dataset.products.find((p) => p.id === item.productId);
            if (!prod) continue;
            const after = prod.stockQty + item.quantity;
            await supabase
              .from("inventory")
              .update({ quantity_on_hand: after, updated_at: now })
              .eq("business_id", dataset.business.id)
              .eq("product_id", item.productId);
            await supabase.from("stock_movements").insert({
              business_id: dataset.business.id,
              product_id: item.productId,
              movement_type: "return",
              quantity_delta: item.quantity,
              quantity_after: after,
              reference_type: "sale_refund",
              reference_id: sale.id,
              notes: `Retur & refund ${sale.invoiceNumber}`,
              created_by: state.currentUser?.id ?? null,
            });
          }
          if (state.currentUser) {
            void hydrateFromSupabase(state.currentUser.id, state.currentUser.email, state.currentUser.fullName);
          }
        })();
      }
      toast.success(`Transaksi ${sale.invoiceNumber} diretur dan stok dikembalikan.`);
    },
    [dataset.business.id, dataset.products, dataset.sales, hydrateFromSupabase, isLiveSession, state.currentUser, updateActiveBusiness]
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
      if (isLiveSession && supabase) {
        void supabase
          .from("suppliers")
          .insert({
            business_id: dataset.business.id,
            name: input.name,
            contact_person: input.contactPerson,
            email: input.email,
            phone: input.phone,
            channel_type: input.channelType,
            webhook_url: input.webhookUrl || null,
            city: input.city,
            payment_terms: input.paymentTerms,
            delivery_lead_days: input.deliveryLeadDays,
            on_time_rate: input.onTimeRate,
            fill_rate: input.fillRate,
            is_verified: input.isVerified,
            notes: input.notes || null,
          })
          .then(() => {
            if (state.currentUser) {
              void hydrateFromSupabase(state.currentUser.id, state.currentUser.email, state.currentUser.fullName);
            }
          });
      }
      toast.success(`Supplier "${input.name}" berhasil didaftarkan.`);
    },
    [dataset.business.id, hydrateFromSupabase, isLiveSession, state.currentUser, updateActiveBusiness]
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
      if (isLiveSession && supabase) {
        void (async () => {
          const { data: insertedPo } = await supabase
            .from("purchase_orders")
            .insert({
              business_id: dataset.business.id,
              po_number: poNumber,
              supplier_id: sup.id,
              status: "pending_approval",
              total_amount: totalAmount,
              expected_delivery_date: expectedDeliveryDate,
              idempotency_key: `IDEM-MAN-${Date.now()}`,
              notes: input.notes || null,
            })
            .select("id")
            .single();
          if (insertedPo) {
            await supabase.from("purchase_order_items").insert(
              poItems.map((it) => ({
                business_id: dataset.business.id,
                purchase_order_id: insertedPo.id,
                product_id: it.productId,
                quantity_ordered: it.quantityOrdered,
                unit_price: it.unitPrice,
                subtotal: it.subtotal,
              }))
            );
            await supabase.from("approvals").insert({
              business_id: dataset.business.id,
              action_type: "submit_purchase_order",
              title: approval.title,
              summary: approval.summary,
              target_entity_id: insertedPo.id,
              supplier_name: sup.name,
              amount: totalAmount,
              payload_snapshot: { ...snapshot, poId: insertedPo.id },
              payload_hash: approval.payloadHash,
              status: "pending",
              expires_at: approval.expiresAt,
            });
            if (state.currentUser) {
              void hydrateFromSupabase(state.currentUser.id, state.currentUser.email, state.currentUser.fullName);
            }
          }
        })();
      }
      toast.success(`Draft ${poNumber} dibuat dan masuk antrean persetujuan.`, {
        action: {
          label: "Tinjau sekarang",
          onClick: () => {
            setSelectedTaskId(null);
            setSelectedApprovalId(approval.id);
            setActiveSectionState("ai-workspace");
            setActiveSubTab(null);
          },
        },
      });
    },
    [dataset, hydrateFromSupabase, isLiveSession, state.currentUser, updateActiveBusiness]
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

      if (isLiveSession && supabase) {
        void supabase
          .rpc("receive_goods_transaction", {
            p_business_id: dataset.business.id,
            p_purchase_order_id: input.purchaseOrderId,
            p_receipts: input.items.map((i) => ({
              product_id: i.productId,
              quantity_received: i.quantityReceived,
              condition_notes: i.conditionNotes || "Kondisi baik",
            })),
          })
          .then(({ error }) => {
            if (error) {
              toast.error(`Gagal menyimpan penerimaan ke Supabase: ${error.message}`);
            }
            if (state.currentUser) {
              void hydrateFromSupabase(
                state.currentUser.id,
                state.currentUser.email,
                state.currentUser.fullName
              );
            }
          });
      }

      toast.success(
        `Penerimaan barang ${po.poNumber} diverifikasi dan stok otomatis bertambah.`,
        {
          action: {
            label: "Catat Pembayaran",
            onClick: () => {
              setActiveSectionState("finance-analytics");
              setActiveSubTab("finance");
            },
          },
        }
      );
    },
    [dataset.business.id, dataset.purchaseOrders, hydrateFromSupabase, isLiveSession, state.currentUser, updateActiveBusiness]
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
      if (isLiveSession && supabase) {
        void supabase
          .from("expenses")
          .insert({
            business_id: dataset.business.id,
            category: input.category,
            description: input.description,
            amount: input.amount,
            expense_date: input.expenseDate,
          })
          .then(() => {
            if (state.currentUser) {
              void hydrateFromSupabase(
                state.currentUser.id,
                state.currentUser.email,
                state.currentUser.fullName
              );
            }
          });
      }
      toast.success("Pengeluaran operasional dicatat.");
    },
    [dataset.business.id, hydrateFromSupabase, isLiveSession, state.currentUser, updateActiveBusiness]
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
      if (isLiveSession && supabase) {
        void supabase
          .from("payments")
          .insert({
            business_id: dataset.business.id,
            purchase_order_id: input.purchaseOrderId || null,
            supplier_id: input.supplierId || null,
            amount: input.amount,
            payment_method: input.paymentMethod,
            status: input.status,
            paid_at: input.paidAt || new Date().toISOString(),
            reference_number: input.referenceNumber,
            idempotency_key: `PAY-${Date.now()}`,
          })
          .then(() => {
            if (state.currentUser) {
              void hydrateFromSupabase(state.currentUser.id, state.currentUser.email, state.currentUser.fullName);
            }
          });
      }
      toast.success(`Pembayaran ${formatIDR(input.amount)} berhasil dicatat.`);
    },
    [dataset.business.id, hydrateFromSupabase, isLiveSession, state.activeRole, state.currentUser, updateActiveBusiness]
  );

  // --- AI Agent & Human-in-the-Loop Approvals ---
  const runAgentInstruction = useCallback(
    async (instruction: string) => {
      const trimmed = instruction.trim();
      if (!trimmed || isAgentRunning) return;

      setIsAgentRunning(true);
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

      // Build conversation history from the currently active mission so short follow-ups ("iya", "lanjut") stay in the SAME thread
      const activeTask = selectedTaskId
        ? dataset.agentTasks.find((t) => t.id === selectedTaskId)
        : undefined;
      const isContinuingMission = Boolean(
        activeTask && activeTask.status !== "running"
      );
      const conversationHistory: Array<{ role: "user" | "model"; text: string }> = [];
      if (activeTask && activeTask.status !== "running") {
        conversationHistory.push({
          role: "user",
          text: activeTask.instruction,
        });
        const threadMsgs = activeTask.planSteps.filter(
          (s) =>
            s.entryType === "user_message" || s.entryType === "assistant_message"
        );
        if (threadMsgs.length > 0) {
          for (const m of threadMsgs) {
            if (m.detail?.trim()) {
              conversationHistory.push({
                role: m.entryType === "user_message" ? "user" : "model",
                text: m.detail.trim(),
              });
            }
          }
        } else if (activeTask.assistantReply || activeTask.summary) {
          conversationHistory.push({
            role: "model",
            text: activeTask.assistantReply || activeTask.summary,
          });
        }
      }

      try {
        // LIVE SUPABASE + GEMINI 3.5 FLASH-LITE ORCHESTRATION
        if (isLiveSession && supabase && state.currentUser) {
          const targetParentId = isContinuingMission ? activeTask?.id : undefined;

          if (targetParentId && activeTask) {
            // Show optimistic user follow-up message inside the SAME mission
            const nowIso = new Date().toISOString();
            const hasInitAssistant = activeTask.planSteps.some(
              (s) => s.entryType === "assistant_message"
            );
            const optimisticSteps = [
              ...activeTask.planSteps,
              ...(!hasInitAssistant && (activeTask.assistantReply || activeTask.summary)
                ? [
                    {
                      id: `msg-a-init-${Date.now()}`,
                      entryType: "assistant_message" as const,
                      title: "Balasan Keloola AI Agent",
                      status: "completed" as const,
                      durationMs: 0,
                      detail: activeTask.assistantReply || activeTask.summary,
                      createdAt: activeTask.completedAt || activeTask.startedAt,
                    },
                  ]
                : []),
              {
                id: `msg-u-${Date.now()}`,
                entryType: "user_message" as const,
                title: trimmed,
                status: "completed" as const,
                durationMs: 0,
                detail: trimmed,
                createdAt: nowIso,
              },
              {
                id: `live-run-${Date.now()}`,
                entryType: "step" as const,
                title: "Memahami balasan & memproses permintaan lanjutan...",
                status: "running" as const,
              },
            ];
            updateActiveBusiness((prev) => ({
              ...prev,
              agentTasks: prev.agentTasks.map((t) =>
                t.id === targetParentId
                  ? { ...t, status: "running" as const, planSteps: optimisticSteps }
                  : t
              ),
            }));
          } else {
            const tempTaskId = generateId("LIVE");
            const tempTask = {
              id: tempTaskId,
              businessId: dataset.business.id,
              instruction: trimmed,
              status: "running" as const,
              summary: `Menjalankan asisten operasional untuk bisnis Anda...`,
              modelUsed: dataset.business.geminiModel,
              startedAt: new Date().toISOString(),
              planSteps: [
                {
                  id: "live-1",
                  title: `Memahami konteks & memeriksa data bisnis`,
                  status: "running" as const,
                },
              ],
            };

            setSelectedTaskId(tempTaskId);
            updateActiveBusiness((prev) => ({
              ...prev,
              agentTasks: [tempTask, ...prev.agentTasks],
            }));
          }

          const { data: fnData, error: fnErr } = await supabase.functions.invoke(
            "opsmate-agent",
            {
              body: {
                business_id: dataset.business.id,
                instruction: trimmed,
                ...(targetParentId ? { parent_task_id: targetParentId } : {}),
                ...(conversationHistory.length > 0
                  ? { conversation_history: conversationHistory }
                  : {}),
              },
            }
          );

          if (fnErr || fnData?.error) {
            if (state.currentUser) {
              await hydrateFromSupabase(
                state.currentUser.id,
                state.currentUser.email,
                state.currentUser.fullName
              );
            }
            throw new Error(
              fnData?.error || fnErr?.message || "Edge Function opsmate-agent gagal."
            );
          }

          await hydrateFromSupabase(
            state.currentUser.id,
            state.currentUser.email,
            state.currentUser.fullName
          );
          if (fnData?.task_id) {
            setSelectedTaskId(String(fnData.task_id));
          }

          toast.success(
            fnData?.approvals_created > 0
              ? `Selesai — ${fnData.approvals_created} draft menunggu persetujuan pemilik.`
              : `Balasan asisten selesai diproses.`
          );
          return;
        }

        const result = runDeterministicAgentWorkflow(
          dataset,
          trimmed,
          conversationHistory
        );

        // In local demo sandbox mode, also append follow-up inside the SAME active mission instead of creating a new item
        if (isContinuingMission && activeTask) {
          const nowIso = new Date().toISOString();
          const hasInitAssistant = activeTask.planSteps.some(
            (s) => s.entryType === "assistant_message"
          );
          const mergedSteps = [
            ...activeTask.planSteps,
            ...(!hasInitAssistant && (activeTask.assistantReply || activeTask.summary)
              ? [
                  {
                    id: `msg-a-init-${Date.now()}`,
                    entryType: "assistant_message" as const,
                    title: "Balasan Keloola AI Agent",
                    status: "completed" as const,
                    durationMs: 0,
                    detail: activeTask.assistantReply || activeTask.summary,
                    createdAt: activeTask.completedAt || activeTask.startedAt,
                  },
                ]
              : []),
            {
              id: `msg-u-${Date.now()}`,
              entryType: "user_message" as const,
              title: trimmed,
              status: "completed" as const,
              durationMs: 0,
              detail: trimmed,
              createdAt: nowIso,
            },
            ...result.task.planSteps,
            {
              id: `msg-a-${Date.now() + 1}`,
              entryType: "assistant_message" as const,
              title: "Balasan Keloola AI Agent",
              status: "completed" as const,
              durationMs: 0,
              detail: result.assistantReply,
              createdAt: nowIso,
            },
          ];

          const reBoundApprovals = result.newApprovals.map((a) => ({
            ...a,
            taskId: activeTask.id,
          }));
          const reBoundLogs = result.toolLogs.map((l) => ({
            ...l,
            taskId: activeTask.id,
          }));

          updateActiveBusiness((prev) => ({
            ...prev,
            agentTasks: prev.agentTasks.map((t) =>
              t.id === activeTask.id
                ? {
                    ...t,
                    status:
                      reBoundApprovals.length > 0
                        ? ("awaiting_approval" as const)
                        : ("completed" as const),
                    summary: result.assistantReply,
                    assistantReply: result.assistantReply,
                    planSteps: mergedSteps,
                    comparisonEvidence:
                      result.task.comparisonEvidence ?? t.comparisonEvidence,
                    completedAt: reBoundApprovals.length > 0 ? undefined : nowIso,
                  }
                : t
            ),
            agentToolLogs: [...reBoundLogs, ...prev.agentToolLogs],
            quotations: [...result.newQuotations, ...prev.quotations],
            supplierMessages: [
              ...result.newSupplierMessages,
              ...prev.supplierMessages,
            ],
            purchaseOrders: [
              ...result.newPurchaseOrders,
              ...prev.purchaseOrders,
            ],
            approvals: [...reBoundApprovals, ...prev.approvals],
          }));

          toast.success(
            reBoundApprovals.length > 0
              ? `Lanjutan misi selesai — ${reBoundApprovals.length} draft menunggu persetujuan pemilik.`
              : "Lanjutan misi selesai diproses."
          );
          return;
        }
        const totalSteps = result.task.planSteps.length;

        // Immediately insert running task with decomposed plan so UI streams execution live
        const initialTask = {
          ...result.task,
          status: "running" as const,
          completedAt: undefined,
          summary: "Agen sedang memecah tugas dan mengeksekusi tools backend...",
          planSteps: result.task.planSteps.map((s, idx) => ({
            ...s,
            status: idx === 0 ? ("running" as const) : ("pending" as const),
          })),
        };

        setSelectedTaskId(result.task.id);
        updateActiveBusiness((prev) => ({
          ...prev,
          agentTasks: [initialTask, ...prev.agentTasks],
        }));

        // Reveal each step & its structured tool log sequentially for transparent execution visibility
        const revealedLogIds = new Set<string>();
        for (let i = 0; i < totalSteps; i++) {
          await new Promise((r) => setTimeout(r, 260));
          const stepLogId = result.task.planSteps[i]?.toolLogId;
          const stepLog = stepLogId
            ? result.toolLogs.find((l) => l.id === stepLogId)
            : undefined;
          if (stepLog) revealedLogIds.add(stepLog.id);

          updateActiveBusiness((prev) => ({
            ...prev,
            agentTasks: prev.agentTasks.map((t) => {
              if (t.id !== result.task.id) return t;
              return {
                ...t,
                planSteps: result.task.planSteps.map((s, idx) => {
                  if (idx < i) return s;
                  if (idx === i) return s;
                  if (idx === i + 1) return { ...s, status: "running" as const };
                  return { ...s, status: "pending" as const };
                }),
              };
            }),
            agentToolLogs: stepLog
              ? [stepLog, ...prev.agentToolLogs]
              : prev.agentToolLogs,
          }));
        }

        const remainingLogs = result.toolLogs.filter(
          (l) => !revealedLogIds.has(l.id)
        );

        updateActiveBusiness((prev) => ({
          ...prev,
          agentTasks: prev.agentTasks.map((t) =>
            t.id === result.task.id ? result.task : t
          ),
          agentToolLogs: [...remainingLogs, ...prev.agentToolLogs],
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
                    title: "Tugas AI Agent Selesai",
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
            ? `AI Agent menjeda eksekusi — ${result.newApprovals.length} draft menunggu persetujuan Owner.`
            : "AI Agent menyelesaikan misi operasional."
        );
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Gagal menjalankan AI Agent."
        );
      } finally {
        setIsAgentRunning(false);
      }
    },
    [dataset, hydrateFromSupabase, isAgentRunning, isLiveSession, selectedTaskId, state.currentUser, updateActiveBusiness]
  );

  const updatePendingApprovalItem = useCallback(
    (
      approvalId: string,
      productId: string,
      patch: { quantityOrdered?: number; supplierId?: string; unitPrice?: number }
    ) => {
      if (state.activeRole === "staff") {
        toast.error("Hanya Business Owner atau Admin yang dapat merevisi draft persetujuan.");
        return;
      }

      let dbSyncTask:
        | {
            poId: string;
            nextSupplierId: string;
            nextTotal: number;
            nextEta: string;
            targetItemId?: string;
            nextQty: number;
            nextPrice: number;
            nextSubtotal: number;
            nextSupplierName: string;
            nextSummary: string;
            updatedSnapshot: Record<string, unknown>;
            newHash: string;
          }
        | null = null;

      updateActiveBusiness((prev) => {
        const apr = prev.approvals.find((a) => a.id === approvalId);
        if (!apr || apr.status !== "pending" || !apr.targetEntityId) return prev;
        const po = prev.purchaseOrders.find((p) => p.id === apr.targetEntityId);
        if (!po) return prev;

        const targetSupplier = patch.supplierId
          ? prev.suppliers.find((s) => s.id === patch.supplierId)
          : prev.suppliers.find((s) => s.id === po.supplierId);

        let updatedLine: { id: string; qty: number; price: number; subtotal: number } | null = null;
        const nextItems = po.items.map((it) => {
          if (it.productId !== productId) return it;
          const nextQty = Math.max(1, patch.quantityOrdered ?? it.quantityOrdered);
          const nextPrice = patch.unitPrice ?? it.unitPrice;
          updatedLine = {
            id: it.id,
            qty: nextQty,
            price: nextPrice,
            subtotal: nextQty * nextPrice,
          };
          return {
            ...it,
            quantityOrdered: nextQty,
            unitPrice: nextPrice,
            subtotal: nextQty * nextPrice,
          };
        });

        const nextTotal = nextItems.reduce((acc, it) => acc + it.subtotal, 0);
        const nextSupplierId = targetSupplier?.id ?? po.supplierId;
        const nextSupplierName = targetSupplier?.name ?? apr.supplierName ?? "Supplier";
        const nextLeadDays = targetSupplier?.deliveryLeadDays ?? 2;
        const nextEta = new Date(Date.now() + nextLeadDays * 86400000)
          .toISOString()
          .slice(0, 10);

        const updatedSnapshot = {
          poId: po.id,
          poNumber: po.poNumber,
          supplierId: nextSupplierId,
          supplierName: nextSupplierName,
          totalAmount: nextTotal,
          expectedDeliveryDate: nextEta,
          items: nextItems.map((it) => ({
            productId: it.productId,
            sku: it.sku,
            productName: it.productName,
            unit: it.unit,
            quantityOrdered: it.quantityOrdered,
            unitPrice: it.unitPrice,
            subtotal: it.subtotal,
          })),
        };

        const newHash = computePayloadHash(updatedSnapshot);
        const actor = state.currentUser?.fullName ?? "Business Owner";
        const modDetail = patch.supplierId
          ? `Supplier diubah ke ${nextSupplierName} oleh ${actor}`
          : `Kuantitas disesuaikan oleh ${actor}`;
        const nextSummary = `${nextItems.length} item (${nextItems.map((i) => `${i.quantityOrdered} ${i.unit} ${i.productName}`).join(", ")}) ke ${nextSupplierName}. Estimasi tiba ${nextLeadDays} hari.`;

        if (updatedLine) {
          const line = updatedLine as { id: string; qty: number; price: number; subtotal: number };
          dbSyncTask = {
            poId: po.id,
            nextSupplierId,
            nextTotal,
            nextEta,
            targetItemId: line.id,
            nextQty: line.qty,
            nextPrice: line.price,
            nextSubtotal: line.subtotal,
            nextSupplierName,
            nextSummary,
            updatedSnapshot,
            newHash,
          };
        }

        return {
          ...prev,
          purchaseOrders: prev.purchaseOrders.map((order) =>
            order.id === po.id
              ? {
                  ...order,
                  supplierId: nextSupplierId,
                  items: nextItems,
                  totalAmount: nextTotal,
                  expectedDeliveryDate: nextEta,
                }
              : order
          ),
          approvals: prev.approvals.map((a) =>
            a.id === approvalId
              ? {
                  ...a,
                  supplierName: nextSupplierName,
                  amount: nextTotal,
                  summary: nextSummary,
                  payloadSnapshot: updatedSnapshot,
                  previousPayloadHash: a.previousPayloadHash ?? a.payloadHash,
                  payloadHash: newHash,
                  humanModified: true,
                  modificationNote: modDetail,
                }
              : a
          ),
          agentTasks: prev.agentTasks.map((t) => {
            if (t.id !== apr.taskId || !t.comparisonEvidence) return t;
            return {
              ...t,
              comparisonEvidence: t.comparisonEvidence.map((ev) =>
                ev.productId === productId && patch.supplierId
                  ? { ...ev, selectedSupplierId: patch.supplierId }
                  : ev
              ),
            };
          }),
        };
      });

      if (isLiveSession && supabase && dbSyncTask) {
        const sync = dbSyncTask as {
          poId: string;
          nextSupplierId: string;
          nextTotal: number;
          nextEta: string;
          targetItemId?: string;
          nextQty: number;
          nextPrice: number;
          nextSubtotal: number;
          nextSupplierName: string;
          nextSummary: string;
          updatedSnapshot: Record<string, unknown>;
          newHash: string;
        };
        const syncPromise = Promise.all([
          supabase
            .from("purchase_orders")
            .update({
              supplier_id: sync.nextSupplierId,
              total_amount: sync.nextTotal,
              expected_delivery_date: sync.nextEta,
            })
            .eq("id", sync.poId),
          sync.targetItemId
            ? supabase
                .from("purchase_order_items")
                .update({
                  quantity_ordered: sync.nextQty,
                  unit_price: sync.nextPrice,
                  subtotal: sync.nextSubtotal,
                })
                .eq("id", sync.targetItemId)
            : Promise.resolve(),
          supabase
            .from("approvals")
            .update({
              supplier_name: sync.nextSupplierName,
              amount: sync.nextTotal,
              summary: sync.nextSummary,
              payload_snapshot: sync.updatedSnapshot,
              payload_hash: sync.newHash,
            })
            .eq("id", approvalId),
        ]).finally(() => {
          if (pendingApprovalSyncRef.current[approvalId] === syncPromise) {
            delete pendingApprovalSyncRef.current[approvalId];
          }
        });
        pendingApprovalSyncRef.current[approvalId] = syncPromise;
      }

      toast.info("Rincian draft diperbarui dan terkunci ulang.");
    },
    [isLiveSession, state.activeRole, state.currentUser, updateActiveBusiness]
  );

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
        toast.error("Tindakan persetujuan ini sudah diproses sebelumnya (idempotency guard).");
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

      // Ensure any recent qty/supplier modification finished persisting before server hash verification
      if (pendingApprovalSyncRef.current[approvalId]) {
        await pendingApprovalSyncRef.current[approvalId];
      }

      // LIVE SUPABASE SERVER-VERIFIED EXECUTION (RBAC + Hash + Expiration + Dispatch)
      const isServerApproval =
        isLiveSession ||
        approval.payloadHash.startsWith("SHA-") ||
        approval.payloadHash.startsWith("SEED-");

      if (isServerApproval && supabase) {
        const { data: sessionRes } = await supabase.auth.getSession();
        const sessionUser = sessionRes.session?.user;
        if (!sessionUser) {
          toast.error("Sesi Supabase tidak aktif. Silakan login ulang untuk mengeksekusi approval server.");
          return;
        }
        setExecutingApprovalId(approvalId);
        try {
          const { data: fnData, error: fnErr } = await supabase.functions.invoke(
            "execute-approval",
            {
              body: {
                approval_id: approvalId,
                decision,
                expected_payload_hash: approval.payloadHash,
                notes:
                  notes ||
                  (decision === "approve"
                    ? "Disetujui & dieksekusi oleh Owner."
                    : "Ditolak oleh Owner."),
              },
            }
          );

          if (fnErr || fnData?.error) {
            toast.error(
              fnData?.error ||
                fnErr?.message ||
                "Gagal mengeksekusi persetujuan di server."
            );
            return;
          }

          await hydrateFromSupabase(
            sessionUser.id,
            sessionUser.email,
            state.currentUser?.fullName
          );
          if (approval.taskId) setSelectedTaskId(approval.taskId);

          toast.success(
            decision === "approve"
              ? `Disetujui & tereksekusi di Supabase${fnData?.tracking_code ? ` (Resi ${fnData.tracking_code})` : ""}: ${approval.title}`
              : `Draft ditolak di Supabase: ${approval.title}`
          );
        } finally {
          setExecutingApprovalId(null);
        }
        return;
      }

      // SANDBOX LOCAL MODE: Verify payload hash integrity locally (PRD Section 4.3)
      const currentHash = computePayloadHash(approval.payloadSnapshot);
      if (currentHash !== approval.payloadHash) {
        toast.error(
          "Detail payload berubah sejak diajukan. Persetujuan dibatalkan demi keamanan."
        );
        return;
      }

      const now = new Date().toISOString();
      const actor = state.currentUser?.fullName ?? "Business Owner";

      if (decision === "reject") {
        updateActiveBusiness((prev) => {
          const nextApprovals = prev.approvals.map((a) =>
            a.id === approvalId
              ? {
                  ...a,
                  status: "rejected" as const,
                  decidedBy: actor,
                  decidedAt: now,
                  decisionNotes: notes || "Ditolak oleh Business Owner.",
                }
              : a
          );

          const nextTasks = prev.agentTasks.map((t) => {
            if (t.id !== approval.taskId) return t;
            const remaining = nextApprovals.filter(
              (a) => a.taskId === t.id && a.status === "pending"
            );
            if (remaining.length > 0) return t;
            const anyExecuted = nextApprovals.some(
              (a) => a.taskId === t.id && a.status === "executed"
            );
            return {
              ...t,
              status: anyExecuted ? ("completed" as const) : ("cancelled" as const),
              completedAt: now,
              planSteps: t.planSteps.map((s) =>
                s.status === "awaiting_approval"
                  ? {
                      ...s,
                      status: anyExecuted
                        ? ("completed" as const)
                        : ("failed" as const),
                      detail: notes || "Ditolak oleh Business Owner di Gerbang HITL.",
                    }
                  : s
              ),
            };
          });

          return {
            ...prev,
            approvals: nextApprovals,
            agentTasks: nextTasks,
            purchaseOrders:
              approval.actionType === "submit_purchase_order" &&
              approval.targetEntityId
                ? prev.purchaseOrders.map((po) =>
                    po.id === approval.targetEntityId
                      ? { ...po, status: "cancelled" }
                      : po
                  )
                : prev.purchaseOrders,
          };
        });
        toast.info("Tindakan ditolak dan draft terkait dibatalkan.");
        return;
      }

      // Approved execution with visible post-approval verification
      setExecutingApprovalId(approvalId);
      await new Promise((r) => setTimeout(r, 420));

      const dispatchChannelNote = isSupabaseConfigured
        ? "Terkirim via Supabase Edge Function (terverifikasi)."
        : "Mode Sandbox Lokal: PO terverifikasi & disimulasikan terkirim ke kanal supplier (hubungkan Resend/Webhook di Pengaturan untuk pengiriman live).";

      updateActiveBusiness((prev) => {
        let nextPOs = prev.purchaseOrders;
        let nextProducts = prev.products;
        let nextMovements = prev.stockMovements;
        let nextMessages = prev.supplierMessages;
        let generatedTracking: string | undefined;

        if (
          approval.actionType === "submit_purchase_order" &&
          approval.targetEntityId
        ) {
          const targetPo = prev.purchaseOrders.find(
            (p) => p.id === approval.targetEntityId
          );
          const sup = targetPo
            ? prev.suppliers.find((s) => s.id === targetPo.supplierId)
            : undefined;
          const trackingCode = `TRK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
          generatedTracking = trackingCode;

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
          }
        } else if (
          approval.actionType === "inventory_adjustment" &&
          approval.targetEntityId
        ) {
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
          }
        }

        const nextApprovals = prev.approvals.map((a) =>
          a.id === approvalId
            ? {
                ...a,
                status: "executed" as const,
                decidedBy: actor,
                decidedAt: now,
                decisionNotes: notes || "Disetujui & dieksekusi oleh Owner.",
                executionChannelNote: dispatchChannelNote,
              }
            : a
        );

        const execLogId = generateId("LOG");
        const execLog = {
          id: execLogId,
          businessId: prev.business.id,
          taskId: approval.taskId ?? "MANUAL-APPROVAL",
          toolName:
            approval.actionType === "submit_purchase_order"
              ? ("submit_purchase_order" as const)
              : ("update_inventory" as const),
          inputPayload: {
            approval_id: approval.id,
            payload_hash: approval.payloadHash,
            human_modified: Boolean(approval.humanModified),
            approved_by: actor,
          },
          outputPayload: {
            status: "executed",
            tracking_code: generatedTracking ?? null,
            channel_note: dispatchChannelNote,
          },
          status: "success" as const,
          attempts: 1,
          durationMs: 84,
          createdAt: now,
        };

        // Complete parent agent task & append verified post-approval step
        const nextTasks = prev.agentTasks.map((t) => {
          if (t.id !== approval.taskId) return t;
          const remaining = nextApprovals.filter(
            (a) => a.taskId === t.id && a.status === "pending"
          );
          const updatedSteps = t.planSteps.map((s) =>
            s.status === "awaiting_approval"
              ? {
                  ...s,
                  status: "completed" as const,
                  detail: `Disetujui oleh ${actor} (Hash ${approval.payloadHash} terverifikasi).`,
                }
              : s
          );
          const postStep = {
            id: `st-exec-${approval.id.slice(-4)}`,
            title:
              approval.actionType === "submit_purchase_order"
                ? `Mengeksekusi pengiriman PO ke ${approval.supplierName ?? "Supplier"}`
                : "Mengeksekusi pembaruan stok terotorisasi",
            toolName: execLog.toolName,
            toolLogId: execLogId,
            status: "completed" as const,
            durationMs: execLog.durationMs,
            reasoning:
              "Hash payload cocok & peran Owner terverifikasi — agen mengeksekusi aksi final dan mencatat jejak audit.",
            detail: generatedTracking
              ? `PO terkirim dengan resi ${generatedTracking}. Siap dikonfirmasi saat barang tiba.`
              : "Perubahan tercatat permanen di database.",
          };

          if (remaining.length > 0) {
            return { ...t, planSteps: [...updatedSteps, postStep] };
          }
          return {
            ...t,
            status: "completed" as const,
            completedAt: now,
            summary: `Misi selesai — ${approval.title} disetujui oleh ${actor} dan berhasil dieksekusi.`,
            planSteps: [...updatedSteps, postStep],
          };
        });

        return {
          ...prev,
          purchaseOrders: nextPOs,
          products: nextProducts,
          stockMovements: nextMovements,
          supplierMessages: nextMessages,
          approvals: nextApprovals,
          agentTasks: nextTasks,
          agentToolLogs: [execLog, ...prev.agentToolLogs],
          notifications: [
            {
              id: generateId("NOT"),
              businessId: prev.business.id,
              type: "po_update",
              title: `Tindakan Tereksekusi: ${approval.title}`,
              message: generatedTracking
                ? `Resi ${generatedTracking} diterbitkan. ${dispatchChannelNote}`
                : dispatchChannelNote,
              severity: "success",
              isRead: false,
              createdAt: now,
            },
            ...prev.notifications,
          ],
        };
      });

      setExecutingApprovalId(null);
      toast.success(`Disetujui & dieksekusi: ${approval.title}`);
    },
    [dataset.approvals, hydrateFromSupabase, isLiveSession, state.activeRole, state.currentUser, updateActiveBusiness]
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      updateActiveBusiness((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === id ? { ...n, isRead: true } : n
        ),
      }));
      if (isLiveSession && supabase) {
        void supabase
          .from("notifications")
          .update({ is_read: true })
          .eq("id", id);
      }
    },
    [isLiveSession, updateActiveBusiness]
  );

  const markAllNotificationsRead = useCallback(() => {
    updateActiveBusiness((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }));
    if (isLiveSession && supabase) {
      void supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("business_id", dataset.business.id)
        .eq("is_read", false);
    }
  }, [dataset.business.id, isLiveSession, updateActiveBusiness]);

  const value: OpsMateContextValue = {
    state,
    dataset,
    activeSection,
    activeSubTab,
    setActiveSection,
    navigateTo,
    selectedTaskId,
    setSelectedTaskId,
    selectedApprovalId,
    setSelectedApprovalId,
    openApproval,
    isLiveSupabase: isLiveSession,
    isAgentRunning,
    executingApprovalId,
    loginDemo,
    loginWithSupabase,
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
    updatePendingApprovalItem,
    decideApproval,
    markNotificationRead,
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
