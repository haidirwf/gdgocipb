import { useEffect, useState } from "react";
import { ClipboardList, Truck } from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProcurementPage } from "@/pages/ProcurementPage";
import { SuppliersPage } from "@/pages/SuppliersPage";

export function SupplyChainPage() {
  const { activeSubTab, dataset } = useOpsMate();
  const [tab, setTab] = useState<string>(
    activeSubTab === "suppliers" ? "suppliers" : "orders"
  );

  useEffect(() => {
    if (activeSubTab === "suppliers" || activeSubTab === "orders") {
      setTab(activeSubTab);
    }
  }, [activeSubTab]);

  return (
    <Tabs value={tab} onValueChange={setTab} className="w-full">
      <TabsList>
        <TabsTrigger value="orders">
          <ClipboardList className="size-3.5" />
          Purchase Order & Penerimaan ({dataset.purchaseOrders.length})
        </TabsTrigger>
        <TabsTrigger value="suppliers">
          <Truck className="size-3.5" />
          Direktori Supplier & Komunikasi ({dataset.suppliers.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="orders">
        <ProcurementPage embedded />
      </TabsContent>
      <TabsContent value="suppliers">
        <SuppliersPage embedded />
      </TabsContent>
    </Tabs>
  );
}
