import { useEffect, useState } from "react";
import { BarChart3, Wallet } from "lucide-react";
import { useOpsMate } from "@/context/OpsMateContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AnalyticsPage } from "@/pages/AnalyticsPage";
import { FinancePage } from "@/pages/FinancePage";

export function FinanceAnalyticsPage() {
  const { activeSubTab } = useOpsMate();
  const [tab, setTab] = useState<string>(
    activeSubTab === "forecast" ? "forecast" : "finance"
  );

  useEffect(() => {
    if (activeSubTab === "forecast" || activeSubTab === "finance") {
      setTab(activeSubTab);
    }
  }, [activeSubTab]);

  return (
    <Tabs value={tab} onValueChange={setTab} className="w-full">
      <TabsList>
        <TabsTrigger value="finance">
          <Wallet className="size-3.5" />
          Laba Rugi & Arus Kas
        </TabsTrigger>
        <TabsTrigger value="forecast">
          <BarChart3 className="size-3.5" />
          Forecast & Profitabilitas
        </TabsTrigger>
      </TabsList>

      <TabsContent value="finance">
        <FinancePage embedded />
      </TabsContent>
      <TabsContent value="forecast">
        <AnalyticsPage embedded />
      </TabsContent>
    </Tabs>
  );
}
