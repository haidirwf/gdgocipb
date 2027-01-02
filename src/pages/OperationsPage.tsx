import { useEffect, useState } from "react";
import { History, Package, ShoppingCart } from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InventoryPage } from "@/pages/InventoryPage";
import { SalesPage } from "@/pages/SalesPage";

type OperationsTab = "inventory" | "movements" | "sales";

export function OperationsPage() {
  const { activeSubTab, dataset } = useOpsMate();
  const [tab, setTab] = useState<OperationsTab>(() => {
    if (activeSubTab === "sales" || activeSubTab === "movements") {
      return activeSubTab;
    }
    return "inventory";
  });

  useEffect(() => {
    if (
      activeSubTab === "sales" ||
      activeSubTab === "movements" ||
      activeSubTab === "inventory"
    ) {
      setTab(activeSubTab);
    }
  }, [activeSubTab]);

  return (
    <Tabs
      value={tab}
      onValueChange={(v) => setTab(v as OperationsTab)}
      className="w-full"
    >
      <TabsList className="grid grid-cols-3 w-full sm:w-auto sm:inline-flex">
        <TabsTrigger value="inventory">
          <Package className="size-3.5 shrink-0" />
          <span className="truncate">
            <span className="sm:hidden">Stok</span>
            <span className="hidden sm:inline">Katalog &amp; Stok</span> ({dataset.products.length})
          </span>
        </TabsTrigger>
        <TabsTrigger value="movements">
          <History className="size-3.5 shrink-0" />
          <span className="truncate">
            <span className="sm:hidden">Mutasi</span>
            <span className="hidden sm:inline">Buku Besar</span> ({dataset.stockMovements.length})
          </span>
        </TabsTrigger>
        <TabsTrigger value="sales">
          <ShoppingCart className="size-3.5 shrink-0" />
          <span className="truncate">
            <span className="sm:hidden">Penjualan</span>
            <span className="hidden sm:inline">Penjualan &amp; CSV</span> ({dataset.sales.length})
          </span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="inventory">
        <InventoryPage embedded activeTab="catalog" />
      </TabsContent>
      <TabsContent value="movements">
        <InventoryPage embedded activeTab="movements" />
      </TabsContent>
      <TabsContent value="sales">
        <SalesPage embedded />
      </TabsContent>
    </Tabs>
  );
}
