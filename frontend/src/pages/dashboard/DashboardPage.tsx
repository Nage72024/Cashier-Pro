import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  ShoppingCart,
  Package,
  Users,
  Truck,
  AlertTriangle,
  BarChart3,
  Settings,
  Warehouse,
  CreditCard,
  ArrowRight,
  FileText,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useDashboardSummary } from '@/hooks/queries/useReports';
import { useLowStockProducts } from '@/hooks/queries/useInventory';
import { useShiftStatus } from '@/hooks/queries/useShifts';
import { cn } from '@/lib/utils';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { data: dashboardData, isLoading } = useDashboardSummary();
  const { data: lowStockData } = useLowStockProducts({ limit: 5 });
  const { data: shiftStatus } = useShiftStatus();

  const quickActions = [
    { icon: ShoppingCart, label: 'نقطة البيع', path: '/pos', color: 'bg-blue-500' },
    { icon: FileText, label: 'الفواتير', path: '/sales/invoices', color: 'bg-emerald-500' },
    { icon: Package, label: 'المنتجات', path: '/products', color: 'bg-green-500' },
    { icon: Warehouse, label: 'المخزون', path: '/inventory', color: 'bg-purple-500' },
    { icon: CreditCard, label: 'المشتريات', path: '/purchases', color: 'bg-orange-500' },
    { icon: Users, label: 'العملاء', path: '/customers', color: 'bg-cyan-500' },
    { icon: Truck, label: 'الموردين', path: '/suppliers', color: 'bg-indigo-500' },
    { icon: BarChart3, label: 'التقارير', path: '/reports', color: 'bg-pink-500' },
  ];

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-muted-foreground">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">لوحة التحكم</h1>
        <p className="text-muted-foreground">نظرة عامة على نشاطك</p>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">المبيعات اليوم</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {dashboardData?.sales.today.total.toFixed(2) ?? '0.00'}{' '}
              <span className="text-sm font-normal">EGP</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {dashboardData?.sales.today.count ?? 0} فاتورة
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">المبيعات الشهر</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {dashboardData?.sales.month.total.toFixed(2) ?? '0.00'}{' '}
              <span className="text-sm font-normal">EGP</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {dashboardData?.sales.month.count ?? 0} فاتورة
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">المصروفات اليوم</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {dashboardData?.expenses.today.total.toFixed(2) ?? '0.00'}{' '}
              <span className="text-sm font-normal">EGP</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {dashboardData?.expenses.today.count ?? 0} مصروف
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">المصروفات الشهر</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {dashboardData?.expenses.month.total.toFixed(2) ?? '0.00'}{' '}
              <span className="text-sm font-normal">EGP</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {dashboardData?.expenses.month.count ?? 0} مصروف
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">العملاء</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData?.customers.total ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-1">إجمالي العملاء</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">الموردين</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData?.suppliers.total ?? 0}</div>
            <p className="text-xs text-muted-foreground mt-1">إجمالي الموردين</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">المخزون المنخفض</CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              {dashboardData?.inventory.lowStockCount ?? 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1">منتج يحتاج إعادة توريد</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Low Stock Products */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>المخزون المنخفض</CardTitle>
                <CardDescription>المنتجات التي تحتاج إعادة توريد</CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/inventory')}
                className="flex items-center gap-1"
              >
                عرض الكل
                <ArrowRight className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {lowStockData?.items && lowStockData.items.length > 0 ? (
              <div className="space-y-2">
                {lowStockData.items.slice(0, 5).map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between p-2 rounded-lg border hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="font-medium text-sm">{product.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {product.categoryName && `${product.categoryName} • `}
                        الكمية: {product.quantity}
                        {product.minReorderLevel > 0 && ` / ${product.minReorderLevel}`}
                      </div>
                    </div>
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                        product.stockStatus === 'OUT_OF_STOCK'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800',
                      )}
                    >
                      {product.stockStatus === 'OUT_OF_STOCK' ? 'منعدم' : 'منخفض'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                لا توجد منتجات منخفضة المخزون
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Sales */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>آخر المبيعات</CardTitle>
                <CardDescription>آخر الفواتير المسجلة</CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/sales/invoices')}
                className="flex items-center gap-1"
              >
                عرض الكل
                <ArrowRight className="h-3 w-3" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {dashboardData?.recentInvoices && dashboardData.recentInvoices.length > 0 ? (
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>رقم الفاتورة</TableHead>
                      <TableHead>العميل</TableHead>
                      <TableHead>المبلغ</TableHead>
                      <TableHead>الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dashboardData.recentInvoices.slice(0, 5).map((invoice) => (
                      <TableRow
                        key={invoice.id}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => navigate(`/sales/invoices/${invoice.id}`)}
                      >
                        <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                        <TableCell>{invoice.customer?.name || '-'}</TableCell>
                        <TableCell>{invoice.total.toFixed(2)} EGP</TableCell>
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
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">لا توجد فواتير حديثة</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>تنقل سريع</CardTitle>
          <CardDescription>الوصول السريع للصفحات الرئيسية</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Button
                  key={action.path}
                  variant="outline"
                  className="flex flex-col items-center justify-center h-20 gap-2 hover:bg-muted transition-colors"
                  onClick={() => navigate(action.path)}
                >
                  <Icon className={cn('h-5 w-5', action.color.replace('bg-', 'text-'))} />
                  <span className="text-xs">{action.label}</span>
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Shift Status */}
      {shiftStatus && 'status' in shiftStatus && shiftStatus.status === 'OPEN' && (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              الوردية الحالية
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  رقم الوردية: {shiftStatus.shiftNumber}
                </p>
                <p className="text-sm text-muted-foreground">
                  النقد المتوقع: {shiftStatus.expectedCash?.toFixed(2) ?? '0.00'} EGP
                </p>
              </div>
              <Button variant="outline" onClick={() => navigate('/shifts')}>
                عرض التفاصيل
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

