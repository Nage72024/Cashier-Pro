import { useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useStockList, useStockMovementsGlobal } from '@/hooks/queries/useInventory';
import type { ListStockParams, ListMovementsParams } from '@/lib/ipcApi/inventory';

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

  // For Excel, we'll use CSV format with .xlsx extension
  // In a real implementation, you might want to use a library like xlsx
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

export const InventoryExportTab = () => {
  const [exporting, setExporting] = useState<string | null>(null);

  const { data: stockData } = useStockList({ limit: 10000 });
  const { data: movementsData } = useStockMovementsGlobal({ limit: 10000 });

  const handleExportStock = async (format: 'csv' | 'excel') => {
    if (!stockData?.items || stockData.items.length === 0) {
      window.alert('لا توجد بيانات مخزون للتصدير');
      return;
    }

    setExporting(`stock-${format}`);
    try {
      const exportData = stockData.items.map((item) => ({
        'اسم المنتج': item.name,
        'SKU': item.sku || '',
        'الباركود': item.barcode || '',
        'الفئة': item.categoryName || '',
        'الكمية': item.quantity,
        'حالة المخزون': item.stockStatus === 'IN_STOCK' ? 'متوفر' : item.stockStatus === 'LOW_STOCK' ? 'منخفض' : 'منعدم',
        'حد إعادة الطلب': item.minReorderLevel,
        'السعر': item.price,
        'التكلفة': item.cost,
      }));

      if (format === 'csv') {
        exportToCSV(exportData, `مخزون_${new Date().toISOString().split('T')[0]}`);
      } else {
        exportToExcel(exportData, `مخزون_${new Date().toISOString().split('T')[0]}`);
      }
    } catch (error) {
      window.alert('حدث خطأ أثناء التصدير');
    } finally {
      setExporting(null);
    }
  };

  const handleExportMovements = async (format: 'csv' | 'excel') => {
    if (!movementsData?.items || movementsData.items.length === 0) {
      window.alert('لا توجد حركات مخزون للتصدير');
      return;
    }

    setExporting(`movements-${format}`);
    try {
      const exportData = movementsData.items.map((movement) => ({
        'التاريخ': new Date(movement.createdAt).toLocaleString('ar-EG'),
        'اسم المنتج': movement.productName || '',
        'SKU': movement.productSku || '',
        'المتغير': movement.variantInfo || '',
        'الكمية': movement.quantity,
        'نوع الحركة': movement.type,
        'المرجع': movement.refId || '',
      }));

      if (format === 'csv') {
        exportToCSV(exportData, `حركات_مخزون_${new Date().toISOString().split('T')[0]}`);
      } else {
        exportToExcel(exportData, `حركات_مخزون_${new Date().toISOString().split('T')[0]}`);
      }
    } catch (error) {
      window.alert('حدث خطأ أثناء التصدير');
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>تصدير المخزون</CardTitle>
          <CardDescription>تصدير بيانات المخزون وحركات المخزون بصيغ CSV أو Excel</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-4">تصدير قائمة المخزون</h3>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => handleExportStock('csv')}
                  disabled={exporting === 'stock-csv'}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  {exporting === 'stock-csv' ? 'جاري التصدير...' : 'تصدير CSV'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleExportStock('excel')}
                  disabled={exporting === 'stock-excel'}
                >
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  {exporting === 'stock-excel' ? 'جاري التصدير...' : 'تصدير Excel'}
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                سيتم تصدير جميع المنتجات في المخزون مع معلومات الكميات والحالة
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-4">تصدير سجل الحركات</h3>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => handleExportMovements('csv')}
                  disabled={exporting === 'movements-csv'}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  {exporting === 'movements-csv' ? 'جاري التصدير...' : 'تصدير CSV'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleExportMovements('excel')}
                  disabled={exporting === 'movements-excel'}
                >
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  {exporting === 'movements-excel' ? 'جاري التصدير...' : 'تصدير Excel'}
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                سيتم تصدير جميع حركات المخزون مع تفاصيل كل حركة
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
