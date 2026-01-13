import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Key, Shield, List } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ActivationTab } from './ActivationTab';
import { SecurityTab } from './SecurityTab';

export const ActivationSecurityPage = () => {
  const [activeTab, setActiveTab] = useState('activation');
  const location = useLocation();

  // Show tabs only if we're on the main activation-security page
  const isMainPage = location.pathname === '/activation-security';

  if (!isMainPage) {
    return null; // Let the router handle the sub-pages
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">التفعيل والأمان</h1>
          <p className="text-muted-foreground">إدارة تفعيل البرنامج وإعدادات الأمان</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link to="/activation-security/keys">
              <List className="mr-2 h-4 w-4" />
              قائمة الأكواد
            </Link>
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="activation" className="flex items-center gap-2">
            <Key className="h-4 w-4" />
            <span>التفعيل</span>
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            <span>الأمان</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="activation" className="mt-6">
          <ActivationTab />
        </TabsContent>

        <TabsContent value="security" className="mt-6">
          <SecurityTab />
        </TabsContent>
      </Tabs>
    </div>
  );
};

