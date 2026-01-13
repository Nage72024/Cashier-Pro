import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, FileSpreadsheet, FileText, TrendingUp, ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useTopProductsReport } from '@/hooks/queries/useReports';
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

export const TopProductsReportPage = () => {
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

  const { data: topProducts, isLoading } = useTopProductsReport(dateRange);

  const handleExport = () => {
    if (!topProducts || topProducts.length === 0) {
      window.alert('لا توجد بيانات للتصدير');
      return;
    }
    const exportData = topProducts.map((product, index) => ({
      الترتيب: index + 1,
      'اسم المنتج': product.productName,
      'الفئة': product.categoryName || '-',
      'المتغير': product.variantInfo || '-',
      'الكمية المباعة': product.totalQuantity,
      'إجمالي الإيرادات': product.totalRevenue.toFixed(2),
      'إجمالي التكلفة': product.totalCost.toFixed(2),
      'إجمالي الربح': product.totalProfit.toFixed(2),
    }));
    exportToCSV(exportData, `المنتجات_الأكثر_مبيعاً_${fromDate}_${toDate}`);
  };

  if (isLoading) {
    return <div className="container mx-auto py-6">جاري التحميل...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">المنتجات الأكثر مبيعاً</h1>
          <p className="text-muted-foreground">أفضل المنتجات مبيعاً حسب الكمية</p>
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
              <TrendingUp className="h-5 w-5" />
              أفضل {topProducts?.length || 0} منتج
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
          {topProducts && topProducts.length > 0 ? (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>الترتيب</TableHead>
                    <TableHead>اسم المنتج</TableHead>
                    <TableHead>الفئة</TableHead>
                    <TableHead>المتغير</TableHead>
                    <TableHead>الكمية المباعة</TableHead>
                    <TableHead>إجمالي الإيرادات</TableHead>
                    <TableHead>إجمالي التكلفة</TableHead>
                    <TableHead>إجمالي الربح</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topProducts.map((product, index) => (
                    <TableRow key={`${product.productId}-${product.variantId || 'base'}`}>
                      <TableCell>
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-bold">
                          {index + 1}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium">{product.productName}</TableCell>
                      <TableCell>{product.categoryName || '-'}</TableCell>
                      <TableCell>{product.variantInfo || '-'}</TableCell>
                      <TableCell className="font-medium">{product.totalQuantity}</TableCell>
                      <TableCell className="font-medium text-green-600">
                        {product.totalRevenue.toFixed(2)} EGP
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {product.totalCost.toFixed(2)} EGP
                      </TableCell>
                      <TableCell
                        className={cn(
                          'font-medium',
                          product.totalProfit >= 0 ? 'text-green-600' : 'text-red-600',
                        )}
                      >
                        {product.totalProfit >= 0 ? '+' : ''}
                        {product.totalProfit.toFixed(2)} EGP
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

