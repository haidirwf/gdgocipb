export type UserRole = "owner" | "admin" | "staff";
export type BusinessSegment =
  | "retail"
  | "fnb"
  | "distributor"
  | "raw_material"
  | "manufacturer";

export type NavSection =
  | "ai-workspace"
  | "overview"
  | "operations"
  | "supply-chain"
  | "finance-analytics"
  | "audit-logs"
  | "settings";

export interface Profile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
}

export interface Business {
  id: string;
  name: string;
  segment: BusinessSegment;
  currency: string;
  address: string;
  phone: string;
  email: string;
  agentAutoQuoteLimit: number;
  approvalExpiryMinutes: number;
  geminiModel: string;
  createdAt: string;
}

export interface BusinessMember {
  id: string;
  businessId: string;
  userId: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Category {
  id: string;
  businessId: string;
  name: string;
  description: string;
}

export interface Product {
  id: string;
  businessId: string;
  categoryId: string;
  sku: string;
  name: string;
  description: string;
  unit: string;
  stockQty: number;
  minStockThreshold: number;
  purchasePrice: number;
  sellingPrice: number;
  expiryDate?: string;
  primarySupplierId?: string;
  updatedAt: string;
}

export type StockMovementType =
  | "sale"
  | "purchase_receipt"
  | "adjustment"
  | "return"
  | "initial";

export interface StockMovement {
  id: string;
  businessId: string;
  productId: string;
  movementType: StockMovementType;
  quantityDelta: number;
  quantityAfter: number;
  referenceType?: string;
  referenceId?: string;
  notes: string;
  actorName: string;
  createdAt: string;
}

export interface SaleItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  subtotal: number;
}

export type SaleStatus = "completed" | "refunded" | "partially_refunded";

export interface Sale {
  id: string;
  businessId: string;
  invoiceNumber: string;
  customerName: string;
  channel: "manual" | "csv_import" | "pos";
  status: SaleStatus;
  totalRevenue: number;
  totalCogs: number;
  items: SaleItem[];
  soldAt: string;
  notes?: string;
}

export interface Supplier {
  id: string;
  businessId: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  channelType: "email" | "webhook" | "whatsapp_bridge";
  webhookUrl?: string;
  city: string;
  paymentTerms: string;
  deliveryLeadDays: number;
  onTimeRate: number;
  fillRate: number;
  isVerified: boolean;
  notes?: string;
}

export interface SupplierProduct {
  id: string;
  businessId: string;
  supplierId: string;
  productId: string;
  unitPrice: number;
  minOrderQty: number;
  leadTimeDays: number;
  isAvailable: boolean;
}

export interface SupplierMessage {
  id: string;
  businessId: string;
  supplierId: string;
  direction: "outbound" | "inbound";
  channel: "email" | "webhook" | "whatsapp_bridge";
  subject: string;
  body: string;
  deliveryStatus: "sent_simulated" | "sent_verified" | "received" | "failed";
  createdAt: string;
}

export type QuotationStatus =
  | "requested"
  | "received"
  | "selected"
  | "rejected"
  | "expired";

export interface Quotation {
  id: string;
  businessId: string;
  supplierId: string;
  productId: string;
  requestedQty: number;
  quotedUnitPrice: number;
  deliveryDays: number;
  validUntil: string;
  status: QuotationStatus;
  channelReference: string;
  notes?: string;
  createdAt: string;
}

export type PurchaseOrderStatus =
  | "draft"
  | "pending_approval"
  | "approved"
  | "submitted"
  | "partially_received"
  | "received"
  | "cancelled"
  | "delivery_failed";

export interface PurchaseOrderItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  unit: string;
  quantityOrdered: number;
  quantityReceived: number;
  unitPrice: number;
  subtotal: number;
}

export interface PurchaseOrder {
  id: string;
  businessId: string;
  poNumber: string;
  supplierId: string;
  status: PurchaseOrderStatus;
  totalAmount: number;
  items: PurchaseOrderItem[];
  expectedDeliveryDate: string;
  shipmentTrackingCode?: string;
  externalDispatchStatus?: string;
  externalDispatchId?: string;
  idempotencyKey: string;
  createdByAgentTaskId?: string;
  approvedBy?: string;
  approvedAt?: string;
  submittedAt?: string;
  notes?: string;
  createdAt: string;
}

export interface GoodsReceipt {
  id: string;
  businessId: string;
  purchaseOrderId: string;
  poNumber: string;
  productId: string;
  productName: string;
  quantityExpected: number;
  quantityReceived: number;
  discrepancyQty: number;
  conditionNotes: string;
  receivedBy: string;
  receivedAt: string;
}

export interface Expense {
  id: string;
  businessId: string;
  category: string;
  description: string;
  amount: number;
  expenseDate: string;
  referencePoId?: string;
}

export interface Payment {
  id: string;
  businessId: string;
  purchaseOrderId?: string;
  poNumber?: string;
  supplierId?: string;
  supplierName?: string;
  amount: number;
  paymentMethod: "bank_transfer" | "virtual_account" | "qris" | "cash";
  status: "pending" | "confirmed" | "failed";
  paidAt?: string;
  referenceNumber: string;
  createdAt: string;
}

