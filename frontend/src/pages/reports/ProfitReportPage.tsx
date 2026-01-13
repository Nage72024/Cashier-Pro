import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useProfitReport } from '@/hooks/queries/useReports';

export const ProfitReportPage = () => {
  const navigate = useNavigate();
  const defaultRange = useMemo(
    () => ({
      from: new Date(new Date().setHours(0, 0, 0, 0)).toISOString(),
      to: new Date().toISOString(),
    }),
    [],
  );
  const { data: profitReport, isLoading } = useProfitReport(defaultRange);

  if (isLoading) {
    return <div className="container mx-auto py-6">جاري التحميل...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">تقرير الأرباح</h1>
          <p className="text-muted-foreground">تحليل الأرباح والخسائر</p>
        </div>
        <Button variant="outline" onClick={() => navigate('/reports')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          رجوع
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">إجمالي الأرباح</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(profitReport?.totalProfit ?? 0).toFixed(2)} EGP
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">إجمالي المبيعات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(profitReport?.totalSales ?? 0).toFixed(2)} EGP
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">إجمالي التكلفة</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {(profitReport?.totalCost ?? 0).toFixed(2)} EGP
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>تفاصيل الأرباح</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">قريباً: جدول تفصيلي للأرباح</p>
        </CardContent>
      </Card>
    </div>
  );
};

