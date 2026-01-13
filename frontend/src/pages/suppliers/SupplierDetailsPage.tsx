import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useSupplier, useSupplierLedger, useSupplierPurchases, useSupplierPayment } from '@/hooks/queries/useSuppliers';
import { useAuthStore } from '@/store/authStore';
import { useShiftStatus } from '@/hooks/queries/useShifts';

export const SupplierDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { data: shiftStatus } = useShiftStatus();
  const { data: supplier, isLoading } = useSupplier(id);
  const { data: ledgerEntries, refetch: refetchLedger } = useSupplierLedger(
    { supplierId: id ?? '' },
    { enabled: !!id },
  );
  const { data: purchases } = useSupplierPurchases(id, 10);
  const paymentMutation = useSupplierPayment();

  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);

  const handleAddPayment = async () => {
    if (!supplier || !user || paymentAmount <= 0) return;

    try {
      await paymentMutation.mutateAsync({
        supplierId: supplier.id,
        amount: paymentAmount,
        method: paymentMethod,
        reference: paymentReference || null,
        note: paymentNote || null,
        recordedBy: user.id,
        shiftId: shiftStatus?.id ?? null,
      });
      setIsPaymentDialogOpen(false);
      setPaymentAmount(0);
      setPaymentMethod('Cash');
      setPaymentReference('');
      setPaymentNote('');
      refetchLedger();
    } catch (error) {
      console.error('Add payment error:', error);
      window.alert(error instanceof Error ? error.message : 'تعذر إضافة الدفعة');
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <p>جاري التحميل...</p>
      </div>
    );
  }

  if (!supplier) {
    return (
      <div className="container mx-auto py-6">
        <p>المورد غير موجود</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/suppliers')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{supplier.name}</h1>
            <p className="text-muted-foreground">تفاصيل المورد</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
            <Button onClick={() => setIsPaymentDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              إضافة دفعة
            </Button>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>إضافة دفعة</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="amount">المبلغ</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    min="0"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="method">طريقة الدفع</Label>
                  <select
                    id="method"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="flex h-10 w-full appearance-none rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                  >
                    <option value="Cash">نقدي</option>
                    <option value="Bank Transfer">تحويل بنكي</option>
                    <option value="Check">شيك</option>
                    <option value="Credit Card">بطاقة ائتمان</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reference">المرجع (اختياري)</Label>
                  <Input
                    id="reference"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="رقم المرجع"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="note">ملاحظة (اختياري)</Label>
                  <Input
                    id="note"
                    value={paymentNote}
                    onChange={(e) => setPaymentNote(e.target.value)}
                    placeholder="ملاحظة إضافية"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsPaymentDialogOpen(false)}>
                  إلغاء
                </Button>
                <Button onClick={handleAddPayment} disabled={paymentAmount <= 0 || paymentMutation.isPending}>
                  {paymentMutation.isPending ? 'جاري الحفظ...' : 'إضافة'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Button onClick={() => navigate(`/suppliers/${supplier.id}/edit`)}>
            <Edit className="h-4 w-4 mr-2" />
            تعديل المورد
          </Button>
        </div>
      </div>

      <Tabs defaultValue="info" className="space-y-4">
        <TabsList>
          <TabsTrigger value="info">المعلومات</TabsTrigger>
          <TabsTrigger value="ledger">كشف الحساب</TabsTrigger>
          <TabsTrigger value="purchases">المشتريات</TabsTrigger>
        </TabsList>
        <TabsContent value="info">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>البيانات الأساسية</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">الاسم</p>
                  <p className="font-medium">{supplier.name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">رقم الهاتف</p>
                  <p className="font-medium">{supplier.phone ?? '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">البريد الإلكتروني</p>
                  <p className="font-medium">{supplier.email ?? '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">معلومات الاتصال</p>
                  <p className="font-medium">{supplier.contactInfo ?? '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">الرقم الضريبي</p>
                  <p className="font-medium">{supplier.taxNumber ?? '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">العنوان</p>
                  <p className="font-medium">{supplier.address ?? '-'}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>الإحصائيات المالية</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">الرصيد الحالي</p>
                  <p className={`text-lg font-bold ${supplier.balance < 0 ? 'text-destructive' : ''}`}>
                    {supplier.balance.toFixed(2)} EGP
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">الرصيد الابتدائي</p>
                  <p className="font-medium">{supplier.openingBalance.toFixed(2)} EGP</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">إجمالي المشتريات</p>
                  <p className="font-medium">{supplier.totalPurchases.toFixed(2)} EGP</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">إجمالي المبالغ المدفوعة</p>
                  <p className="font-medium">{supplier.totalPayments.toFixed(2)} EGP</p>
                </div>
                {supplier.lastPurchase && (
                  <div className="pt-4 border-t">
                    <p className="text-sm text-muted-foreground mb-2">آخر فاتورة شراء</p>
                    <div className="bg-muted p-3 rounded-lg">
                      <p className="font-medium">{supplier.lastPurchase.invoiceNumber}</p>
                      <p className="text-sm text-muted-foreground">
                        {supplier.lastPurchase.total.toFixed(2)} EGP -{' '}
                        {new Date(supplier.lastPurchase.createdAt).toLocaleDateString('ar-EG', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                      <Badge variant={supplier.lastPurchase.status === 'RECEIVED' ? 'default' : 'secondary'} className="mt-2">
                        {supplier.lastPurchase.status === 'RECEIVED' ? 'مستلمة' : supplier.lastPurchase.status}
                      </Badge>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        <TabsContent value="ledger">
          <Card>
            <CardHeader>
              <CardTitle>كشف الحساب</CardTitle>
            </CardHeader>
            <CardContent>
              {ledgerEntries && ledgerEntries.length > 0 ? (
                <div className="space-y-2">
                  {ledgerEntries.map((entry) => (
                    <div key={entry.id} className="border rounded-lg p-3">
                      <div className="flex justify-between">
                        <span>{entry.description ?? '-'}</span>
                        <span className="font-medium">
                          {Number(entry.debit) > 0 ? '+' : '-'}
                          {Number(entry.debit || entry.credit).toFixed(2)} EGP
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        الرصيد: {Number(entry.balance).toFixed(2)} EGP
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">لا توجد حركات</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="purchases">
          <Card>
            <CardHeader>
              <CardTitle>سجل المشتريات</CardTitle>
            </CardHeader>
            <CardContent>
              {purchases && purchases.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>رقم الفاتورة</TableHead>
                      <TableHead>التاريخ</TableHead>
                      <TableHead>المبلغ</TableHead>
                      <TableHead>الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {purchases.map((purchase) => (
                      <TableRow key={purchase.id}>
                        <TableCell className="font-medium">{purchase.invoiceNumber}</TableCell>
                        <TableCell>
                          {new Date(purchase.createdAt).toLocaleDateString('ar-EG', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </TableCell>
                        <TableCell>{purchase.total.toFixed(2)} EGP</TableCell>
                        <TableCell>
                          <Badge variant={purchase.status === 'RECEIVED' ? 'default' : 'secondary'}>
                            {purchase.status === 'RECEIVED' ? 'مستلمة' : purchase.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-center text-muted-foreground py-8">لا توجد مشتريات</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

