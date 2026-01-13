import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ShoppingCart, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useLowStockProducts } from '@/hooks/queries/useInventory';
import { useCatalogCategories } from '@/hooks/queries/useCatalog';
import { cn } from '@/lib/utils';

export const InventoryAlertsTab = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [page, setPage] = useState(1);

  const { data: categories = [] } = useCatalogCategories();

  const { data: lowStockData, isLoading, isFetching } = useLowStockProducts({
    search: searchTerm || null,
    categoryId: categoryFilter === 'all' ? null : categoryFilter,
    page,
    limit: 20,
  });

  const handleCreatePurchase = (productId: string) => {
    navigate(`/purchases/new?productId=${productId}`);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              تحذيرات المخزون المنخفض
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex gap-2 flex-wrap">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="بحث (اسم، SKU، باركود)..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setPage(1);
                    }}
                    className="pr-9"
                  />
                </div>
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setPage(1);
                }}
                className="min-w-[150px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">جميع الفئات</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {isLoading || isFetching ? (
              <div className="text-center py-8 text-muted-foreground">جاري التحميل...</div>
            ) : !lowStockData?.items || lowStockData.items.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                لا توجد منتجات منخفضة المخزون
              </div>
            ) : (
              <>
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>اسم المنتج</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>الفئة</TableHead>
                        <TableHead>الكمية الحالية</TableHead>
                        <TableHead>حد إعادة الطلب</TableHead>
                        <TableHead>الحالة</TableHead>
                        <TableHead>الإجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lowStockData.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell>{item.sku || '-'}</TableCell>
                          <TableCell>{item.categoryName || '-'}</TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                'font-medium',
                                item.quantity === 0
                                  ? 'text-red-600'
                                  : item.quantity <= item.minReorderLevel
                                    ? 'text-amber-600'
                                    : '',
                              )}
                            >
                              {item.quantity}
                            </span>
                          </TableCell>
                          <TableCell>{item.minReorderLevel}</TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                                item.quantity === 0
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-800',
                              )}
                            >
                              {item.quantity === 0 ? 'منعدم' : 'منخفض'}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleCreatePurchase(item.id)}
                            >
                              <ShoppingCart className="h-4 w-4 mr-2" />
                              طلب شراء
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {lowStockData.pagination && lowStockData.pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      صفحة {lowStockData.pagination.page} من {lowStockData.pagination.totalPages} ({lowStockData.pagination.total} منتج)
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page === 1}
                      >
                        السابق
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage((p) => Math.min(lowStockData.pagination.totalPages, p + 1))}
                        disabled={page >= lowStockData.pagination.totalPages}
                      >
                        التالي
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
