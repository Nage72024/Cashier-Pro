import { useState, useEffect } from 'react';
import { Search, ArrowLeft, RotateCcw } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useInvoice, useCreateRefund } from '@/hooks/queries/useSales';
import { useAuthStore } from '@/store/authStore';
import { useShiftStatus } from '@/hooks/queries/useShifts';
import { InvoiceStatusBadge } from '@/components/sales/InvoiceStatusBadge';
import { RefundItemsTable } from '@/components/sales/RefundItemsTable';

export const ReturnsPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { user } = useAuthStore();

  const [invoiceId, setInvoiceId] = useState(searchParams.get('invoiceId') || '');
  const [searchInvoiceNumber, setSearchInvoiceNumber] = useState('');
  const [refundItems, setRefundItems] = useState<
    Array<{ invoiceItemId: string; quantity: number; amount: number }>
  >([]);
  const [refundReason, setRefundReason] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');

  const { data: invoice, isLoading: isLoadingInvoice } = useInvoice(invoiceId || null);
  const { data: shiftStatus } = useShiftStatus();
  const createRefundMutation = useCreateRefund();

  // Load invoice from URL parameter
  useEffect(() => {
    const urlInvoiceId = searchParams.get('invoiceId');
    if (urlInvoiceId) {
      setInvoiceId(urlInvoiceId);
    }
  }, [searchParams]);

  const handleSearch = async () => {
    if (!searchInvoiceNumber.trim()) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال رقم الفاتورة',
        variant: 'destructive',
      });
      return;
    }

    // In a real implementation, you would search by invoice number
    // For now, we'll just show a message
    toast({
      title: 'بحث',
      description: 'للبحث، يرجى إدخال معرف الفاتورة مباشرة في URL',
    });
  };

  const handleRefund = async () => {
    if (!invoice || !user) return;

    if (refundItems.length === 0) {
      toast({
        title: 'خطأ',
        description: 'يرجى اختيار المنتجات المراد استرجاعها',
        variant: 'destructive',
      });
      return;
    }

    const totalRefund = refundItems.reduce((sum, item) => sum + item.amount, 0);

    if (totalRefund <= 0) {
      toast({
        title: 'خطأ',
        description: 'مبلغ الاسترجاع يجب أن يكون أكبر من صفر',
        variant: 'destructive',
      });
      return;
    }

    try {
      await createRefundMutation.mutateAsync({
        invoiceId: invoice.id,
        items: refundItems,
        payments: [
          {
            method: paymentMethod,
            amount: totalRefund,
          },
        ],
        reason: refundReason || undefined,
        actorId: user.id,
        shiftId: shiftStatus?.id || null,
      });

      toast({
        title: 'تم الاسترجاع',
        description: `تم استرجاع المنتجات بنجاح بقيمة ${totalRefund.toFixed(2)} EGP`,
      });

      // Reset and navigate
      setInvoiceId('');
      setRefundItems([]);
      setRefundReason('');
      navigate('/sales/invoices');
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل إتمام عملية الاسترجاع',
        variant: 'destructive',
      });
    }
  };

  const totalRefundAmount = refundItems.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="flex h-screen flex-col bg-background">
      <header className="border-b bg-card p-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/sales/invoices')}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-2xl font-bold">استرجاع المنتجات</h1>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Search Card */}
          {!invoice && (
            <Card>
              <CardHeader>
                <CardTitle>البحث عن الفاتورة</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="invoice">رقم الفاتورة أو معرفها</Label>
                  <div className="flex gap-2">
                    <Input
                      id="invoice"
                      placeholder="أدخل رقم الفاتورة أو معرفها..."
                      value={searchInvoiceNumber}
                      onChange={(e) => setSearchInvoiceNumber(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleSearch();
                        }
                      }}
                    />
                    <Button onClick={handleSearch}>
                      <Search className="h-4 w-4 mr-2" />
                      بحث
                    </Button>
                  </div>
                </div>
                
                <div className="border-t pt-4">
                  <p className="text-sm text-muted-foreground">
                    أو أدخل معرف الفاتورة مباشرة:
                  </p>
                  <div className="flex gap-2 mt-2">
                    <Input
                      placeholder="معرف الفاتورة (ID)..."
                      value={invoiceId}
                      onChange={(e) => setInvoiceId(e.target.value)}
                    />
                    <Button
                      onClick={() => {
                        if (invoiceId.trim()) {
                          // Trigger fetch by setting the ID
                          setInvoiceId(invoiceId.trim());
                        }
                      }}
                    >
                      تحميل
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Loading */}
          {isLoadingInvoice && (
            <div className="text-center py-8">
              <div className="text-muted-foreground">جاري تحميل الفاتورة...</div>
            </div>
          )}

          {/* Invoice Details */}
          {invoice && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>تفاصيل الفاتورة</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">رقم الفاتورة</p>
                      <p className="font-medium">{invoice.invoiceNumber}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">التاريخ</p>
                      <p className="font-medium">
                        {new Date(invoice.createdAt).toLocaleDateString('ar-EG')}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">العميل</p>
                      <p className="font-medium">{invoice.customer?.name || 'عميل عابر'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">الحالة</p>
                      <InvoiceStatusBadge status={invoice.status} />
                    </div>
                  </div>

                  {invoice.status !== 'Paid' && (
                    <div className="mt-4 p-3 bg-amber-50 text-amber-800 rounded-lg text-sm">
                      تنبيه: يمكن فقط استرجاع المنتجات من الفواتير المدفوعة
                    </div>
                  )}
                </CardContent>
              </Card>

              {invoice.status === 'Paid' && (
                <>
                  <Card>
                    <CardHeader>
                      <CardTitle>اختيار المنتجات للاسترجاع</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <RefundItemsTable items={invoice.items} onItemsChange={setRefundItems} />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>تفاصيل الاسترجاع</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="reason">سبب الاسترجاع (اختياري)</Label>
                        <Input
                          id="reason"
                          placeholder="أدخل سبب الاسترجاع..."
                          value={refundReason}
                          onChange={(e) => setRefundReason(e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="paymentMethod">طريقة الإرجاع</Label>
                        <select
                          id="paymentMethod"
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <option value="cash">نقدي</option>
                          <option value="card">بطاقة</option>
                          <option value="credit">رصيد للعميل</option>
                        </select>
                      </div>

                      <div className="border-t pt-4">
                        <div className="flex items-center justify-between text-lg font-bold">
                          <span>إجمالي الاسترجاع</span>
                          <span className="text-red-600">{totalRefundAmount.toFixed(2)} EGP</span>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          onClick={() => {
                            setInvoiceId('');
                            setRefundItems([]);
                            setRefundReason('');
                          }}
                        >
                          إلغاء
                        </Button>
                        <Button
                          onClick={handleRefund}
                          disabled={
                            refundItems.length === 0 ||
                            totalRefundAmount === 0 ||
                            createRefundMutation.isPending
                          }
                          className="bg-red-600 hover:bg-red-700"
                        >
                          <RotateCcw className="h-4 w-4 mr-2" />
                          {createRefundMutation.isPending ? 'جاري الاسترجاع...' : 'تأكيد الاسترجاع'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

