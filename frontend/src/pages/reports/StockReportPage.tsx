import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useStockReport } from '@/hooks/queries/useReports';

export const StockReportPage = () => {
  const navigate = useNavigate();
  const { isLoading } = useStockReport();

  if (isLoading) {
    return <div className="container mx-auto py-6">جاري التحميل...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">تقرير المخزون</h1>
          <p className="text-muted-foreground">حالة المخزون والمنتجات</p>
        </div>
        <Button variant="outline" onClick={() => navigate('/reports')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          رجوع
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>مستويات المخزون</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">قريباً: جدول تفصيلي للمخزون</p>
        </CardContent>
      </Card>
    </div>
  );
};

