import { useEffect, useState } from "react";
import { Package, ShoppingCart } from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InventoryPage } from "@/pages/InventoryPage";
import { SalesPage } from "@/pages/SalesPage";

export function OperationsPage() {
  const { activeSubTab, dataset } = useOpsMate();
  const [tab, setTab] = useState<string>(
    activeSubTab === "sales" ? "sales" : "inventory"
  );

  useEffect(() => {
    if (activeSubTab === "sales" || activeSubTab === "inventory") {
      setTab(activeSubTab);
    }
  }, [activeSubTab]);

  return (
    <Tabs value={tab} onValueChange={setTab} className="w-full">
      <TabsList>
        <TabsTrigger value="inventory">
          <Package className="size-3.5" />
          Produk & Stok ({dataset.products.length})
        </TabsTrigger>
        <TabsTrigger value="sales">
          <ShoppingCart className="size-3.5" />
          Penjualan & Impor CSV ({dataset.sales.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="inventory">
        <InventoryPage embedded />
      </TabsContent>
      <TabsContent value="sales">
        <SalesPage embedded />
      </TabsContent>
    </Tabs>
  );
}
