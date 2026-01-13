import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileSpreadsheet, FileText, Search, ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePurchasesReport } from '@/hooks/queries/useReports';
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

export const PurchasesReportPage = () => {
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
  const [searchTerm, setSearchTerm] = useState('');

  const dateRange = useMemo(
    () => ({
      from: fromDate ? new Date(fromDate).toISOString() : null,
      to: toDate ? new Date(toDate + 'T23:59:59').toISOString() : null,
    }),
    [fromDate, toDate],
  );

  const { data: purchasesReport, isLoading } = usePurchasesReport(dateRange);

  const filteredPurchases = useMemo(() => {
    if (!purchasesReport?.purchases) return [];
    if (!searchTerm) return purchasesReport.purchases;
    const term = searchTerm.toLowerCase();
    return purchasesReport.purchases.filter(
      (purchase) =>
        purchase.invoiceNumber.toLowerCase().includes(term) ||
        purchase.supplierName.toLowerCase().includes(term),
    );
  }, [purchasesReport?.purchases, searchTerm]);

  const handleExportCSV = () => {
    if (!filteredPurchases || filteredPurchases.length === 0) {
      window.alert('لا توجد بيانات للتصدير');
      return;
    }
    const exportData = filteredPurchases.map((purchase) => ({
      'رقم الفاتورة': purchase.invoiceNumber,
      'المورد': purchase.supplierName,
      'الحالة': purchase.status,
      'الإجمالي': purchase.total.toFixed(2),
      'المدفوع': purchase.totalPaid.toFixed(2),
      'المتبقي': (purchase.total - purchase.totalPaid).toFixed(2),
      'عدد العناصر': purchase.itemsCount,
      'الكمية الإجمالية': purchase.totalQuantity,
      'التاريخ': new Date(purchase.createdAt).toLocaleString('ar-EG'),
    }));
    exportToCSV(exportData, `تقرير_المشتريات_${fromDate}_${toDate}`);
  };

  const handleExportExcel = () => {
    if (!filteredPurchases || filteredPurchases.length === 0) {
      window.alert('لا توجد بيانات للتصدير');
      return;
    }
    const exportData = filteredPurchases.map((purchase) => ({
      'رقم الفاتورة': purchase.invoiceNumber,
      'المورد': purchase.supplierName,
      'الحالة': purchase.status,
      'الإجمالي': purchase.total.toFixed(2),
      'المدفوع': purchase.totalPaid.toFixed(2),
      'المتبقي': (purchase.total - purchase.totalPaid).toFixed(2),
      'عدد العناصر': purchase.itemsCount,
      'الكمية الإجمالية': purchase.totalQuantity,
      'التاريخ': new Date(purchase.createdAt).toLocaleString('ar-EG'),
    }));
    exportToExcel(exportData, `تقرير_المشتريات_${fromDate}_${toDate}`);
  };

  if (isLoading) {
    return <div className="container mx-auto py-6">جاري التحميل...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">تقرير المشتريات</h1>
          <p className="text-muted-foreground">عرض تفصيلي للمشتريات</p>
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
            <div className="flex-1">
              <label className="text-sm font-medium mb-2 block">بحث</label>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="بحث (رقم فاتورة، مورد)..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pr-9"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {purchasesReport?.summary && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">إجمالي المشتريات</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{purchasesReport.summary.totalPurchases.toFixed(2)} EGP</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">إجمالي المدفوع</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{purchasesReport.summary.totalPaid.toFixed(2)} EGP</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium">إجمالي العناصر</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{purchasesReport.summary.totalItems}</div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>تفاصيل المشتريات</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleExportCSV}>
                <FileText className="h-4 w-4 mr-2" />
                تصدير CSV
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportExcel}>
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                تصدير Excel
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredPurchases && filteredPurchases.length > 0 ? (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>رقم الفاتورة</TableHead>
                    <TableHead>المورد</TableHead>
                    <TableHead>الحالة</TableHead>
                    <TableHead>الإجمالي</TableHead>
                    <TableHead>المدفوع</TableHead>
                    <TableHead>المتبقي</TableHead>
                    <TableHead>عدد العناصر</TableHead>
                    <TableHead>التاريخ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPurchases.map((purchase) => (
                    <TableRow key={purchase.id}>
                      <TableCell className="font-medium">{purchase.invoiceNumber}</TableCell>
                      <TableCell>{purchase.supplierName}</TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                            purchase.status === 'RECEIVED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : purchase.status === 'DRAFT'
                                ? 'bg-gray-100 text-gray-800'
                                : 'bg-amber-100 text-amber-800',
                          )}
                        >
                          {purchase.status === 'RECEIVED'
                            ? 'مستلمة'
                            : purchase.status === 'DRAFT'
                              ? 'مسودة'
                              : 'قيد المعالجة'}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium">{purchase.total.toFixed(2)} EGP</TableCell>
                      <TableCell>{purchase.totalPaid.toFixed(2)} EGP</TableCell>
                      <TableCell
                        className={cn(
                          purchase.total - purchase.totalPaid > 0 ? 'text-amber-600 font-medium' : 'text-emerald-600',
                        )}
                      >
                        {(purchase.total - purchase.totalPaid).toFixed(2)} EGP
                      </TableCell>
                      <TableCell>{purchase.itemsCount}</TableCell>
                      <TableCell>
                        {new Date(purchase.createdAt).toLocaleString('ar-EG', {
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
            <div className="text-center py-8 text-muted-foreground">لا توجد مشتريات</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

