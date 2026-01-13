import { useNavigate } from 'react-router-dom';
import { Plus, X, ArrowUp, ArrowDown, Receipt } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useShiftStatus, useShiftCashIn, useShiftCashOut } from '@/hooks/queries/useShifts';
import { useAuthStore } from '@/store/authStore';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const cashMovementSchema = z.object({
  amount: z.number().min(0.01, 'يجب أن يكون المبلغ أكبر من 0'),
  reason: z.string().optional(),
});

type CashMovementFormData = z.infer<typeof cashMovementSchema>;

export const ShiftStatusPage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { data: shiftStatus, isLoading } = useShiftStatus();
  const cashInMutation = useShiftCashIn();
  const cashOutMutation = useShiftCashOut();
  const [showCashInModal, setShowCashInModal] = useState(false);
  const [showCashOutModal, setShowCashOutModal] = useState(false);

  const {
    register: registerCashIn,
    handleSubmit: handleSubmitCashIn,
    formState: { errors: errorsCashIn },
    reset: resetCashIn,
  } = useForm<CashMovementFormData>({
    resolver: zodResolver(cashMovementSchema),
  });

  const {
    register: registerCashOut,
    handleSubmit: handleSubmitCashOut,
    formState: { errors: errorsCashOut },
    reset: resetCashOut,
  } = useForm<CashMovementFormData>({
    resolver: zodResolver(cashMovementSchema),
  });

  const handleCashIn = async (data: CashMovementFormData) => {
    if (!user || !shiftStatus) return;
    try {
      await cashInMutation.mutateAsync({
        shiftId: shiftStatus.id,
        operatorId: user.id,
        amount: data.amount,
        reason: data.reason || null,
      });
      setShowCashInModal(false);
      resetCashIn();
    } catch (error) {
      console.error('Cash in error:', error);
    }
  };

  const handleCashOut = async (data: CashMovementFormData) => {
    if (!user || !shiftStatus) return;
    try {
      await cashOutMutation.mutateAsync({
        shiftId: shiftStatus.id,
        operatorId: user.id,
        amount: data.amount,
        reason: data.reason || null,
      });
      setShowCashOutModal(false);
      resetCashOut();
    } catch (error) {
      console.error('Cash out error:', error);
    }
  };

  if (isLoading) {
    return <div className="container mx-auto py-6">جاري التحميل...</div>;
  }

  if (!shiftStatus) {
    return (
      <div className="container mx-auto py-6">
        <Card>
          <CardHeader>
            <CardTitle>لا توجد وردية مفتوحة</CardTitle>
            <CardDescription>يجب فتح وردية جديدة للبدء</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Button onClick={() => navigate('/shifts/open')}>
                <Plus className="h-4 w-4 mr-2" />
                فتح وردية جديدة
              </Button>
              <Button variant="outline" onClick={() => navigate('/shifts')}>
                عرض جميع الورديات
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">الوردية #{shiftStatus.shiftNumber}</h1>
          <p className="text-muted-foreground">
            فتحت بواسطة {shiftStatus.openedBy.username} في {new Date(shiftStatus.openedAt).toLocaleString('ar-EG')}
          </p>
        </div>
        {shiftStatus.status === 'OPEN' && (
          <Button onClick={() => navigate('/shifts/close')} variant="destructive">
            <X className="h-4 w-4 mr-2" />
            إغلاق الوردية
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">العهدة الافتتاحية</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{shiftStatus.openingBalance.toFixed(2)} EGP</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">النقد المتوقع</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{shiftStatus.expectedCash.toFixed(2)} EGP</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">الحالة</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{shiftStatus.status === 'OPEN' ? 'مفتوحة' : 'مغلقة'}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">إجمالي المبيعات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {(shiftStatus.totalSales ?? shiftStatus.totals?.sales ?? 0).toFixed(2)} EGP
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">المصروفات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {(shiftStatus.totalExpenses ?? shiftStatus.totals?.expenses ?? 0).toFixed(2)} EGP
            </div>
          </CardContent>
        </Card>
        {shiftStatus.actualCash !== null && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">النقدية الفعلية</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{shiftStatus.actualCash.toFixed(2)} EGP</div>
              {shiftStatus.closedAt && (
                <p className="text-sm text-muted-foreground mt-1">
                  أغلقت في {new Date(shiftStatus.closedAt).toLocaleString('ar-EG')}
                  {shiftStatus.closedBy && ` بواسطة ${shiftStatus.closedBy.username}`}
                </p>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {shiftStatus.status === 'OPEN' && (
        <div className="flex gap-4">
          <Button onClick={() => setShowCashInModal(true)} variant="outline" className="flex-1">
            <ArrowUp className="h-4 w-4 mr-2" />
            إدخال نقد
          </Button>
          <Button onClick={() => setShowCashOutModal(true)} variant="outline" className="flex-1">
            <ArrowDown className="h-4 w-4 mr-2" />
            إخراج نقد
          </Button>
        </div>
      )}

      {shiftStatus.totals && (
        <Card>
          <CardHeader>
            <CardTitle>ملخص الوردية</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between">
              <span>إجمالي المبيعات:</span>
              <span className="font-bold">{shiftStatus.totals.sales.toFixed(2)} EGP</span>
            </div>
            {Object.keys(shiftStatus.totals.salesByMethod).length > 0 && (
              <div className="pl-4 space-y-1 text-sm text-muted-foreground">
                {Object.entries(shiftStatus.totals.salesByMethod).map(([method, amount]) => (
                  <div key={method} className="flex justify-between">
                    <span>{method === 'cash' ? 'نقد' : method === 'card' ? 'بطاقة' : method}:</span>
                    <span>{amount.toFixed(2)} EGP</span>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-between">
              <span>إجمالي الاسترجاعات:</span>
              <span className="font-bold text-red-600">{shiftStatus.totals.refunds.toFixed(2)} EGP</span>
            </div>
            <div className="flex justify-between">
              <span>إجمالي الإدخالات:</span>
              <span className="font-bold text-green-600">{shiftStatus.totals.cashIn.toFixed(2)} EGP</span>
            </div>
            <div className="flex justify-between">
              <span>إجمالي الإخراجات:</span>
              <span className="font-bold text-red-600">{shiftStatus.totals.cashOut.toFixed(2)} EGP</span>
            </div>
            <div className="flex justify-between">
              <span>المصروفات:</span>
              <span className="font-bold text-red-600">{shiftStatus.totals.expenses.toFixed(2)} EGP</span>
            </div>
          </CardContent>
        </Card>
      )}

      {shiftStatus.cashMovements && shiftStatus.cashMovements.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>حركات الكاش</CardTitle>
            <CardDescription>جميع عمليات الإدخال والإخراج النقدي</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>الوقت</TableHead>
                  <TableHead>النوع</TableHead>
                  <TableHead>القيمة</TableHead>
                  <TableHead>الوصف</TableHead>
                  <TableHead>المستخدم</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shiftStatus.cashMovements.map((movement) => (
                  <TableRow key={movement.id}>
                    <TableCell>
                      {movement.createdAt
                        ? new Date(movement.createdAt).toLocaleString('ar-EG')
                        : '-'}
                    </TableCell>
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
                    <TableCell className="font-medium">
                      {movement.amount.toFixed(2)} EGP
                    </TableCell>
                    <TableCell>{movement.reason || '-'}</TableCell>
                    <TableCell>
                      {movement.createdBy?.username || '-'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {shiftStatus.recentInvoices && shiftStatus.recentInvoices.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>آخر 5 فواتير</CardTitle>
            <CardDescription>أحدث الفواتير في هذه الوردية</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>رقم الفاتورة</TableHead>
                  <TableHead>العميل</TableHead>
                  <TableHead>المبلغ</TableHead>
                  <TableHead>الوقت</TableHead>
                  <TableHead>الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shiftStatus.recentInvoices.map((invoice) => (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                    <TableCell>{invoice.customer?.name || 'عميل نقدي'}</TableCell>
                    <TableCell className="font-medium">{invoice.total.toFixed(2)} EGP</TableCell>
                    <TableCell>
                      {new Date(invoice.createdAt).toLocaleString('ar-EG')}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(`/sales/invoices/${invoice.id}`)}
                      >
                        <Receipt className="h-4 w-4 mr-1" />
                        عرض
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={showCashInModal} onOpenChange={setShowCashInModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>إدخال نقد</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitCashIn(handleCashIn)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cashInAmount">المبلغ</Label>
              <Input
                id="cashInAmount"
                type="number"
                step="0.01"
                min="0.01"
                {...registerCashIn('amount', { valueAsNumber: true })}
              />
              {errorsCashIn.amount && (
                <p className="text-sm text-destructive">{errorsCashIn.amount.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="cashInReason">السبب (اختياري)</Label>
              <Input id="cashInReason" {...registerCashIn('reason')} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowCashInModal(false)}>
                إلغاء
              </Button>
              <Button type="submit" disabled={cashInMutation.isPending}>
                تأكيد
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={showCashOutModal} onOpenChange={setShowCashOutModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>إخراج نقد</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitCashOut(handleCashOut)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="cashOutAmount">المبلغ</Label>
              <Input
                id="cashOutAmount"
                type="number"
                step="0.01"
                min="0.01"
                {...registerCashOut('amount', { valueAsNumber: true })}
              />
              {errorsCashOut.amount && (
                <p className="text-sm text-destructive">{errorsCashOut.amount.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="cashOutReason">السبب (اختياري)</Label>
              <Input id="cashOutReason" {...registerCashOut('reason')} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowCashOutModal(false)}>
                إلغاء
              </Button>
              <Button type="submit" disabled={cashOutMutation.isPending}>
                تأكيد
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

