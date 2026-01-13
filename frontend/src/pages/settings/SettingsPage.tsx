import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Printer, Receipt, Users, Shield, Database } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { GeneralSettingsPage } from './GeneralSettingsPage';
import { PrintersSettingsPage } from './PrintersSettingsPage';
import { ReceiptTemplatePage } from './ReceiptTemplatePage';
import { BackupRestorePage } from './BackupRestorePage';

export const SettingsPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('company');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">الإعدادات</h1>
        <p className="text-muted-foreground">إدارة إعدادات النظام والمحل</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="company" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            <span className="hidden sm:inline">إعدادات الشركة</span>
          </TabsTrigger>
          <TabsTrigger value="print" className="flex items-center gap-2">
            <Printer className="h-4 w-4" />
            <span className="hidden sm:inline">إعدادات الطباعة</span>
          </TabsTrigger>
          <TabsTrigger value="receipt" className="flex items-center gap-2">
            <Receipt className="h-4 w-4" />
            <span className="hidden sm:inline">قالب الفاتورة</span>
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2" onClick={() => navigate('/users')}>
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">المستخدمين</span>
          </TabsTrigger>
          <TabsTrigger value="permissions" className="flex items-center gap-2" onClick={() => navigate('/users/roles')}>
            <Shield className="h-4 w-4" />
            <span className="hidden sm:inline">الصلاحيات</span>
          </TabsTrigger>
          <TabsTrigger value="backup" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            <span className="hidden sm:inline">النسخ الاحتياطي</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="company" className="mt-6">
          <GeneralSettingsPage />
        </TabsContent>

        <TabsContent value="print" className="mt-6">
          <PrintersSettingsPage />
        </TabsContent>

        <TabsContent value="receipt" className="mt-6">
          <ReceiptTemplatePage />
        </TabsContent>

        <TabsContent value="backup" className="mt-6">
          <BackupRestorePage />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SettingsPage;

