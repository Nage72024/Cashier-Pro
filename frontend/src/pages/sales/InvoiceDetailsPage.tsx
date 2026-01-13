import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { Printer, ArrowRight, Ban, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { useInvoice, useVoidInvoice } from '@/hooks/queries/useSales';
import { useAuthStore } from '@/store/authStore';
import { InvoiceStatusBadge } from '@/components/sales/InvoiceStatusBadge';
import { VoidInvoiceDialog } from '@/components/sales/VoidInvoiceDialog';
import { PrintPreviewModal } from '@/components/sales/PrintPreviewModal';
import { hardwareApi, settingsApi } from '@/lib/ipcApi';
import { generateReceiptContent } from '@/utils/receiptTemplate';

export const InvoiceDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuthStore();

  const { data: invoice, isLoading } = useInvoice(id ?? null);
  const voidInvoiceMutation = useVoidInvoice();

  const [showVoidDialog, setShowVoidDialog] = useState(false);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  const [printSettings, setPrintSettings] = useState<any>(null);

  const shouldPrint = searchParams.get('print') === 'true';

  // Load print settings
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const settings = await settingsApi.printGet();
        setPrintSettings(settings);
      } catch (error) {
        console.error('Failed to load print settings:', error);
      }
    };
    loadSettings();
  }, []);

  // Auto-print if print parameter is present
  useEffect(() => {
    if (shouldPrint && invoice && !isLoading && printSettings) {
      setTimeout(() => {
        handlePrint('thermal');
      }, 500);
    }
  }, [shouldPrint, invoice, isLoading, printSettings]);

  const handlePrint = async (paperSize: 'thermal' | 'a4') => {
    if (!invoice) return;

    const receiptContent = generateReceiptContent(invoice, {
      headerMessage: printSettings?.headerMessage,
      footerMessage: printSettings?.footerMessage,
      paperSize,
    });

    try {
      if (paperSize === 'thermal') {
        // Try hardware printing first
        await hardwareApi.print({ content: receiptContent });
        toast({
          title: 'تمت الطباعة',
          description: 'تم طباعة الفاتورة بنجاح',
        });
      } else {
        // Browser print for A4
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(receiptContent);
          printWindow.document.close();
          printWindow.print();
        }
      }
    } catch (error) {
      console.error('Print error:', error);
      
      // Fallback to browser print
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        if (paperSize === 'thermal') {
          printWindow.document.write(`
            <html>
              <head>
                <title>فاتورة ${invoice.invoiceNumber}</title>
                <style>
                  body { font-family: monospace; white-space: pre-wrap; padding: 20px; direction: rtl; }
                </style>
              </head>
              <body>${receiptContent}</body>
            </html>
          `);
        } else {
          printWindow.document.write(receiptContent);
        }
        printWindow.document.close();
        printWindow.print();
      }
    }
  };

  const handleVoid = async (reason: string) => {
    if (!invoice || !user) return;

    try {
      await voidInvoiceMutation.mutateAsync({
        invoiceId: invoice.id,
        actorId: user.id,
        reason: reason || null,
      });

      toast({
        title: 'تم إلغاء الفاتورة',
        description: `تم إلغاء الفاتورة رقم ${invoice.invoiceNumber} بنجاح`,
      });

      setShowVoidDialog(false);
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'فشل إلغاء الفاتورة',
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-muted-foreground">جاري التحميل...</div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-muted-foreground">الفاتورة غير موجودة</div>
      </div>
    );
  }

  const canVoid = invoice.status === 'Paid' && user;
  const canRefund = invoice.status === 'Paid' && user;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">تفاصيل الفاتورة</h1>
          <p className="text-muted-foreground">فاتورة رقم: {invoice.invoiceNumber}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate('/sales/invoices')}>
            <ArrowRight className="h-4 w-4 mr-2" />
            العودة للقائمة
          </Button>
          {canVoid && (
            <Button
              variant="outline"
              onClick={() => setShowVoidDialog(true)}
              className="text-red-600 hover:text-red-700"
            >
              <Ban className="h-4 w-4 mr-2" />
              إلغاء الفاتورة
            </Button>
          )}
          {canRefund && (
            <Button
              variant="outline"
              onClick={() => navigate(`/sales/returns?invoiceId=${invoice.id}`)}
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              استرجاع
            </Button>
          )}
          <Button onClick={() => setShowPrintPreview(true)}>
            <Printer className="h-4 w-4 mr-2" />
            طباعة الفاتورة
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>معلومات الفاتورة</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">رقم الفاتورة</p>
              <p className="font-medium">{invoice.invoiceNumber}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">التاريخ</p>
              <p className="font-medium">
                {new Date(invoice.createdAt).toLocaleString('ar-EG', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">النوع</p>
              <p className="font-medium">{invoice.type}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">الحالة</p>
              <InvoiceStatusBadge status={invoice.status} />
            </div>
            {invoice.storeMode && (
              <div>
                <p className="text-sm text-muted-foreground">وضع المتجر</p>
                <p className="font-medium">{invoice.storeMode}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>معلومات العميل</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {invoice.customer ? (
              <>
                <div>
                  <p className="text-sm text-muted-foreground">الاسم</p>
                  <p className="font-medium">{invoice.customer.name}</p>
                </div>
                {invoice.customer.phone && (
                  <div>
                    <p className="text-sm text-muted-foreground">الهاتف</p>
                    <p className="font-medium">{invoice.customer.phone}</p>
                  </div>
                )}
                {invoice.customer.email && (
                  <div>
                    <p className="text-sm text-muted-foreground">البريد الإلكتروني</p>
                    <p className="font-medium">{invoice.customer.email}</p>
                  </div>
                )}
                {invoice.customer.address && (
                  <div>
                    <p className="text-sm text-muted-foreground">العنوان</p>
                    <p className="font-medium">{invoice.customer.address}</p>
                  </div>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">عميل عابر</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>المنتجات</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>المنتج</TableHead>
                <TableHead>الكمية</TableHead>
                <TableHead>السعر</TableHead>
                <TableHead>الإجمالي</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoice.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className="font-medium">{item.product.name}</div>
                    {item.product.sku && (
                      <div className="text-xs text-muted-foreground">SKU: {item.product.sku}</div>
                    )}
                    {item.modifiers && item.modifiers.length > 0 && (
                      <div className="text-xs text-muted-foreground mt-1">
                        إضافات: {item.modifiers.map((m) => m.name).join(', ')}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>{item.quantity}</TableCell>
                  <TableCell>{item.price.toFixed(2)} EGP</TableCell>
                  <TableCell>{(item.quantity * item.price).toFixed(2)} EGP</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>المدفوعات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {invoice.payments && invoice.payments.length > 0 ? (
                invoice.payments.map((payment) => (
                  <div key={payment.id} className="flex items-center justify-between">
                    <span className="text-sm">{payment.method}</span>
                    <span className="font-medium">{payment.amount.toFixed(2)} EGP</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">لا توجد مدفوعات</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>الملخص</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">المجموع الفرعي</span>
              <span className="font-medium">{invoice.subtotal.toFixed(2)} EGP</span>
            </div>
            {invoice.tax > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">الضريبة</span>
                <span className="font-medium">{invoice.tax.toFixed(2)} EGP</span>
              </div>
            )}
            {invoice.subtotal !== invoice.total && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">الخصم</span>
                <span className="font-medium text-red-600">
                  -{(invoice.subtotal - invoice.total + invoice.tax).toFixed(2)} EGP
                </span>
              </div>
            )}
            <div className="flex items-center justify-between border-t pt-2">
              <span className="text-lg font-bold">الإجمالي</span>
              <span className="text-lg font-bold">{invoice.total.toFixed(2)} EGP</span>
            </div>
            {invoice.pointsEarned > 0 && (
              <div className="flex items-center justify-between text-emerald-600">
                <span className="text-sm">نقاط الولاء المكتسبة</span>
                <span className="font-medium">{invoice.pointsEarned}</span>
              </div>
            )}
            {invoice.pointsRedeemed > 0 && (
              <div className="flex items-center justify-between text-amber-600">
                <span className="text-sm">نقاط الولاء المستخدمة</span>
                <span className="font-medium">{invoice.pointsRedeemed}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Dialogs */}
      <VoidInvoiceDialog
        open={showVoidDialog}
        onOpenChange={setShowVoidDialog}
        onConfirm={handleVoid}
        invoiceNumber={invoice.invoiceNumber}
        isLoading={voidInvoiceMutation.isPending}
      />

      <PrintPreviewModal
        open={showPrintPreview}
        onOpenChange={setShowPrintPreview}
        invoice={invoice}
        onPrint={handlePrint}
        settings={printSettings}
      />
    </div>
  );
};

