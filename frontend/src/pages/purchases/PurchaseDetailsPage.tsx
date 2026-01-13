import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { usePurchase, usePurchasePayment } from '@/hooks/queries/usePurchases';
import { useCatalogSearch } from '@/hooks/queries/useCatalog';

export const PurchaseDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: purchase, isLoading } = usePurchase(id);
  const { data: products } = useCatalogSearch();
  const paymentMutation = usePurchasePayment();

  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentReference, setPaymentReference] = useState('');
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);

  const handleAddPayment = async () => {
    if (!purchase || paymentAmount <= 0) return;

    try {
      await paymentMutation.mutateAsync({
        purchaseId: purchase.id,
        amount: paymentAmount,
        method: paymentMethod,
        reference: paymentReference || null,
      });
      setIsPaymentDialogOpen(false);
      setPaymentAmount(0);
      setPaymentMethod('Cash');
      setPaymentReference('');
    } catch (error) {
      console.error('Add payment error:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <p>جاري التحميل...</p>
      </div>
    );
  }

  if (!purchase) {
    return (
      <div className="container mx-auto py-6">
        <p>أمر الشراء غير موجود</p>
      </div>
    );
  }

  const getPaymentStatusLabel = (status?: 'PAID' | 'PARTIAL' | 'UNPAID') => {
    switch (status) {
      case 'PAID':
        return 'مسدّد';
      case 'PARTIAL':
        return 'جزئي';
      case 'UNPAID':
        return 'غير مسدد';
      default:
        return 'غير معروف';
    }
  };

  const getPaymentStatusVariant = (status?: 'PAID' | 'PARTIAL' | 'UNPAID'): 'default' | 'secondary' | 'destructive' => {
    switch (status) {
      case 'PAID':
        return 'default';
      case 'PARTIAL':
        return 'secondary';
      case 'UNPAID':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/purchases')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">أمر الشراء #{purchase.invoiceNumber}</h1>
            <p className="text-muted-foreground">تفاصيل أمر الشراء</p>
          </div>
        </div>
        {purchase.remaining && purchase.remaining > 0 && (
          <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
            <DialogTrigger asChild>
              <Button>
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
                    max={purchase.remaining}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                  />
                  <p className="text-sm text-muted-foreground">المتبقي: {purchase.remaining.toFixed(2)} EGP</p>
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
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsPaymentDialogOpen(false)}>
                    إلغاء
                  </Button>
                  <Button onClick={handleAddPayment} disabled={paymentAmount <= 0 || paymentMutation.isPending}>
                    {paymentMutation.isPending ? 'جاري الحفظ...' : 'إضافة'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>معلومات الفاتورة</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">رقم الفاتورة</p>
              <p className="font-medium">{purchase.invoiceNumber}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">المورد</p>
              <p className="font-medium">{purchase.supplier.name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">التاريخ</p>
              <p className="font-medium">
                {new Date(purchase.createdAt).toLocaleDateString('ar-EG', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">حالة الدفع</p>
              <Badge variant={getPaymentStatusVariant(purchase.paymentStatus)}>
                {getPaymentStatusLabel(purchase.paymentStatus)}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>الإجماليات</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">المجموع الفرعي</p>
              <p className="font-medium">{purchase.subtotal.toFixed(2)} EGP</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">الضريبة</p>
              <p className="font-medium">{purchase.tax.toFixed(2)} EGP</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">الإجمالي</p>
              <p className="text-lg font-bold">{purchase.total.toFixed(2)} EGP</p>
            </div>
            {purchase.totalPaid !== undefined && (
              <div>
                <p className="text-sm text-muted-foreground">المدفوع</p>
                <p className="font-medium">{purchase.totalPaid.toFixed(2)} EGP</p>
              </div>
            )}
            {purchase.remaining !== undefined && (
              <div>
                <p className={`text-sm text-muted-foreground ${purchase.remaining > 0 ? 'text-destructive' : ''}`}>
                  المتبقي
                </p>
                <p className={`font-medium ${purchase.remaining > 0 ? 'text-destructive' : ''}`}>
                  {purchase.remaining.toFixed(2)} EGP
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>المنتجات والكميات</CardTitle>
        </CardHeader>
        <CardContent>
          {purchase.items && purchase.items.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>المنتج</TableHead>
                  <TableHead>الكمية</TableHead>
                  <TableHead>التكلفة</TableHead>
                  <TableHead>التكلفة الإضافية</TableHead>
                  <TableHead>الإجمالي</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {purchase.items.map((item) => {
                  const product = products?.find((p) => p.id === item.productId);
                  const itemTotal = item.cost * item.quantity + item.landedCost;
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{product?.name ?? '-'}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>{item.cost.toFixed(2)} EGP</TableCell>
                      <TableCell>{item.landedCost.toFixed(2)} EGP</TableCell>
                      <TableCell>{itemTotal.toFixed(2)} EGP</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <p className="text-center text-muted-foreground py-8">لا توجد منتجات</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>الفواتير المدفوعة</CardTitle>
        </CardHeader>
        <CardContent>
          {purchase.payments && purchase.payments.length > 0 ? (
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
                {purchase.payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell>
                      {new Date(payment.createdAt).toLocaleDateString('ar-EG', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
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
    </div>
  );
};

