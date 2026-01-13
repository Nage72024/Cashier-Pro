import { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { useSuppliers } from '@/hooks/queries/useSuppliers';
import { useCatalogSearch } from '@/hooks/queries/useCatalog';
import { useCreatePurchase } from '@/hooks/queries/usePurchases';
import { useAuthStore } from '@/store/authStore';

export const CreatePurchasePage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuthStore();
  const { data: suppliers } = useSuppliers();
  const { data: products } = useCatalogSearch();
  const createPurchaseMutation = useCreatePurchase();

  const [supplierId, setSupplierId] = useState('');

  useEffect(() => {
    const supplierIdParam = searchParams.get('supplierId');
    if (supplierIdParam) {
      setSupplierId(supplierIdParam);
    }
  }, [searchParams]);
  const [items, setItems] = useState<Array<{
    productId: string;
    variantId?: string | null;
    quantity: number;
    cost: number;
    landedCost?: number;
  }>>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [cost, setCost] = useState(0);
  const [landedCost, setLandedCost] = useState(0);
  const [payments, setPayments] = useState<Array<{ method: string; amount: number; reference?: string }>>([]);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentReference, setPaymentReference] = useState('');

  const handleAddItem = () => {
    if (!selectedProductId || quantity <= 0 || cost <= 0) return;
    setItems([...items, { productId: selectedProductId, quantity, cost, landedCost: landedCost || 0 }]);
    setSelectedProductId('');
    setQuantity(1);
    setCost(0);
    setLandedCost(0);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const subtotal = items.reduce((sum, item) => sum + item.cost * item.quantity, 0);
  const tax = items.reduce((sum, item) => sum + (item.landedCost || 0), 0);
  const total = subtotal + tax;
  const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0);
  const remaining = total - totalPaid;

  const handleAddPayment = () => {
    if (paymentAmount <= 0) return;
    setPayments([...payments, { method: paymentMethod, amount: paymentAmount, reference: paymentReference || undefined }]);
    setIsPaymentDialogOpen(false);
    setPaymentAmount(0);
    setPaymentMethod('Cash');
    setPaymentReference('');
  };

  const handleRemovePayment = (index: number) => {
    setPayments(payments.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!user || !supplierId || items.length === 0) return;

    try {
      await createPurchaseMutation.mutateAsync({
        supplierId,
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          cost: item.cost,
          landedCost: item.landedCost || 0,
        })),
        payments: payments.length > 0 ? payments : [{ method: 'Cash', amount: total }],
      });
      navigate('/purchases');
    } catch (error) {
      console.error('Create purchase error:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">إنشاء فاتورة شراء</h1>
        <p className="text-muted-foreground">تسجيل فاتورة شراء جديدة</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>بيانات الفاتورة</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="supplier">المورد</Label>
                {supplierId && (
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => navigate(`/suppliers/${supplierId}`)}
                    className="h-auto p-0"
                  >
                    عرض التفاصيل
                  </Button>
                )}
              </div>
              <select
                id="supplier"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="flex h-10 w-full appearance-none rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">اختر المورد</option>
                {suppliers?.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>العناصر</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            <div className="grid grid-cols-5 gap-4">
            <div className="space-y-2">
              <Label>المنتج</Label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="flex h-10 w-full appearance-none rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">اختر المنتج</option>
                {products?.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>الكمية</Label>
              <Input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
              />
            </div>
            <div className="space-y-2">
              <Label>التكلفة</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={cost}
                onChange={(e) => setCost(parseFloat(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-2">
              <Label>تكلفة إضافية</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={landedCost}
                onChange={(e) => setLandedCost(parseFloat(e.target.value) || 0)}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-2">
              <Label>&nbsp;</Label>
              <Button onClick={handleAddItem} className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                إضافة
              </Button>
            </div>
          </div>

          {items.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>المنتج</TableHead>
                  <TableHead>الكمية</TableHead>
                  <TableHead>التكلفة</TableHead>
                  <TableHead>تكلفة إضافية</TableHead>
                  <TableHead>الإجمالي</TableHead>
                  <TableHead>الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item, index) => {
                  const product = products?.find((p) => p.id === item.productId);
                  return (
                    <TableRow key={index}>
                      <TableCell>{product?.name ?? '-'}</TableCell>
                      <TableCell>{item.quantity}</TableCell>
                      <TableCell>{item.cost.toFixed(2)} EGP</TableCell>
                      <TableCell>{(item.landedCost || 0).toFixed(2)} EGP</TableCell>
                      <TableCell>{(item.cost * item.quantity + (item.landedCost || 0)).toFixed(2)} EGP</TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveItem(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}

          <div className="border-t pt-4 space-y-4">
            <div className="flex justify-end">
              <div className="w-64 space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">المجموع الفرعي:</span>
                  <span className="font-medium">{subtotal.toFixed(2)} EGP</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">الضريبة/التكلفة الإضافية:</span>
                  <span className="font-medium">{tax.toFixed(2)} EGP</span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="font-bold">الإجمالي:</span>
                  <span className="font-bold text-lg">{total.toFixed(2)} EGP</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>المدفوعات</CardTitle>
            <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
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
                    <Label htmlFor="paymentAmount">المبلغ</Label>
                    <Input
                      id="paymentAmount"
                      type="number"
                      step="0.01"
                      min="0"
                      max={remaining}
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                    />
                    <p className="text-sm text-muted-foreground">المتبقي: {remaining.toFixed(2)} EGP</p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="paymentMethod">طريقة الدفع</Label>
                    <select
                      id="paymentMethod"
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
                    <Label htmlFor="paymentReference">المرجع (اختياري)</Label>
                    <Input
                      id="paymentReference"
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      placeholder="رقم المرجع"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsPaymentDialogOpen(false)}>
                    إلغاء
                  </Button>
                  <Button onClick={handleAddPayment} disabled={paymentAmount <= 0 || paymentAmount > remaining}>
                    إضافة
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {payments.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>طريقة الدفع</TableHead>
                  <TableHead>المبلغ</TableHead>
                  <TableHead>المرجع</TableHead>
                  <TableHead>الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment, index) => (
                  <TableRow key={index}>
                    <TableCell>{payment.method}</TableCell>
                    <TableCell className="font-medium">{payment.amount.toFixed(2)} EGP</TableCell>
                    <TableCell>{payment.reference || '-'}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => handleRemovePayment(index)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-center text-muted-foreground py-4">لا توجد مدفوعات</p>
          )}
          <div className="border-t pt-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">إجمالي المدفوعات:</span>
              <span className="font-medium">{totalPaid.toFixed(2)} EGP</span>
            </div>
            <div className="flex justify-between">
              <span className={`font-bold ${remaining > 0 ? 'text-destructive' : ''}`}>المتبقي:</span>
              <span className={`font-bold text-lg ${remaining > 0 ? 'text-destructive' : ''}`}>
                {remaining.toFixed(2)} EGP
              </span>
            </div>
          </div>
          <div className="flex justify-end pt-4">
            <Button onClick={handleSubmit} disabled={!supplierId || items.length === 0 || createPurchaseMutation.isPending}>
              {createPurchaseMutation.isPending ? 'جاري الحفظ...' : 'حفظ الفاتورة'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

