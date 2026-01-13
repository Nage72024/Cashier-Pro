import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, FileSpreadsheet, FileText, Calendar, ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useSalesReport } from '@/hooks/queries/useReports';
import { cn } from '@/lib/utils';

const exportToCSV = (data: any[], filename: string) => {
  if (!data || data.length === 0) {
    window.alert('لا توجد بيانات للتصدير');
    return;
  }

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map((row) =>
      headers
        .map((header) => {
          const value = row[header];
          if (value === null || value === undefined) return '';
          if (typeof value === 'object') return JSON.stringify(value);
          return String(value).replace(/"/g, '""');
        })
        .map((v) => `"${v}"`)
        .join(','),
    ),
  ].join('\n');

  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const exportToExcel = (data: any[], filename: string) => {
  if (!data || data.length === 0) {
    window.alert('لا توجد بيانات للتصدير');
    return;
  }

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join('\t'),
    ...data.map((row) =>
      headers
        .map((header) => {
          const value = row[header];
          if (value === null || value === undefined) return '';
          if (typeof value === 'object') return JSON.stringify(value);
          return String(value);
        })
        .join('\t'),
    ),
  ].join('\n');

  const blob = new Blob(['\ufeff' + csvContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.xls`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const SalesReportPage = () => {
  const navigate = useNavigate();
  const [fromDate, setFromDate] = useState(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today.toISOString().split('T')[0];
  });
  const [toDate, setToDate] = useState(() => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    return today.toISOString().split('T')[0];
  });
  const [viewMode, setViewMode] = useState<'daily' | 'monthly' | 'invoices'>('daily');

  const dateRange = useMemo(
    () => ({
      from: fromDate ? new Date(fromDate).toISOString() : null,
      to: toDate ? new Date(toDate + 'T23:59:59').toISOString() : null,
    }),
    [fromDate, toDate],
  );

  const { data: salesReport, isLoading } = useSalesReport(dateRange);

  const handleExportDaily = () => {
    if (!salesReport?.dailySales || salesReport.dailySales.length === 0) {
      window.alert('لا توجد بيانات للتصدير');
      return;
    }
    const exportData = salesReport.dailySales.map((item) => ({
      التاريخ: item.date,
      'إجمالي المبيعات': item.total.toFixed(2),
      'عدد الفواتير': item.count,
    }));
    exportToCSV(exportData, `مبيعات_يومية_${fromDate}_${toDate}`);
  };

  const handleExportMonthly = () => {
    if (!salesReport?.monthlySales || salesReport.monthlySales.length === 0) {
      window.alert('لا توجد بيانات للتصدير');
      return;
    }
    const exportData = salesReport.monthlySales.map((item) => ({
      الشهر: item.month,
      'إجمالي المبيعات': item.total.toFixed(2),
      'عدد الفواتير': item.count,
    }));
    exportToCSV(exportData, `مبيعات_شهرية_${fromDate}_${toDate}`);
  };

  const handleExportInvoices = () => {
    if (!salesReport?.invoices || salesReport.invoices.length === 0) {
      window.alert('لا توجد بيانات للتصدير');
      return;
    }
    const exportData = salesReport.invoices.map((invoice) => ({
      'رقم الفاتورة': invoice.invoiceNumber,
      'العميل': invoice.customer?.name || '-',
      'الإجمالي': invoice.total.toFixed(2),
      'الضريبة': invoice.tax.toFixed(2),
      'الحالة': invoice.status,
      'عدد العناصر': invoice.itemsCount,
      'الكمية الإجمالية': invoice.totalQuantity,
      'التاريخ': new Date(invoice.createdAt).toLocaleString('ar-EG'),
    }));
    exportToCSV(exportData, `فواتير_المبيعات_${fromDate}_${toDate}`);
  };

  const totalRevenue = salesReport?.revenueByStatus.reduce((sum, item) => sum + item.total, 0) ?? 0;
  const totalTax = salesReport?.revenueByStatus.reduce((sum, item) => sum + item.tax, 0) ?? 0;
  const totalInvoices = salesReport?.invoices.length ?? 0;

  if (isLoading) {
    return <div className="container mx-auto py-6">جاري التحميل...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">تقرير المبيعات</h1>
          <p className="text-muted-foreground">مبيعات يومية/شهرية مع تفاصيل</p>
        </div>
        <Button variant="outline" onClick={() => navigate('/reports')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          رجوع
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>فلترة التاريخ</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">من تاريخ</label>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">إلى تاريخ</label>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant={viewMode === 'daily' ? 'default' : 'outline'}
                onClick={() => setViewMode('daily')}
              >
                يومي
              </Button>
              <Button
                variant={viewMode === 'monthly' ? 'default' : 'outline'}
                onClick={() => setViewMode('monthly')}
              >
                شهري
              </Button>
              <Button
                variant={viewMode === 'invoices' ? 'default' : 'outline'}
                onClick={() => setViewMode('invoices')}
              >
                الفواتير
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">إجمالي المبيعات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalRevenue.toFixed(2)} EGP</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">إجمالي الضريبة</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTax.toFixed(2)} EGP</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">عدد الفواتير</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalInvoices}</div>
          </CardContent>
        </Card>
      </div>

      {viewMode === 'daily' && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>المبيعات اليومية</CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleExportDaily}>
                  <FileText className="h-4 w-4 mr-2" />
                  تصدير CSV
                </Button>
                <Button variant="outline" size="sm" onClick={handleExportDaily}>
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  تصدير Excel
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {salesReport?.dailySales && salesReport.dailySales.length > 0 ? (
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>التاريخ</TableHead>
                      <TableHead>إجمالي المبيعات</TableHead>
                      <TableHead>عدد الفواتير</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {salesReport.dailySales.map((day, index) => (
                      <TableRow key={index}>
                        <TableCell>{new Date(day.date).toLocaleDateString('ar-EG')}</TableCell>
                        <TableCell className="font-medium">{day.total.toFixed(2)} EGP</TableCell>
                        <TableCell>{day.count}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">لا توجد بيانات</div>
            )}
          </CardContent>
        </Card>
      )}

      {viewMode === 'monthly' && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>المبيعات الشهرية</CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleExportMonthly}>
                  <FileText className="h-4 w-4 mr-2" />
                  تصدير CSV
                </Button>
                <Button variant="outline" size="sm" onClick={handleExportMonthly}>
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  تصدير Excel
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {salesReport?.monthlySales && salesReport.monthlySales.length > 0 ? (
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>الشهر</TableHead>
                      <TableHead>إجمالي المبيعات</TableHead>
                      <TableHead>عدد الفواتير</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {salesReport.monthlySales.map((month, index) => (
                      <TableRow key={index}>
                        <TableCell>{month.month}</TableCell>
                        <TableCell className="font-medium">{month.total.toFixed(2)} EGP</TableCell>
                        <TableCell>{month.count}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">لا توجد بيانات</div>
            )}
          </CardContent>
        </Card>
      )}

      {viewMode === 'invoices' && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>تفاصيل الفواتير</CardTitle>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleExportInvoices}>
                  <FileText className="h-4 w-4 mr-2" />
                  تصدير CSV
                </Button>
                <Button variant="outline" size="sm" onClick={handleExportInvoices}>
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  تصدير Excel
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {salesReport?.invoices && salesReport.invoices.length > 0 ? (
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>رقم الفاتورة</TableHead>
                      <TableHead>العميل</TableHead>
                      <TableHead>الإجمالي</TableHead>
                      <TableHead>الضريبة</TableHead>
                      <TableHead>الحالة</TableHead>
                      <TableHead>عدد العناصر</TableHead>
                      <TableHead>التاريخ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {salesReport.invoices.map((invoice) => (
                      <TableRow key={invoice.id}>
                        <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                        <TableCell>{invoice.customer?.name || '-'}</TableCell>
                        <TableCell>{invoice.total.toFixed(2)} EGP</TableCell>
                        <TableCell>{invoice.tax.toFixed(2)} EGP</TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                              invoice.status === 'Paid'
                                ? 'bg-emerald-100 text-emerald-800'
                                : invoice.status === 'Hold'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-gray-100 text-gray-800',
                            )}
                          >
                            {invoice.status === 'Paid' ? 'مدفوعة' : invoice.status === 'Hold' ? 'محفوظة' : 'ملغاة'}
                          </span>
                        </TableCell>
                        <TableCell>{invoice.itemsCount}</TableCell>
                        <TableCell>
                          {new Date(invoice.createdAt).toLocaleString('ar-EG', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">لا توجد فواتير</div>
            )}
          </CardContent>
        </Card>
      )}

      {salesReport?.paymentsByMethod && salesReport.paymentsByMethod.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>المدفوعات حسب الطريقة</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>طريقة الدفع</TableHead>
                    <TableHead>المبلغ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {salesReport.paymentsByMethod.map((payment, index) => (
                    <TableRow key={index}>
                      <TableCell>{payment.method}</TableCell>
                      <TableCell className="font-medium">{payment.amount.toFixed(2)} EGP</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

