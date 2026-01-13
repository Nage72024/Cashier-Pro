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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { useCustomer, useCustomerLedger, useCustomerInvoices, useCustomerPayment, useCustomerPayments } from '@/hooks/queries/useCustomers';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks/use-toast';

export const CustomerDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { toast } = useToast();
  const { data: customer, isLoading } = useCustomer(id);
  const { data: ledgerEntries, refetch: refetchLedger } = useCustomerLedger(
    { customerId: id ?? '', from: null, to: null },
    { enabled: !!id },
  );
  const { data: invoices } = useCustomerInvoices(id, 10);
  const { data: payments, refetch: refetchPayments } = useCustomerPayments(id, 100);
  const paymentMutation = useCustomerPayment();

  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);

  const handleAddPayment = async () => {
    if (!customer || !user || paymentAmount <= 0) return;

    try {
      await paymentMutation.mutateAsync({
        customerId: customer.id,
        amount: paymentAmount,
        method: paymentMethod,
        reference: paymentReference || null,
        note: paymentNote || null,
        recordedBy: user.id,
        shiftId: null,
      });
      setIsPaymentDialogOpen(false);
      setPaymentAmount(0);
      setPaymentMethod('Cash');
      setPaymentReference('');
      setPaymentNote('');
      refetchLedger();
      refetchPayments();
      toast({
        title: 'تمت الإضافة',
        description: 'تم تسجيل الدفعة بنجاح',
      });
    } catch (error) {
      toast({
        title: 'خطأ',
        description: error instanceof Error ? error.message : 'تعذر إضافة الدفعة',
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <p>جاري التحميل...</p>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="container mx-auto py-6">
        <p>العميل غير موجود</p>
      </div>
    );
  }

  const getAccountStatusLabel = (status: string) => {
    switch (status) {
      case 'GOOD':
        return 'جيد';
      case 'OVERDUE':
        return 'متأخر';
      case 'LIMIT_EXCEEDED':
        return 'تجاوز الحد';
      default:
        return 'غير معروف';
    }
  };

  const getAccountStatusVariant = (status: string): 'default' | 'destructive' | 'secondary' => {
    switch (status) {
      case 'GOOD':
        return 'default';
      case 'OVERDUE':
        return 'destructive';
      case 'LIMIT_EXCEEDED':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/customers')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{customer.name}</h1>
            <p className="text-muted-foreground">تفاصيل العميل</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="default">
                <Plus className="h-4 w-4 mr-2" />
                إضافة دفعة
              </Button>
            </DialogTrigger>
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
          <Button onClick={() => navigate(`/customers/${customer.id}/edit`)}>
            <Edit className="h-4 w-4 mr-2" />
            تعديل العميل
          </Button>
        </div>
      </div>

      <Tabs defaultValue="info" className="space-y-4">
        <TabsList>
          <TabsTrigger value="info">المعلومات</TabsTrigger>
          <TabsTrigger value="ledger">كشف الحساب</TabsTrigger>
          <TabsTrigger value="invoices">الفواتير</TabsTrigger>
          <TabsTrigger value="payments">سجل المدفوعات</TabsTrigger>
          <TabsTrigger value="sales">سجل المبيعات</TabsTrigger>
        </TabsList>
        
        <TabsContent value="info">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>البيانات الأساسية</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground">الاسم</p>
                    <p className="font-medium">{customer.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">رقم الهاتف</p>
                    <p className="font-medium">{customer.phone ?? '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">البريد الإلكتروني</p>
                    <p className="font-medium">{customer.email ?? '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">العنوان</p>
                    <p className="font-medium">{customer.address ?? '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">حالة الحساب</p>
                    <Badge variant={getAccountStatusVariant(customer.accountStatus)}>
                      {getAccountStatusLabel(customer.accountStatus)}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>الإحصائيات المالية</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground">الرصيد الحالي</p>
                    <p className={`text-lg font-bold ${customer.balance < 0 ? 'text-destructive' : ''}`}>
                      {customer.balance.toFixed(2)} EGP
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">الرصيد الابتدائي</p>
                    <p className="font-medium">{customer.opening_balance.toFixed(2)} EGP</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">إجمالي المشتريات</p>
                    <p className="font-medium">{customer.totalPurchases.toFixed(2)} EGP</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">إجمالي المبالغ المدفوعة</p>
                    <p className="font-medium">{customer.totalPayments.toFixed(2)} EGP</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">حد الائتمان</p>
                    <p className="font-medium">{customer.credit_limit.toFixed(2)} EGP</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">النقاط</p>
                    <p className="font-medium">{customer.loyalty_points.toFixed(0)}</p>
                  </div>
                </div>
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
                        {Number(entry.debit) > 0 ? '-' : '+'}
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
        
        <TabsContent value="invoices">
          <Card>
            <CardHeader>
              <CardTitle>آخر الفواتير</CardTitle>
            </CardHeader>
            <CardContent>
            {invoices && invoices.length > 0 ? (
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
                  {invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                      <TableCell>
                        {new Date(invoice.createdAt).toLocaleDateString('ar-EG', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </TableCell>
                      <TableCell>{invoice.total.toFixed(2)} EGP</TableCell>
                      <TableCell>
                        <Badge variant={invoice.status === 'PAID' ? 'default' : 'secondary'}>
                          {invoice.status === 'PAID' ? 'مدفوعة' : invoice.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-center text-muted-foreground py-8">لا توجد فواتير</p>
            )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="payments">
          <Card>
            <CardHeader>
              <CardTitle>سجل المدفوعات</CardTitle>
            </CardHeader>
            <CardContent>
            {payments && payments.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>التاريخ</TableHead>
                    <TableHead>المبلغ</TableHead>
                    <TableHead>طريقة الدفع</TableHead>
                    <TableHead>المرجع</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell>
                        {new Date(payment.createdAt).toLocaleDateString('ar-EG', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </TableCell>
                      <TableCell className="font-medium">{payment.amount.toFixed(2)} EGP</TableCell>
                      <TableCell>{payment.method}</TableCell>
                      <TableCell>{payment.reference ?? '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-center text-muted-foreground py-8">لا توجد مدفوعات</p>
            )}
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="sales">
          <Card>
            <CardHeader>
              <CardTitle>سجل المبيعات</CardTitle>
            </CardHeader>
            <CardContent>
            {invoices && invoices.length > 0 ? (
              <div className="space-y-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>رقم الفاتورة</TableHead>
                      <TableHead>التاريخ</TableHead>
                      <TableHead>المبلغ</TableHead>
                      <TableHead>الحالة</TableHead>
                      <TableHead>الإجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.map((invoice) => (
                      <TableRow key={invoice.id}>
                        <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                        <TableCell>
                          {new Date(invoice.createdAt).toLocaleDateString('ar-EG', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </TableCell>
                        <TableCell>{invoice.total.toFixed(2)} EGP</TableCell>
                        <TableCell>
                          <Badge variant={invoice.status === 'PAID' ? 'default' : 'secondary'}>
                            {invoice.status === 'PAID' ? 'مدفوعة' : invoice.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/sales/invoices/${invoice.id}`)}
                          >
                            عرض التفاصيل
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">لا توجد فواتير                </p>
              </div>
            )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

