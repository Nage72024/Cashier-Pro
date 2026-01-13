import { useParams, useNavigate } from 'react-router-dom';
import { ArrowRight, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useShiftReport } from '@/hooks/queries/useShifts';
import { hardwareApi } from '@/lib/ipcApi';
import { useState } from 'react';

export const ShiftDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: shiftReport, isLoading } = useShiftReport(id || '');
  const [isPrinting, setIsPrinting] = useState(false);

  const handlePrintReport = async () => {
    if (!shiftReport) return;

    setIsPrinting(true);
    try {
      const reportContent = `
================================
Z-Report - تقرير نهاية الوردية
================================

رقم الوردية: #${shiftReport.shiftNumber}
تاريخ الفتح: ${new Date(shiftReport.openedAt).toLocaleString('ar-EG')}
${shiftReport.closedAt ? `تاريخ الإغلاق: ${new Date(shiftReport.closedAt).toLocaleString('ar-EG')}` : 'لم يتم الإغلاق بعد'}
الكاشير: ${shiftReport.openedBy.username}

================================
الملخص المالي
================================

العهدة الافتتاحية: ${shiftReport.openingBalance.toFixed(2)} EGP
إجمالي المبيعات: ${shiftReport.totalSales.toFixed(2)} EGP
إجمالي الاسترجاعات: ${shiftReport.totalRefunds.toFixed(2)} EGP
إجمالي الإدخالات: ${shiftReport.totalCashIn.toFixed(2)} EGP
إجمالي الإخراجات: ${shiftReport.totalCashOut.toFixed(2)} EGP

--------------------------------
النقد المتوقع: ${shiftReport.expectedCash.toFixed(2)} EGP
${shiftReport.actualCash !== null ? `النقد الفعلي: ${shiftReport.actualCash.toFixed(2)} EGP` : ''}
${shiftReport.actualCash !== null ? `الفارق: ${(shiftReport.actualCash - shiftReport.expectedCash).toFixed(2)} EGP` : ''}
صافي النقد: ${shiftReport.netCash.toFixed(2)} EGP
--------------------------------

${shiftReport.cashMovements.length > 0 ? `
================================
حركات الكاش
================================
${shiftReport.cashMovements.map((movement, idx) => `
${idx + 1}. ${movement.type === 'CASH_IN' ? 'إدخال' : movement.type === 'CASH_OUT' ? 'إخراج' : movement.type}
   المبلغ: ${movement.amount.toFixed(2)} EGP
   ${movement.reason ? `السبب: ${movement.reason}` : ''}
`).join('')}
` : ''}

${shiftReport.expenses.length > 0 ? `
================================
المصروفات
================================
${shiftReport.expenses.map((expense, idx) => `
${idx + 1}. ${expense.category}
   المبلغ: ${expense.amount.toFixed(2)} EGP
   ${expense.description ? `الوصف: ${expense.description}` : ''}
`).join('')}
` : ''}

================================
تم إنشاء التقرير في: ${new Date().toLocaleString('ar-EG')}
================================
`;

      await hardwareApi.print({ content: reportContent });
    } catch (error) {
      console.error('Failed to print Z-Report:', error);
      alert('فشل طباعة التقرير. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsPrinting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">جاري التحميل...</div>
      </div>
    );
  }

  if (!shiftReport) {
    return (
      <div className="container mx-auto py-6">
        <Card>
          <CardHeader>
            <CardTitle>الوردية غير موجودة</CardTitle>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">تفاصيل الوردية #{shiftReport.shiftNumber}</h1>
          <p className="text-muted-foreground">
            {shiftReport.closedAt
              ? `أغلقت في ${new Date(shiftReport.closedAt).toLocaleString('ar-EG')}`
              : `فتحت في ${new Date(shiftReport.openedAt).toLocaleString('ar-EG')}`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate('/shifts')}>
            <ArrowRight className="h-4 w-4 mr-2" />
            العودة للقائمة
          </Button>
          <Button variant="outline" onClick={handlePrintReport} disabled={isPrinting}>
            <Printer className="h-4 w-4 mr-2" />
            {isPrinting ? 'جاري الطباعة...' : 'طباعة Z-Report'}
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">العهدة الافتتاحية</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{shiftReport.openingBalance.toFixed(2)} EGP</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">إجمالي المبيعات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{shiftReport.totalSales.toFixed(2)} EGP</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">صافي النقد</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{shiftReport.netCash.toFixed(2)} EGP</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>ملخص الوردية</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex justify-between">
            <span>العهدة الافتتاحية:</span>
            <span className="font-bold">{shiftReport.openingBalance.toFixed(2)} EGP</span>
          </div>
          <div className="flex justify-between">
            <span>إجمالي المبيعات:</span>
            <span className="font-bold text-green-600">{shiftReport.totalSales.toFixed(2)} EGP</span>
          </div>
          <div className="flex justify-between">
            <span>إجمالي الاسترجاعات:</span>
            <span className="font-bold text-red-600">{shiftReport.totalRefunds.toFixed(2)} EGP</span>
          </div>
          <div className="flex justify-between">
            <span>إجمالي الإدخالات:</span>
            <span className="font-bold text-green-600">{shiftReport.totalCashIn.toFixed(2)} EGP</span>
          </div>
          <div className="flex justify-between">
            <span>إجمالي الإخراجات:</span>
            <span className="font-bold text-red-600">{shiftReport.totalCashOut.toFixed(2)} EGP</span>
          </div>
          <div className="flex justify-between">
            <span>النقد المتوقع:</span>
            <span className="font-bold">{shiftReport.expectedCash.toFixed(2)} EGP</span>
          </div>
          {shiftReport.actualCash !== null && (
            <>
              <div className="flex justify-between">
                <span>النقد الفعلي:</span>
                <span className="font-bold">{shiftReport.actualCash.toFixed(2)} EGP</span>
              </div>
              <div className="flex justify-between">
                <span>الفارق:</span>
                <span
                  className={`font-bold ${
                    shiftReport.actualCash - shiftReport.expectedCash >= 0
                      ? 'text-green-600'
                      : 'text-red-600'
                  }`}
                >
                  {(shiftReport.actualCash - shiftReport.expectedCash).toFixed(2)} EGP
                </span>
              </div>
            </>
          )}
          <div className="border-t pt-2 mt-2 flex justify-between font-bold">
            <span>صافي النقد:</span>
            <span>{shiftReport.netCash.toFixed(2)} EGP</span>
          </div>
        </CardContent>
      </Card>

      {shiftReport.cashMovements.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>حركات الكاش</CardTitle>
            <CardDescription>جميع عمليات الإدخال والإخراج النقدي</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>النوع</TableHead>
                  <TableHead>القيمة</TableHead>
                  <TableHead>الوصف</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shiftReport.cashMovements.map((movement) => (
                  <TableRow key={movement.id}>
                    <TableCell>
                      <Badge
                        variant={movement.type === 'CASH_IN' ? 'default' : 'destructive'}
                        className={
                          movement.type === 'CASH_IN'
                            ? 'bg-green-500 hover:bg-green-600'
                            : 'bg-red-500 hover:bg-red-600'
                        }
                      >
                        {movement.type === 'CASH_IN'
                          ? 'إدخال'
                          : movement.type === 'CASH_OUT'
                            ? 'إخراج'
                            : movement.type === 'OPENING'
                              ? 'افتتاح'
                              : movement.type}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{movement.amount.toFixed(2)} EGP</TableCell>
                    <TableCell>{movement.reason || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {shiftReport.expenses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>المصروفات</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>الفئة</TableHead>
                  <TableHead>المبلغ</TableHead>
                  <TableHead>الوصف</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shiftReport.expenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell>{expense.category}</TableCell>
                    <TableCell className="font-medium">{expense.amount.toFixed(2)} EGP</TableCell>
                    <TableCell>{expense.description || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

