import { useState, useMemo } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { usePurchases } from '@/hooks/queries/usePurchases';
import { useSuppliers } from '@/hooks/queries/useSuppliers';

export const PurchasesListPage = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [supplierId, setSupplierId] = useState<string>('');
  const [status, setStatus] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  const { data: suppliers } = useSuppliers();

  const filter = useMemo(() => {
    const f: {
      supplierId?: string | null;
      status?: string | null;
      from?: string | null;
      to?: string | null;
    } = {};

    if (supplierId) f.supplierId = supplierId;
    if (status) f.status = status;
    if (dateFrom) f.from = new Date(dateFrom).toISOString();
    if (dateTo) f.to = new Date(dateTo + 'T23:59:59').toISOString();

    return Object.keys(f).length > 0 ? f : undefined;
  }, [supplierId, status, dateFrom, dateTo]);

  const { data: purchases, isLoading } = usePurchases(filter);

  const filteredPurchases = purchases?.filter(
    (p) =>
      p.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.supplier.name.toLowerCase().includes(searchTerm.toLowerCase()),
  ) ?? [];

  const handleResetFilters = () => {
    setSupplierId('');
    setStatus('');
    setDateFrom('');
    setDateTo('');
    setSearchTerm('');
  };

  const getPaymentStatusLabel = (status: 'PAID' | 'PARTIAL' | 'UNPAID') => {
    switch (status) {
      case 'PAID':
        return 'مسدّد';
      case 'PARTIAL':
        return 'جزئي';
      case 'UNPAID':
        return 'غير مسدد';
      default:
        return 'غير معروف';
    }
  };

  const getPaymentStatusVariant = (status: 'PAID' | 'PARTIAL' | 'UNPAID'): 'default' | 'secondary' | 'destructive' => {
    switch (status) {
      case 'PAID':
        return 'default';
      case 'PARTIAL':
        return 'secondary';
      case 'UNPAID':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">أوامر الشراء</h1>
          <p className="text-muted-foreground">إدارة أوامر الشراء</p>
        </div>
        <Button onClick={() => navigate('/purchases/new')}>
          <Plus className="h-4 w-4 mr-2" />
          إضافة أمر شراء
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="ابحث عن أمر شراء..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pr-10"
                />
              </div>
              {(supplierId || status || dateFrom || dateTo) && (
                <Button variant="outline" size="sm" onClick={handleResetFilters}>
                  <X className="h-4 w-4 mr-2" />
                  إعادة تعيين
                </Button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="supplier">المورد</Label>
                <select
                  id="supplier"
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="flex h-10 w-full appearance-none rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <option value="">جميع الموردين</option>
                  {suppliers?.map((supplier) => (
                    <option key={supplier.id} value={supplier.id}>
                      {supplier.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="status">حالة الدفع</Label>
                <select
                  id="status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="flex h-10 w-full appearance-none rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <option value="">جميع الحالات</option>
                  <option value="PAID">مسدّد</option>
                  <option value="PARTIAL">جزئي</option>
                  <option value="UNPAID">غير مسدد</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="dateFrom">من تاريخ</Label>
                <Input
                  id="dateFrom"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dateTo">إلى تاريخ</Label>
                <Input
                  id="dateTo"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">جاري التحميل...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>رقم الأمر</TableHead>
                  <TableHead>المورد</TableHead>
                  <TableHead>التاريخ</TableHead>
                  <TableHead>الإجمالي</TableHead>
                  <TableHead>المدفوع</TableHead>
                  <TableHead>حالة الدفع</TableHead>
                  <TableHead>الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPurchases.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      لا توجد أوامر شراء
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPurchases.map((purchase) => (
                    <TableRow key={purchase.id}>
                      <TableCell className="font-medium">{purchase.invoiceNumber}</TableCell>
                      <TableCell>{purchase.supplier.name}</TableCell>
                      <TableCell>
                        {new Date(purchase.createdAt).toLocaleDateString('ar-EG', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </TableCell>
                      <TableCell>{purchase.total.toFixed(2)} EGP</TableCell>
                      <TableCell>{purchase.totalPaid.toFixed(2)} EGP</TableCell>
                      <TableCell>
                        <Badge variant={getPaymentStatusVariant(purchase.paymentStatus)}>
                          {getPaymentStatusLabel(purchase.paymentStatus)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="outline" size="sm" onClick={() => navigate(`/purchases/${purchase.id}`)}>
                          عرض
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

