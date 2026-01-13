import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const StockAdjustmentsPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">تعديلات المخزون</h1>
        <p className="text-muted-foreground">تسجيل تعديلات المخزون</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>التعديلات</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">قريباً: نموذج تعديل المخزون</p>
        </CardContent>
      </Card>
    </div>
  );
};

