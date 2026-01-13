import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useShiftStatus, useEndShift, useShiftReport } from '@/hooks/queries/useShifts';
import { useAuthStore } from '@/store/authStore';
import { Printer, AlertCircle } from 'lucide-react';
import { hardwareApi } from '@/lib/ipcApi';

const closeShiftSchema = z.object({
  actualCash: z.number().min(0, 'يجب أن يكون النقد الفعلي أكبر من أو يساوي 0'),
  notes: z.string().optional(),
});

type CloseShiftFormData = z.infer<typeof closeShiftSchema>;

export const CloseShiftPage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { data: shiftStatus } = useShiftStatus();
  const endShiftMutation = useEndShift();
  const shiftId = shiftStatus?.id ?? '';
  const { data: shiftReport } = useShiftReport(shiftId);
  const [isPrinting, setIsPrinting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<CloseShiftFormData>({
    resolver: zodResolver(closeShiftSchema),
    defaultValues: {
      actualCash: shiftStatus?.expectedCash ?? 0,
    },
  });

  const actualCash = watch('actualCash');
  const difference = shiftStatus ? actualCash - shiftStatus.expectedCash : 0;
  const hasLargeDifference = Math.abs(difference) > 50; // تحذير عند الفارق أكثر من 50 جنيه

  const handlePrintReport = async () => {
    if (!shiftReport || !shiftStatus) return;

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

  const onSubmit = async (data: CloseShiftFormData) => {
    if (!user || !shiftStatus) return;

    try {
      await endShiftMutation.mutateAsync({
        shiftId: shiftStatus.id,
        operatorId: user.id,
        actualCash: data.actualCash,
        notes: data.notes || null,
      });
      navigate('/shifts');
    } catch (error) {
      console.error('Close shift error:', error);
    }
  };

  if (!shiftStatus) {
    return (
      <div className="container mx-auto py-6">
        <Card>
          <CardHeader>
            <CardTitle>لا توجد وردية مفتوحة</CardTitle>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>إغلاق الوردية #{shiftStatus.shiftNumber}</CardTitle>
          <CardDescription>عد النقد الفعلي وأدخله أدناه</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="expectedCash">النقد المتوقع</Label>
              <Input
                id="expectedCash"
                type="number"
                value={shiftStatus.expectedCash.toFixed(2)}
                disabled
                className="bg-muted"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="actualCash">النقد الفعلي (EGP)</Label>
              <Input
                id="actualCash"
                type="number"
                step="0.01"
                min="0"
                {...register('actualCash', { valueAsNumber: true })}
                disabled={endShiftMutation.isPending}
              />
              {errors.actualCash && (
                <p className="text-sm text-destructive">{errors.actualCash.message}</p>
              )}
            </div>
            {difference !== 0 && (
              <Alert variant={hasLargeDifference ? 'destructive' : 'default'}>
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>{hasLargeDifference ? 'تحذير: فارق كبير!' : 'ملاحظة'}</AlertTitle>
                <AlertDescription>
                  <p className="font-medium">
                    {difference > 0 ? 'زيادة' : 'عجز'}: {Math.abs(difference).toFixed(2)} EGP
                  </p>
                  {hasLargeDifference && (
                    <p className="mt-2 text-sm">
                      الفارق كبير جداً. يرجى التحقق من الحسابات قبل إغلاق الوردية.
                    </p>
                  )}
                </AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="notes">ملاحظات (اختياري)</Label>
              <Input id="notes" {...register('notes')} disabled={endShiftMutation.isPending} />
            </div>
            {endShiftMutation.isError && (
              <div className="rounded-lg bg-destructive/10 border border-destructive/50 p-3">
                <p className="text-sm text-destructive">
                  {endShiftMutation.error instanceof Error
                    ? endShiftMutation.error.message
                    : 'فشل إغلاق الوردية'}
                </p>
              </div>
            )}
            <div className="flex gap-2">
              <Button type="submit" disabled={endShiftMutation.isPending}>
                {endShiftMutation.isPending ? 'جاري الإغلاق...' : 'إغلاق الوردية'}
              </Button>
              <Button type="button" variant="outline" onClick={() => navigate('/shifts')}>
                إلغاء
              </Button>
              {shiftReport && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePrintReport}
                  disabled={isPrinting}
                >
                  <Printer className="h-4 w-4 mr-2" />
                  {isPrinting ? 'جاري الطباعة...' : 'طباعة Z-Report'}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {shiftReport && (
        <Card>
          <CardHeader>
            <CardTitle>Z-Report</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span>إجمالي المبيعات:</span>
              <span className="font-bold">{shiftReport.totalSales.toFixed(2)} EGP</span>
            </div>
            <div className="flex justify-between">
              <span>إجمالي الاسترجاعات:</span>
              <span className="font-bold">{shiftReport.totalRefunds.toFixed(2)} EGP</span>
            </div>
            <div className="flex justify-between">
              <span>إجمالي الإدخالات:</span>
              <span className="font-bold">{shiftReport.totalCashIn.toFixed(2)} EGP</span>
            </div>
            <div className="flex justify-between">
              <span>إجمالي الإخراجات:</span>
              <span className="font-bold">{shiftReport.totalCashOut.toFixed(2)} EGP</span>
            </div>
            <div className="border-t pt-2 mt-2 flex justify-between font-bold">
              <span>صافي النقد:</span>
              <span>{shiftReport.netCash.toFixed(2)} EGP</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

