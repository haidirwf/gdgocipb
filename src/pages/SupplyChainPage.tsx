import { useEffect, useState } from "react";
import { ClipboardList, PackageCheck, Scale, Truck } from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProcurementPage } from "@/pages/ProcurementPage";
import { SuppliersPage } from "@/pages/SuppliersPage";

type SupplyChainTab = "orders" | "quotations" | "receipts" | "suppliers";

export function SupplyChainPage() {
  const { activeSubTab, dataset } = useOpsMate();
  const [tab, setTab] = useState<SupplyChainTab>(() => {
    if (
      activeSubTab === "suppliers" ||
      activeSubTab === "quotations" ||
      activeSubTab === "receipts"
    ) {
      return activeSubTab;
    }
    return "orders";
  });

  useEffect(() => {
    if (
      activeSubTab === "orders" ||
      activeSubTab === "quotations" ||
      activeSubTab === "receipts" ||
      activeSubTab === "suppliers"
    ) {
      setTab(activeSubTab);
    }
  }, [activeSubTab]);

  return (
    <Tabs
      value={tab}
      onValueChange={(v) => setTab(v as SupplyChainTab)}
      className="w-full"
    >
      <TabsList className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex">
        <TabsTrigger value="orders">
          <ClipboardList className="size-3.5 shrink-0" />
          <span className="truncate">
            <span className="sm:hidden">PO</span>
            <span className="hidden sm:inline">Purchase Order</span> ({dataset.purchaseOrders.length})
          </span>
        </TabsTrigger>
        <TabsTrigger value="quotations">
          <Scale className="size-3.5 shrink-0" />
          <span className="truncate">
            <span className="sm:hidden">Penawaran</span>
            <span className="hidden sm:inline">Perbandingan Penawaran</span> ({dataset.quotations.length})
          </span>
        </TabsTrigger>
        <TabsTrigger value="receipts">
          <PackageCheck className="size-3.5 shrink-0" />
          <span className="truncate">
            <span className="sm:hidden">Penerimaan</span>
            <span className="hidden sm:inline">Penerimaan Barang</span> ({dataset.goodsReceipts.length})
          </span>
        </TabsTrigger>
        <TabsTrigger value="suppliers">
          <Truck className="size-3.5 shrink-0" />
          <span className="truncate">
            <span className="sm:hidden">Supplier</span>
            <span className="hidden sm:inline">Direktori Supplier</span> ({dataset.suppliers.length})
          </span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="orders">
        <ProcurementPage embedded activeTab="orders" />
      </TabsContent>
      <TabsContent value="quotations">
        <ProcurementPage embedded activeTab="quotations" />
      </TabsContent>
      <TabsContent value="receipts">
        <ProcurementPage embedded activeTab="receipts" />
      </TabsContent>
      <TabsContent value="suppliers">
        <SuppliersPage embedded />
      </TabsContent>
    </Tabs>
  );
}
