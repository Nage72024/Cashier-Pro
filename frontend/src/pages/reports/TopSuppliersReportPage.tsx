import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, FileSpreadsheet, FileText, Truck, ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useTopSuppliersReport } from '@/hooks/queries/useReports';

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

export const TopSuppliersReportPage = () => {
  const navigate = useNavigate();
  const [fromDate, setFromDate] = useState(() => {
    const today = new Date();
    today.setDate(today.getDate() - 30); // Last 30 days
    today.setHours(0, 0, 0, 0);
    return today.toISOString().split('T')[0];
  });
  const [toDate, setToDate] = useState(() => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    return today.toISOString().split('T')[0];
  });
  const [limit, setLimit] = useState(20);

  const dateRange = useMemo(
    () => ({
      from: fromDate ? new Date(fromDate).toISOString() : null,
      to: toDate ? new Date(toDate + 'T23:59:59').toISOString() : null,
      limit,
    }),
    [fromDate, toDate, limit],
  );

  const { data: topSuppliers, isLoading } = useTopSuppliersReport(dateRange);

  const handleExport = () => {
    if (!topSuppliers || topSuppliers.length === 0) {
      window.alert('لا توجد بيانات للتصدير');
      return;
    }
    const exportData = topSuppliers.map((supplier, index) => ({
      الترتيب: index + 1,
      'اسم المورد': supplier.supplierName,
      'الهاتف': supplier.phone || '-',
      'إجمالي المشتريات': supplier.totalAmount.toFixed(2),
      'عدد الفواتير': supplier.invoicesCount,
    }));
    exportToCSV(exportData, `الموردين_الأكثر_توريداً_${fromDate}_${toDate}`);
  };

  if (isLoading) {
    return <div className="container mx-auto py-6">جاري التحميل...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">الموردين الأكثر توريداً</h1>
          <p className="text-muted-foreground">أفضل الموردين حسب قيمة المشتريات</p>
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
              <label className="text-sm font-medium mb-2 block">عدد النتائج</label>
              <Input
                type="number"
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value) || 20)}
                min="1"
                max="100"
                className="w-full"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5" />
              أفضل {topSuppliers?.length || 0} مورد
            </CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleExport}>
                <FileText className="h-4 w-4 mr-2" />
                تصدير CSV
              </Button>
              <Button variant="outline" size="sm" onClick={handleExport}>
                <FileSpreadsheet className="h-4 w-4 mr-2" />
                تصدير Excel
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {topSuppliers && topSuppliers.length > 0 ? (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>الترتيب</TableHead>
                    <TableHead>اسم المورد</TableHead>
                    <TableHead>الهاتف</TableHead>
                    <TableHead>إجمالي المشتريات</TableHead>
                    <TableHead>عدد الفواتير</TableHead>
                    <TableHead>متوسط الفاتورة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topSuppliers.map((supplier, index) => (
                    <TableRow key={supplier.supplierId}>
                      <TableCell>
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold">
                          {index + 1}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium">{supplier.supplierName}</TableCell>
                      <TableCell>{supplier.phone || '-'}</TableCell>
                      <TableCell className="font-medium text-green-600">
                        {supplier.totalAmount.toFixed(2)} EGP
                      </TableCell>
                      <TableCell>{supplier.invoicesCount}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {supplier.invoicesCount > 0
                          ? (supplier.totalAmount / supplier.invoicesCount).toFixed(2)
                          : '0.00'}{' '}
                        EGP
                      </TableCell>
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
    </div>
  );
};

