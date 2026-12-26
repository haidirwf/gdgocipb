# PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Product:** OpsMate  
**Tagline:** Your AI Business Operations Assistant  
**Category:** Agentic AI / SME Business Operations  
**Platform:** Web Application  
**Document Version:** 1.0 — Initial Product Specification  
**Status:** Proposed MVP

---

# 1. Product Overview

## 1.1 Product Vision

OpsMate adalah platform Agentic AI yang dirancang untuk membantu usaha kecil dan menengah (SMEs) mengelola, mengotomatisasi, dan mengoptimalkan operasional bisnis sehari-hari.

Melalui AI Agent yang memahami konteks bisnis, pemilik usaha dapat memberikan instruksi menggunakan bahasa natural. Agent akan menganalisis kebutuhan, menyusun rencana, berinteraksi dengan berbagai sistem, dan menjalankan tugas operasional secara mandiri dengan tetap melibatkan persetujuan manusia untuk tindakan kritis.

OpsMate mengubah pengelolaan bisnis yang sebelumnya bergantung pada pekerjaan manual menjadi operasional yang lebih cerdas, terintegrasi, dan otomatis.

## 1.2 Problem Statement

Banyak UMKM masih mengelola operasional bisnis melalui berbagai aplikasi dan proses manual yang tidak terintegrasi.

Permasalahan utama:

1. Pengelolaan inventory membutuhkan pencatatan dan pemantauan secara manual.
2. Pemilik usaha kesulitan memperkirakan kebutuhan stok berdasarkan tren penjualan.
3. Proses mencari supplier, meminta penawaran, dan membandingkan harga memerlukan waktu.
4. Procurement masih membutuhkan banyak komunikasi dan koordinasi manual.
5. Pemantauan pengiriman dan penerimaan barang tidak terintegrasi dengan inventory.
6. Analisis penjualan dan keuangan membutuhkan pengolahan data secara terpisah.
7. Pemilik usaha harus mengerjakan terlalu banyak tugas administratif yang sebenarnya dapat diotomatisasi.

## 1.3 Proposed Solution

OpsMate menyediakan satu platform terintegrasi dengan AI Agent sebagai pusat kendali operasional bisnis.

Pengguna dapat:
- Mengelola seluruh inventory dan transaksi.
- Memantau performa bisnis.
- Mengotomatisasi proses restock.
- Menemukan dan menghubungi supplier.
- Membandingkan penawaran.
- Membuat dan mengirim purchase order.
- Memantau status pembelian dan pengiriman.
- Menganalisis kondisi keuangan dan performa bisnis.

Seluruh aktivitas dapat dilakukan melalui dashboard maupun instruksi kepada AI Agent.

# 2. Target Users

## 2.1 Primary Target

Inventory-based Small and Medium Enterprises (SMEs).

Segmen bisnis:
- Retail stores.
- Food and beverage businesses.
- Small distributors.
- Raw material suppliers.
- Small-scale manufacturers.

## 2.2 User Roles

### Business Owner / Administrator
- Mengelola profil bisnis.
- Mengelola produk dan inventory.
- Melihat transaksi dan laporan.
- Mengelola supplier.
- Memberikan instruksi kepada AI Agent.
- Menyetujui atau menolak tindakan agent.
- Mengelola pengguna dan akses.

### Staff / Operator
- Mencatat transaksi.
- Memperbarui inventory sesuai kewenangan.
- Mengonfirmasi penerimaan barang.
- Melihat informasi operasional yang diizinkan.

### AI Agent
- Membaca dan menganalisis data bisnis.
- Merencanakan pekerjaan.
- Menggunakan tools.
- Berkomunikasi dengan supplier melalui integrasi.
- Menyiapkan tindakan.
- Menjalankan tindakan yang telah disetujui.
- Memantau progres tugas.

# 3. Product Modules

## 3.1 Inventory Management

**Objective:** Menyediakan pusat pengelolaan seluruh produk, bahan baku, dan persediaan bisnis.

Functional Requirements:

- Product creation and management.
- Product categories.
- SKU and product identification.
- Product descriptions.
- Unit of measurement.
- Stock quantity.
- Minimum stock threshold.
- Purchase price.
- Selling price.
- Product expiry date (optional).
- Supplier-product relationships.
- Stock movement history.
- Inventory adjustment.
- Low-stock notifications.
- Inventory valuation.

Stock movements must be recorded for every relevant transaction, purchase receipt, adjustment, and return.

## 3.2 Sales & Transaction Management

**Objective:** Mencatat aktivitas penjualan sebagai dasar pembaruan inventory dan analisis bisnis.

Functional Requirements:

