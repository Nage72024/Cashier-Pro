import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { useStartStockCount } from '@/hooks/queries/useStock';
import { useAuthStore } from '@/store/authStore';

export const StocktakingPage = () => {
  const { user } = useAuthStore();
  const startStockCountMutation = useStartStockCount();

  const handleStartSession = async () => {
    if (!user) return;
    try {
      await startStockCountMutation.mutateAsync({
        countedBy: user.id,
        locationId: null,
        notes: null,
      });
    } catch (error) {
      console.error('Start stock count error:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">الجرد</h1>
          <p className="text-muted-foreground">إدارة جلسات الجرد</p>
        </div>
        <Button onClick={handleStartSession} disabled={startStockCountMutation.isPending}>
          <Plus className="h-4 w-4 mr-2" />
          بدء جلسة جرد
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>جلسات الجرد</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">قريباً: قائمة جلسات الجرد</p>
        </CardContent>
      </Card>
    </div>
  );
};
