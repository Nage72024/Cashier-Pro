import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, ArrowLeft, Truck } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useSuppliersReport } from '@/hooks/queries/useReports';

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

export const SuppliersReportPage = () => {
  const navigate = useNavigate();
  const [fromDate, setFromDate] = useState(() => {
    const today = new Date();
    today.setDate(today.getDate() - 30);
    today.setHours(0, 0, 0, 0);
    return today.toISOString().split('T')[0];
  });
  const [toDate, setToDate] = useState(() => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    return today.toISOString().split('T')[0];
  });

  const dateRange = useMemo(
    () => ({
      from: fromDate ? new Date(fromDate).toISOString() : null,
      to: toDate ? new Date(toDate + 'T23:59:59').toISOString() : null,
    }),
    [fromDate, toDate],
  );

  const { data: suppliersReport, isLoading } = useSuppliersReport(dateRange);

  const handleExport = () => {
    if (!suppliersReport || suppliersReport.length === 0) {
      window.alert('لا توجد بيانات للتصدير');
      return;
    }
    const exportData = suppliersReport.map((entry) => ({
      'التاريخ': new Date(entry.createdAt).toLocaleDateString('ar-EG'),
      'المورد': entry.supplier,
      'الوصف': entry.description || '-',
      'مدين': (entry.debit ?? 0).toFixed(2),
      'دائن': (entry.credit ?? 0).toFixed(2),
      'الرصيد': (entry.balance ?? 0).toFixed(2),
      'نوع المرجع': entry.referenceType || '-',
    }));
    exportToCSV(exportData, `تقرير_الموردين_${fromDate}_${toDate}`);
  };

  const totalDebit = useMemo(
    () => suppliersReport?.reduce((sum, entry) => sum + (entry.debit ?? 0), 0) ?? 0,
    [suppliersReport],
  );
  const totalCredit = useMemo(
    () => suppliersReport?.reduce((sum, entry) => sum + (entry.credit ?? 0), 0) ?? 0,
    [suppliersReport],
  );

  if (isLoading) {
    return <div className="container mx-auto py-6">جاري التحميل...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">تقرير الموردين</h1>
          <p className="text-muted-foreground">عرض حركات الموردين والحسابات</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate('/reports')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            رجوع
          </Button>
          <Button onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            تصدير CSV
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>فلاتر البحث</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="fromDate">من تاريخ</Label>
              <Input
                id="fromDate"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="toDate">إلى تاريخ</Label>
              <Input
                id="toDate"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>ملخص</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <p className="text-sm text-muted-foreground">إجمالي المدين</p>
              <p className="text-2xl font-bold text-red-600">{totalDebit.toFixed(2)} EGP</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">إجمالي الدائن</p>
              <p className="text-2xl font-bold text-green-600">{totalCredit.toFixed(2)} EGP</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">عدد الحركات</p>
              <p className="text-2xl font-bold">{suppliersReport?.length ?? 0}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>حركات الموردين</CardTitle>
          <CardDescription>عرض جميع حركات الموردين في الفترة المحددة</CardDescription>
        </CardHeader>
        <CardContent>
          {!suppliersReport || suppliersReport.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Truck className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>لا توجد حركات في الفترة المحددة</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>التاريخ</TableHead>
                    <TableHead>المورد</TableHead>
                    <TableHead>الوصف</TableHead>
                    <TableHead className="text-right">مدين</TableHead>
                    <TableHead className="text-right">دائن</TableHead>
                    <TableHead className="text-right">الرصيد</TableHead>
                    <TableHead>نوع المرجع</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {suppliersReport.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell>{new Date(entry.createdAt).toLocaleDateString('ar-EG')}</TableCell>
                      <TableCell className="font-medium">{entry.supplier}</TableCell>
                      <TableCell>{entry.description || '-'}</TableCell>
                      <TableCell className="text-right text-red-600">
                        {(entry.debit ?? 0) > 0 ? (entry.debit ?? 0).toFixed(2) : '-'}
                      </TableCell>
                      <TableCell className="text-right text-green-600">
                        {(entry.credit ?? 0) > 0 ? (entry.credit ?? 0).toFixed(2) : '-'}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {(entry.balance ?? 0).toFixed(2)} EGP
                      </TableCell>
                      <TableCell>{entry.referenceType || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