- Manual sales recording.
- CSV/Excel sales import.
- Transaction history.
- Transaction details.
- Product sales tracking.
- Automatic stock deduction.
- Revenue calculation.
- Sales summaries.
- Sales trends.
- Transaction status.
- Basic returns and refunds.

Sales data must be validated before being imported.

## 3.3 Procurement & Supplier Management

**Objective:** Mengotomatisasi proses pengadaan barang dari identifikasi kebutuhan hingga penerimaan barang.

Functional Requirements:

**Supplier Management**
- Supplier profiles.
- Contact information.
- Supplier product catalog.
- Supplier pricing.
- Minimum order quantity.
- Payment terms.
- Delivery information.
- Supplier performance history.

**Supplier Discovery**
- Search suppliers.
- Match supplier with product requirements.
- Compare supplier pricing.
- Compare delivery estimates.
- Store supplier quotations.

**Supplier Communication**
- Send supplier inquiries through supported channels.
- Receive supplier responses through integrations.
- Store communication history.
- Track quotation status.

**Purchase Order**
- Generate purchase order drafts.
- Manage order items and quantities.
- Calculate purchase totals.
- Approval workflow.
- Submit approved purchase orders.
- Purchase history.

**Order Tracking**
- Order status management.
- Shipment information.
- Delivery updates.
- Goods receiving.
- Partial delivery handling.
- Inventory synchronization.

## 3.4 Financial Management

**Objective:** Memberikan gambaran kondisi keuangan bisnis secara terintegrasi.

Functional Requirements:

- Income tracking.
- Expense tracking.
- Purchase expense recording.
- Cost of Goods Sold (COGS).
- Gross profit calculation.
- Net profit estimation.
- Profit and loss reports.
- Cash flow summaries.
- Supplier payment status.
- Financial reporting.

Financial calculations must be handled by backend business logic.

OpsMate must distinguish revenue, gross profit, net profit, and cash flow.

## 3.5 Business Intelligence & Analytics

**Objective:** Mengubah data operasional menjadi insight yang membantu pemilik mengambil keputusan.

Functional Requirements:

- Sales analytics.
- Product performance.
- Top-selling products.
- Slow-moving products.
- Demand forecasting.
- Stockout prediction.
- Overstock detection.
- Product profitability.
- Supplier performance.
- Business insights.
- Periodic reports.

Forecasting must use historical data and deterministic calculation methods. AI may interpret the results and generate recommendations.

## 3.6 OpsMate AI Agent

**Objective:** Menjadi pusat otomatisasi yang menghubungkan seluruh modul operasional.

Core capabilities:

- Natural language understanding.
- Business context awareness.
- Task planning and decomposition.
- Tool calling.
- Multi-step task execution.
- Supplier discovery.
- Supplier communication.
- Procurement automation.
- Financial analysis.
- Proactive monitoring.
- Approval management.
- Task history and memory.
- Error handling and recovery.

The AI Agent must not rely exclusively on conversational responses. It must execute real operations through backend tools.

# 4. AI Agent Architecture & Behavior

## 4.1 Agent Workflow

The agent follows this general execution lifecycle:

1. Receive user instruction.
2. Understand business context.
3. Identify required information.
4. Decompose the task into subtasks.
5. Select and execute available tools.
6. Evaluate tool responses.
7. Continue or adapt the execution plan.
8. Prepare critical actions.
9. Request human approval.
10. Execute approved actions.
11. Record results and activity logs.
12. Report completion or failure.

## 4.2 Agent Tools

Initial tool specification:

| Tool | Description |
| --- | --- |
| `get_inventory` | Retrieve inventory data |
| `update_inventory` | Update authorized inventory records |
| `get_sales_history` | Retrieve historical sales |
| `calculate_demand` | Calculate estimated demand |
| `get_suppliers` | Retrieve registered suppliers |
| `search_suppliers` | Discover potential suppliers |
| `send_supplier_message` | Send supplier communication |
| `get_quotations` | Retrieve supplier quotations |
| `compare_quotations` | Compare available offers |
| `create_purchase_order` | Create a draft PO |
| `submit_purchase_order` | Submit an approved PO |
| `get_order_status` | Retrieve order progress |
| `record_payment` | Record confirmed payment |
| `receive_inventory` | Record verified goods receipt |
| `generate_financial_report` | Generate financial reports |

All tools must validate inputs, authorization, and business rules on the backend.

## 4.3 Human-in-the-Loop

Actions are categorized according to risk.

**Automatic actions:**
- Reading business data.
- Analyzing inventory.
- Calculating demand.
- Searching suppliers.
- Requesting quotations within configured limits.
- Creating purchase order drafts.
- Generating reports.

**Approval-required actions:**
- Submitting purchase orders.
- Confirming payments.
- Making sensitive inventory adjustments.
- Sending external commitments.
- Changing important business configurations.

