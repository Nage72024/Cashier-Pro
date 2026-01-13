import { useNavigate } from 'react-router-dom';
import { BarChart3, TrendingUp, Package, Users, Truck, ClipboardList, ShoppingCart, ArrowUpDown, Star } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export const ReportsHubPage = () => {
  const navigate = useNavigate();

  const reportCards = [
    {
      icon: BarChart3,
      title: 'تقرير المبيعات',
      description: 'مبيعات يومية/شهرية مع تفاصيل',
      path: '/reports/sales',
    },
    {
      icon: ShoppingCart,
      title: 'تقرير المشتريات',
      description: 'عرض تفصيلي للمشتريات',
      path: '/reports/purchases',
    },
    {
      icon: TrendingUp,
      title: 'تقرير الأرباح',
      description: 'تحليل الأرباح والخسائر',
      path: '/reports/profit',
    },
    {
      icon: ArrowUpDown,
      title: 'حركة المخزون',
      description: 'تقرير حركة المخزون',
      path: '/reports/inventory-movements',
    },
    {
      icon: Star,
      title: 'المنتجات الأكثر مبيعاً',
      description: 'أفضل المنتجات مبيعاً',
      path: '/reports/top-products',
    },
    {
      icon: Users,
      title: 'العملاء الأكثر شراءً',
      description: 'أفضل العملاء',
      path: '/reports/top-customers',
    },
    {
      icon: Users,
      title: 'تقرير العملاء',
      description: 'عرض حركات العملاء والحسابات',
      path: '/reports/customers',
    },
    {
      icon: Truck,
      title: 'الموردين الأكثر توريداً',
      description: 'أفضل الموردين',
      path: '/reports/top-suppliers',
    },
    {
      icon: Truck,
      title: 'تقرير الموردين',
      description: 'عرض حركات الموردين والحسابات',
      path: '/reports/suppliers',
    },
    {
      icon: Package,
      title: 'تقرير المخزون',
      description: 'حالة المخزون والمنتجات',
      path: '/reports/stock',
    },
    {
      icon: ClipboardList,
      title: 'سجل المبيعات',
      description: 'عرض جميع الفواتير',
      path: '/reports/history',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">التقارير</h1>
        <p className="text-muted-foreground">عرض وتحليل البيانات</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {reportCards.map((report) => {
          const Icon = report.icon;
          return (
            <Card key={report.path} className="cursor-pointer hover:shadow-lg transition-shadow">
              <CardHeader>
                <Icon className="h-8 w-8 text-primary mb-2" />
                <CardTitle>{report.title}</CardTitle>
                <CardDescription>{report.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => navigate(report.path)} className="w-full">
                  عرض التقرير
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

