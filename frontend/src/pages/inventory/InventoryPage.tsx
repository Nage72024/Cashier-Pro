import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { InventoryListTab } from './tabs/InventoryListTab';
import { InventoryAdjustTab } from './tabs/InventoryAdjustTab';
import { InventoryStocktakeTab } from './tabs/InventoryStocktakeTab';
import { InventoryMovementsTab } from './tabs/InventoryMovementsTab';
import { InventoryAlertsTab } from './tabs/InventoryAlertsTab';
import { InventoryExportTab } from './tabs/InventoryExportTab';

export const InventoryPage = () => {
  const [activeTab, setActiveTab] = useState('list');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">المخزون</h1>
        <p className="text-muted-foreground">إدارة المخزون والجرد</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList>
          <TabsTrigger value="list">قائمة المخزون</TabsTrigger>
          <TabsTrigger value="adjustments">تعديلات المخزون</TabsTrigger>
          <TabsTrigger value="stocktake">الجرد</TabsTrigger>
          <TabsTrigger value="movements">سجل الحركات</TabsTrigger>
          <TabsTrigger value="alerts">تحذيرات المخزون المنخفض</TabsTrigger>
          <TabsTrigger value="export">تصدير المخزون</TabsTrigger>
        </TabsList>

        <TabsContent value="list">
          <InventoryListTab />
        </TabsContent>

        <TabsContent value="adjustments">
          <InventoryAdjustTab />
        </TabsContent>

        <TabsContent value="stocktake">
          <InventoryStocktakeTab />
        </TabsContent>

        <TabsContent value="movements">
          <InventoryMovementsTab />
        </TabsContent>

        <TabsContent value="alerts">
          <InventoryAlertsTab />
        </TabsContent>

        <TabsContent value="export">
          <InventoryExportTab />
        </TabsContent>
      </Tabs>
    </div>
  );
};