Approval must be bound to the exact action, amount, supplier, and order details presented to the user. Changes to those details require a new approval.

## 4.4 Agent Execution Reliability

- Tool execution logging.
- Task status tracking.
- Retry mechanism.
- Duplicate execution protection.
- Timeout handling.
- API error handling.
- Task continuation where safe.
- Approval expiration.
- User-visible execution progress.

The agent must never claim that an external action succeeded without confirmation from the relevant integration.

# 5. Primary User Journey

## 5.1 Business Setup

1. User registers.
2. User creates a business profile.
3. User adds products and categories.
4. User enters initial inventory.
5. User imports historical sales or starts recording transactions.
6. User registers suppliers.

## 5.2 Autonomous Procurement Journey

Example instruction:

"Pastikan seluruh stok bisnis gue cukup untuk operasional 10 hari ke depan. Cari supplier terbaik dan siapkan semua kebutuhan pembelian."

Execution:

1. Agent reads inventory.
2. Agent retrieves sales history.
3. Agent calculates projected demand.
4. Agent identifies stock shortages.
5. Agent calculates required replenishment quantities.
6. Agent searches registered and supported external suppliers.
7. Agent requests supplier quotations.
8. Agent compares prices, availability, and delivery estimates.
9. Agent prepares a purchase order.
10. Agent presents the procurement summary.
11. User reviews and approves.
12. Agent submits the purchase order.
13. Agent tracks available delivery updates.
14. User confirms goods receipt.
15. Inventory is updated.
16. Agent reports completion.

The system must support partial fulfillment and delivery discrepancies.

# 6. Application Structure

Main navigation:

1. Overview
2. Inventory
3. Sales
4. Procurement
5. Suppliers
6. Finance
7. Analytics
8. AI Workspace
9. Activity Logs
10. Settings

## Overview Dashboard

Dashboard components:

- Total Revenue.
- Estimated Net Profit.
- Inventory Value.
- Low Stock Items.
- Pending Purchase Orders.
- Sales Performance Chart.
- Top-Selling Products.
- Recent Transactions.
- Recent Procurement Activity.
- AI Business Insights.
- AI Task Status.

## AI Workspace

The primary interface for communicating with the agent.

Components:

- Natural language input.
- Conversation history.
- Task execution timeline.
- Tool activity indicators.
- Approval cards.
- Task result summaries.
- Error and retry notifications.

# 7. Database Requirements

Database: Supabase PostgreSQL.

Initial entities:

| Entity | Purpose |
| --- | --- |
| `profiles` | User profiles |
| `businesses` | Business accounts |
| `business_members` | User-business relationships |
| `products` | Product master data |
| `categories` | Product categories |
| `inventory` | Current stock levels |
| `stock_movements` | Inventory movement ledger |
| `sales` | Sales transactions |
| `sale_items` | Transaction details |
| `suppliers` | Supplier profiles |
| `supplier_products` | Supplier product catalog |
| `quotations` | Supplier quotations |
| `purchase_orders` | Procurement orders |
| `purchase_order_items` | Order details |
| `goods_receipts` | Goods receiving records |
| `expenses` | Business expenses |
| `payments` | Payment records |
| `agent_tasks` | Agent task records |
| `agent_tool_logs` | Tool execution history |
| `approvals` | Human approval records |
| `notifications` | System notifications |

Database principles:

- Multi-tenant business isolation.
- PostgreSQL foreign key relationships.
- Row Level Security (RLS).
- Server-side validation.
- Transaction-safe stock updates.
- Audit trail.
- Indexed query fields.
- Secure handling of credentials and secrets.

Every business-owned record must be scoped to its business.

# 8. Technical Architecture

## Frontend
- React.
- Vite.
- TypeScript.
- Tailwind CSS.
- shadcn/ui.

## Backend
- Supabase Edge Functions.
- Supabase PostgreSQL.
- Supabase Auth.
- Supabase Row Level Security.

## AI
- Google Gemini API.
- Function calling.
- Server-side agent orchestration.
- Structured tool responses.

The exact Gemini model ID, free-tier limits, and function-calling availability must be verified before implementation and kept configurable.

## Deployment
- Vercel for frontend.
- Supabase for backend and database.
- GitHub for source control.

## Architecture Principles

1. Frontend never directly accesses privileged credentials.
2. AI never executes unrestricted SQL.
3. All database operations use controlled backend functions or authorized Supabase queries.
4. Business calculations are deterministic.
5. External integrations are isolated behind backend services.
6. Critical operations require explicit approval.
7. All significant agent actions are logged.

# 9. MVP Scope & Prioritization

## Must Have

