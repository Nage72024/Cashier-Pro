import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, FileSpreadsheet, FileText, Search, ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useInventoryMovementsReport } from '@/hooks/queries/useReports';
import { useCatalogSearch } from '@/hooks/queries/useCatalog';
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

export const InventoryMovementReportPage = () => {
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
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<'all' | 'Sale' | 'Purchase' | 'Return' | 'Manual'>('all');

  const { data: searchResults = [] } = useCatalogSearch(searchTerm);

  const dateRange = useMemo(
    () => ({
      from: fromDate ? new Date(fromDate).toISOString() : null,
      to: toDate ? new Date(toDate + 'T23:59:59').toISOString() : null,
      productId: selectedProductId,
    }),
    [fromDate, toDate, selectedProductId],
  );

  const { data: movementsData, isLoading } = useInventoryMovementsReport(dateRange);

  const filteredMovements = useMemo(() => {
    if (!movementsData) return [];
    let filtered = movementsData;
    if (typeFilter !== 'all') {
      filtered = filtered.filter((movement) => movement.type === typeFilter);
    }
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (movement) =>
          movement.productName.toLowerCase().includes(term) ||
          movement.productSku?.toLowerCase().includes(term) ||
          false,
      );
    }
    return filtered;
  }, [movementsData, typeFilter, searchTerm]);

  const handleExport = () => {
    if (!filteredMovements || filteredMovements.length === 0) {
      window.alert('لا توجد بيانات للتصدير');
      return;
    }
    const exportData = filteredMovements.map((movement) => ({
      'التاريخ': new Date(movement.createdAt).toLocaleString('ar-EG'),
      'اسم المنتج': movement.productName,
      'SKU': movement.productSku || '-',
      'الفئة': movement.categoryName || '-',
      'المتغير': movement.variantInfo || '-',
      'الكمية': movement.quantity,
      'نوع الحركة': movement.type === 'Sale' ? 'بيع' : movement.type === 'Purchase' ? 'شراء' : movement.type === 'Return' ? 'إرجاع' : 'يدوي',
      'المرجع': movement.refId || '-',
    }));
    exportToCSV(exportData, `حركة_المخزون_${fromDate}_${toDate}`);
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'Sale':
        return 'بيع';
      case 'Purchase':
        return 'شراء';
      case 'Return':
        return 'إرجاع';
      case 'Manual':
        return 'يدوي';
      default:
        return type;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'Sale':
        return 'bg-red-100 text-red-800';
      case 'Purchase':
        return 'bg-green-100 text-green-800';
      case 'Return':
        return 'bg-blue-100 text-blue-800';
      case 'Manual':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return <div className="container mx-auto py-6">جاري التحميل...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">تقرير حركة المخزون</h1>
          <p className="text-muted-foreground">عرض جميع حركات المخزون</p>
        </div>
        <Button variant="outline" onClick={() => navigate('/reports')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          رجوع
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>فلترة</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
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
                <label className="text-sm font-medium mb-2 block">نوع الحركة</label>
                <Select value={typeFilter} onValueChange={(value) => setTypeFilter(value as typeof typeFilter)}>
                  <SelectTrigger>
                    <SelectValue placeholder="جميع الأنواع" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الأنواع</SelectItem>
                    <SelectItem value="Sale">بيع</SelectItem>
                    <SelectItem value="Purchase">شراء</SelectItem>
                    <SelectItem value="Return">إرجاع</SelectItem>
                    <SelectItem value="Manual">يدوي</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex-1 relative">
              <label className="text-sm font-medium mb-2 block">بحث عن منتج</label>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="بحث (اسم المنتج، SKU)..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    if (e.target.value && searchResults.length === 1) {
                      setSelectedProductId(searchResults[0].id);
                    } else if (!e.target.value) {
                      setSelectedProductId(null);
                    }
                  }}
                  className="pr-9"
                />
              </div>
              {searchTerm && searchResults.length > 0 && (
                <div className="absolute z-10 mt-1 w-full border rounded-lg bg-background max-h-48 overflow-y-auto">
                  {searchResults.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => {
                        setSelectedProductId(product.id);
                        setSearchTerm(product.name);
                      }}
                      className="w-full text-right px-4 py-2 hover:bg-muted transition-colors"
                    >
                      <div className="font-medium">{product.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {product.sku ? `SKU: ${product.sku}` : ''}
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {selectedProductId && (
                <div className="text-xs text-muted-foreground mt-1">
                  المنتج المحدد: {searchResults.find((p) => p.id === selectedProductId)?.name || searchTerm}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>حركات المخزون ({filteredMovements.length})</CardTitle>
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
          {filteredMovements && filteredMovements.length > 0 ? (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>التاريخ</TableHead>
                    <TableHead>اسم المنتج</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>الفئة</TableHead>
                    <TableHead>المتغير</TableHead>
                    <TableHead>الكمية</TableHead>
                    <TableHead>نوع الحركة</TableHead>
                    <TableHead>المرجع</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMovements.map((movement) => (
                    <TableRow key={movement.id}>
                      <TableCell>
                        {new Date(movement.createdAt).toLocaleString('ar-EG', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </TableCell>
                      <TableCell className="font-medium">{movement.productName}</TableCell>
                      <TableCell>{movement.productSku || '-'}</TableCell>
                      <TableCell>{movement.categoryName || '-'}</TableCell>
                      <TableCell>{movement.variantInfo || '-'}</TableCell>
                      <TableCell
                        className={cn(
                          'font-medium',
                          movement.quantity > 0 ? 'text-green-600' : 'text-red-600',
                        )}
                      >
                        {movement.quantity > 0 ? '+' : ''}
                        {movement.quantity}
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                            getTypeColor(movement.type),
                          )}
                        >
                          {getTypeLabel(movement.type)}
                        </span>
                      </TableCell>
                      <TableCell>{movement.refId || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">لا توجد حركات</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

