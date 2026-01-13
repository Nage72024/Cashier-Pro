import { useState, useMemo } from 'react';
import { Search, Eye, Printer, X, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useInvoices, useVoidInvoice } from '@/hooks/queries/useSales';
import { useAuthStore } from '@/store/authStore';

export const SalesHistoryPage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFrom, setDateFrom] = useState<string>(
    new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
  );
  const [dateTo, setDateTo] = useState<string>(new Date().toISOString().split('T')[0]);
  const [showVoidDialog, setShowVoidDialog] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const voidInvoiceMutation = useVoidInvoice();

  const hasVoidPermission = user?.permissions?.includes('sales.void_invoice') ?? false;

  const { data: invoicesData, isLoading } = useInvoices({
    from: dateFrom ? new Date(dateFrom).toISOString() : null,
    to: dateTo ? new Date(dateTo + 'T23:59:59').toISOString() : null,
  });

  const filteredInvoices = useMemo(() => {
    if (!invoicesData?.items) return [];
    return invoicesData.items.filter(
      (invoice) =>
        invoice.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invoice.customer?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        '',
    );
  }, [invoicesData, searchTerm]);

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'Paid':
        return 'مدفوع';
      case 'Hold':
        return 'محفوظ';
      case 'Void':
        return 'ملغي';
      default:
        return status;
    }
  };

  const getStatusVariant = (status: string): 'default' | 'secondary' | 'destructive' => {
    switch (status) {
      case 'Paid':
        return 'default';
      case 'Hold':
        return 'secondary';
      case 'Void':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  const handleViewInvoice = (invoiceId: string) => {
    navigate(`/sales/invoices/${invoiceId}`);
  };

  const handlePrintInvoice = (invoiceId: string) => {
    navigate(`/sales/invoices/${invoiceId}?print=true`);
  };

  const handleVoidInvoice = (invoiceId: string) => {
    setSelectedInvoiceId(invoiceId);
    setShowVoidDialog(true);
  };

  const confirmVoidInvoice = async () => {
    if (!selectedInvoiceId || !user) return;

    try {
      await voidInvoiceMutation.mutateAsync({
        invoiceId: selectedInvoiceId,
        actorId: user.id,
        reason: voidReason || null,
      });
      setShowVoidDialog(false);
      setSelectedInvoiceId(null);
      setVoidReason('');
    } catch (error) {
      console.error('Failed to void invoice:', error);
    }
  };

  const totalSales = useMemo(() => {
    return filteredInvoices.reduce((sum, invoice) => sum + invoice.total, 0);
  }, [filteredInvoices]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">سجل المبيعات</h1>
          <p className="text-muted-foreground">عرض جميع الفواتير السابقة</p>
        </div>
        <Button variant="outline" onClick={() => navigate('/reports')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          رجوع
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="ابحث عن فاتورة..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pr-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2">
                <label className="text-sm text-muted-foreground">من:</label>
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-40"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-sm text-muted-foreground">إلى:</label>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-40"
                />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">جاري التحميل...</div>
          ) : (
            <>
              <div className="mb-4 flex justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">إجمالي المبيعات</p>
                  <p className="text-2xl font-bold">{totalSales.toFixed(2)} EGP</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">عدد الفواتير</p>
                  <p className="text-2xl font-bold">{filteredInvoices.length}</p>
                </div>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>رقم الفاتورة</TableHead>
                    <TableHead>التاريخ</TableHead>
                    <TableHead>العميل</TableHead>
                    <TableHead>الإجمالي</TableHead>
                    <TableHead>الحالة</TableHead>
                    <TableHead>الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInvoices.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        لا توجد فواتير
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredInvoices.map((invoice) => (
                      <TableRow key={invoice.id}>
                        <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                        <TableCell>
                          {new Date(invoice.createdAt).toLocaleDateString('ar-EG', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </TableCell>
                        <TableCell>{invoice.customer?.name ?? 'عميل عابر'}</TableCell>
                        <TableCell>{invoice.total.toFixed(2)} EGP</TableCell>
                        <TableCell>
                          <Badge variant={getStatusVariant(invoice.status)}>
                            {getStatusLabel(invoice.status)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewInvoice(invoice.id)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              عرض
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handlePrintInvoice(invoice.id)}
                            >
                              <Printer className="h-4 w-4 mr-1" />
                              طباعة
                            </Button>
                            {hasVoidPermission && invoice.status !== 'Void' && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleVoidInvoice(invoice.id)}
                                className="text-destructive hover:text-destructive"
                              >
                                <X className="h-4 w-4 mr-1" />
                                إلغاء
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>

      {/* Dialog لإلغاء الفاتورة */}
      <Dialog open={showVoidDialog} onOpenChange={setShowVoidDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>إلغاء الفاتورة</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>سبب الإلغاء (اختياري)</Label>
              <Textarea
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="أدخل سبب الإلغاء..."
                rows={3}
              />
            </div>
            <div className="bg-muted p-3 rounded-lg">
              <p className="text-sm text-muted-foreground">
                سيتم إلغاء هذه الفاتورة وإرجاع المخزون والمدفوعات تلقائياً.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowVoidDialog(false)}>
              إلغاء
            </Button>
            <Button
              variant="destructive"
              onClick={confirmVoidInvoice}
              disabled={voidInvoiceMutation.isPending}
            >
              {voidInvoiceMutation.isPending ? 'جاري الإلغاء...' : 'تأكيد الإلغاء'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