- Authentication and business setup.
- Product and inventory management.
- Sales recording.
- CSV/Excel import.
- Supplier database.
- Purchase order management.
- Basic financial calculations.
- Sales analytics.
- Demand forecasting.
- AI Agent with tool calling.
- Multi-step task planning.
- Supplier discovery through an available data source.
- At least one real supplier communication channel, if integration access is available.
- Human approval workflow.
- Purchase order execution.
- Goods receiving and stock updates.
- Agent activity logs.

## Supporting

- Supplier performance analytics.
- Proactive stock alerts.
- Business insights.
- Cash flow visualization.
- Automated reporting.
- Delivery monitoring.

## Future Development

- Multi-branch management.
- Advanced predictive analytics.
- Automatic supplier negotiations.
- Bank integrations.
- Automatic payments.
- Marketplace integrations.
- External POS integrations.
- Advanced accounting.
- Multi-agent orchestration.

# 10. Non-Functional Requirements

**Security**
- RLS for all business-owned data.
- Secure API key management.
- Role-based authorization.
- Approval verification on backend.
- Audit logs.

**Reliability**
- Idempotent critical operations.
- Safe retry behavior.
- Error reporting.
- Transaction-safe inventory updates.

**Performance**
- Responsive dashboard.
- Efficient database queries.
- Pagination for large datasets.
- Asynchronous handling for long-running agent tasks.

**Usability**
- Responsive web interface.
- Clear operational status.
- Understandable approval process.
- Natural language interaction.
- Consistent design system.

# 11. Acceptance Criteria

The MVP is considered functionally successful when:

1. Users can register and create their own business workspace.
2. Users can manage products and inventory.
3. Sales transactions correctly update stock.
4. Users can import valid CSV/Excel sales records.
5. Users can register and manage suppliers.
6. The agent can read real business data through tools.
7. The agent can plan and execute multi-step tasks.
8. Demand calculations are based on actual stored data.
9. The agent can prepare procurement recommendations.
10. The agent can create a purchase order draft.
11. Critical actions require explicit approval.
12. Approved orders can be submitted through an actual supported channel.
13. Goods receipt updates inventory correctly.
14. Agent activities are traceable through logs.
15. Different businesses cannot access each other's data.

# 12. Success Metrics

Product success will be evaluated through:

- Percentage of successful agent task executions.
- Percentage of correctly completed procurement workflows.
- Inventory update accuracy.
- Forecast calculation accuracy.
- Average time required to complete procurement tasks.
- Number of manual steps eliminated.
- Successful approval and execution rate.
- Agent tool failure rate.

# 13. Key Risks & Mitigation

| Risk | Mitigation |
| --- | --- |
| AI hallucination | Deterministic backend calculations and validated tools |
| Unauthorized transactions | Human approval and backend authorization |
| Supplier integration limitations | Start with one accessible communication channel |
| Incorrect inventory data | Stock movement ledger and receiving verification |
| Duplicate purchase orders | Idempotency keys and execution state |
| API rate limits | Retry strategy and configurable model |
| Incomplete supplier responses | Manual review and quotation status |
| Cross-business data exposure | Strict RLS and authorization tests |

# 14. Development Strategy

Development should prioritize one complete end-to-end workflow rather than implementing every module superficially.

Recommended implementation order:

**Phase 1 — Foundation**
- Project setup.
- Authentication.
- Business workspace.
- Database schema.
- RLS policies.

**Phase 2 — Core Operations**
- Inventory.
- Sales.
- Supplier database.
- Procurement.
- Goods receiving.

**Phase 3 — Agent Intelligence**
- Gemini integration.
- Tool definitions.
- Agent orchestration.
- Demand calculation.
- Task execution logs.

**Phase 4 — Autonomous Procurement**
- Supplier discovery.
- Supplier communication.
- Quotation comparison.
- Purchase order generation.
- Approval workflow.
- Order submission.

**Phase 5 — Business Intelligence**
- Sales analytics.
- Financial dashboard.
- Business insights.
- Proactive alerts.

**Phase 6 — Quality & Deployment**
- Integration testing.
- Security testing.
- Agent failure scenarios.
- UI polish.
- Deployment.
- Demo preparation.

---

# 15. Product Definition Summary

OpsMate is an Agentic AI-powered Business Operations Assistant for SMEs.

Its primary value proposition is to reduce the manual work involved in managing inventory, sales, procurement, supplier communication, and everyday business operations.

Rather than requiring business owners to manually navigate multiple systems and perform repetitive administrative tasks, OpsMate allows them to delegate operational work to an AI Agent.

The agent understands business context, plans tasks, interacts with internal and external systems, executes approved operations, and continuously reports its progress.

**Core Product Principle:**

"Don't just manage your business. Let your AI agent help run it."

---

**Document status:** Initial PRD — Ready for technical review and refinement.