export type AgentToolName =
  | "get_inventory"
  | "update_inventory"
  | "get_sales_history"
  | "calculate_demand"
  | "get_suppliers"
  | "search_suppliers"
  | "send_supplier_message"
  | "get_quotations"
  | "compare_quotations"
  | "create_purchase_order"
  | "submit_purchase_order"
  | "get_order_status"
  | "record_payment"
  | "receive_inventory"
  | "generate_financial_report";

export interface AgentPlanStep {
  id: string;
  entryType?: "step" | "user_message" | "assistant_message";
  title: string;
  toolName?: AgentToolName;
  toolLogId?: string;
  status: "pending" | "running" | "completed" | "awaiting_approval" | "failed";
  detail?: string;
  reasoning?: string;
  durationMs?: number;
  retryNote?: string;
  createdAt?: string;
}

export interface ProductComparisonEvidence {
  productId: string;
  productName: string;
  sku: string;
  unit: string;
  requiredQty: number;
  selectedSupplierId: string;
  options: SupplierComparisonOption[];
}

export interface AgentTask {
  id: string;
  businessId: string;
  instruction: string;
  category?: "procurement" | "finance" | "orders" | "stock_audit";
  status:
    | "queued"
    | "running"
    | "awaiting_approval"
    | "completed"
    | "failed"
    | "cancelled";
  planSteps: AgentPlanStep[];
  summary: string;
  assistantReply?: string;
  comparisonEvidence?: ProductComparisonEvidence[];
  errorMessage?: string;
  modelUsed: string;
  startedAt: string;
  completedAt?: string;
}

export interface AgentToolLog {
  id: string;
  businessId: string;
  taskId: string;
  toolName: AgentToolName;
  inputPayload: Record<string, unknown>;
  outputPayload: Record<string, unknown>;
  status: "success" | "error" | "blocked_for_approval" | "retried_success";
  attempts?: number;
  durationMs: number;
  errorMessage?: string;
  createdAt: string;
}

export type ApprovalActionType =
  | "submit_purchase_order"
  | "record_payment"
  | "inventory_adjustment"
  | "external_commitment"
  | "config_change";

export interface ApprovalRecord {
  id: string;
  businessId: string;
  taskId?: string;
  actionType: ApprovalActionType;
  title: string;
  summary: string;
  targetEntityId?: string;
  supplierName?: string;
  amount: number;
  payloadSnapshot: Record<string, unknown>;
  payloadHash: string;
  previousPayloadHash?: string;
  humanModified?: boolean;
  modificationNote?: string;
  status: "pending" | "approved" | "rejected" | "expired" | "executed" | "failed";
  expiresAt: string;
  decidedBy?: string;
  decidedAt?: string;
  decisionNotes?: string;
  executionChannelNote?: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  businessId: string;
  type:
    | "low_stock"
    | "approval_required"
    | "po_update"
    | "agent_completed"
    | "anomaly";
  title: string;
  message: string;
  severity: "info" | "warning" | "critical" | "success";
  isRead: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  businessId: string;
  role: "user" | "assistant";
  content: string;
  taskId?: string;
  approvalIds?: string[];
  createdAt: string;
}

export interface DemandForecastItem {
  productId: string;
  sku: string;
  productName: string;
  unit: string;
  stockQty: number;
  minStockThreshold: number;
  avgDailyDemand: number;
  demand7dAvg: number;
  demand30dAvg: number;
  projectedDemand: number;
  safetyBuffer: number;
  daysOfCover: number;
  shortageQty: number;
  recommendedOrderQty: number;
  estimatedOrderCost: number;
  status: "critical" | "low" | "healthy" | "overstock";
}

export interface FinancialSummary {
  totalRevenue: number;
  totalCogs: number;
  grossProfit: number;
  grossMarginPct: number;
  operatingExpenses: number;
  estimatedNetProfit: number;
  netMarginPct: number;
  cashInflow: number;
  cashOutflow: number;
  netCashFlow: number;
  inventoryValue: number;
  accountsPayable: number;
  paidSupplierTotal: number;
}

export interface SupplierComparisonOption {
  supplierId: string;
  supplierName: string;
  city: string;
  unitPrice: number;
  minOrderQty: number;
  orderQty: number;
  totalCost: number;
  deliveryDays: number;
  onTimeRate: number;
  fillRate: number;
  paymentTerms: string;
  score: number;
  source: "quotation" | "catalog";
  quotationId?: string;
}

export interface BusinessDataset {
  business: Business;
  members: BusinessMember[];
  categories: Category[];
  products: Product[];
  stockMovements: StockMovement[];
  sales: Sale[];
  suppliers: Supplier[];
  supplierProducts: SupplierProduct[];
  supplierMessages: SupplierMessage[];
  quotations: Quotation[];
  purchaseOrders: PurchaseOrder[];
  goodsReceipts: GoodsReceipt[];
  expenses: Expense[];
  payments: Payment[];
  agentTasks: AgentTask[];
  agentToolLogs: AgentToolLog[];
  approvals: ApprovalRecord[];
  notifications: NotificationItem[];
  chatMessages: ChatMessage[];
}

export interface AppState {
  currentUser: Profile | null;
  activeRole: UserRole;
  activeBusinessId: string;
  businesses: Record<string, BusinessDataset>;
}
