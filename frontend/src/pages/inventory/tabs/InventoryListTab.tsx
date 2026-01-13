import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Download, AlertTriangle, Eye, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useStockList, useLowStockProducts } from '@/hooks/queries/useInventory';
import { useCatalogCategories, useProduct } from '@/hooks/queries/useCatalog';
import { ProductDetailsDrawer } from '@/components/catalog/ProductDetailsDrawer';
import { cn } from '@/lib/utils';
import type { ListStockParams } from '@/lib/ipcApi/inventory';

export const InventoryListTab = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stockStatusFilter, setStockStatusFilter] = useState<'all' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'>('all');
  const [minQuantity, setMinQuantity] = useState<string>('');
  const [maxQuantity, setMaxQuantity] = useState<string>('');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  const { data: categories = [] } = useCatalogCategories();
  const { data: selectedProduct } = useProduct(selectedProductId ?? '');

  const listParams = useMemo<ListStockParams>(() => ({
    search: searchTerm || null,
    categoryId: categoryFilter === 'all' ? null : categoryFilter,
    stockStatus: stockStatusFilter === 'all' ? null : stockStatusFilter,
    minQuantity: minQuantity ? Number(minQuantity) : null,
    maxQuantity: maxQuantity ? Number(maxQuantity) : null,
    page,
    limit: 20,
  }), [searchTerm, categoryFilter, stockStatusFilter, minQuantity, maxQuantity, page]);

  const { data: stockData, isLoading, isFetching } = useStockList(listParams);
  const { data: lowStockData } = useLowStockProducts(showLowStockOnly ? { page, limit: 20 } : undefined);

  const displayData = showLowStockOnly ? lowStockData : stockData;

  const handleExport = () => {
    // TODO: Implement CSV/Excel export
    window.alert('تصدير CSV/Excel - قريباً');
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>قائمة المخزون</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="h-4 w-4 mr-2" />
                تصدير
              </Button>
            </div>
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
              <select
                value={stockStatusFilter}
                onChange={(e) => {
                  setStockStatusFilter(e.target.value as typeof stockStatusFilter);
                  setPage(1);
                }}
                className="min-w-[150px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">جميع الحالات</option>
                <option value="IN_STOCK">متوفر</option>
                <option value="LOW_STOCK">منخفض</option>
                <option value="OUT_OF_STOCK">منعدم</option>
              </select>
              <Input
                type="number"
                placeholder="الحد الأدنى"
                value={minQuantity}
                onChange={(e) => {
                  setMinQuantity(e.target.value);
                  setPage(1);
                }}
                className="min-w-[120px]"
              />
              <Input
                type="number"
                placeholder="الحد الأقصى"
                value={maxQuantity}
                onChange={(e) => {
                  setMaxQuantity(e.target.value);
                  setPage(1);
                }}
                className="min-w-[120px]"
              />
              <Button
                variant={showLowStockOnly ? 'default' : 'outline'}
                size="sm"
                onClick={() => {
                  setShowLowStockOnly(!showLowStockOnly);
                  setPage(1);
                }}
              >
                <AlertTriangle className="h-4 w-4 mr-2" />
                منخفض المخزون فقط
              </Button>
            </div>

            {isLoading || isFetching ? (
              <div className="text-center py-8 text-muted-foreground">جاري التحميل...</div>
            ) : !displayData?.items || displayData.items.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                لا توجد منتجات
                {stockData && stockData.pagination && stockData.pagination.total > 0 && (
                  <div className="text-xs mt-2">
                    (تم العثور على {stockData.pagination.total} منتج لكن تمت فلترتها)
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>الاسم</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>الفئة</TableHead>
                        <TableHead>الكمية</TableHead>
                        <TableHead>حالة المخزون</TableHead>
                        <TableHead>حد إعادة الطلب</TableHead>
                        <TableHead>السعر</TableHead>
                        <TableHead>الإجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {displayData.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.name}</TableCell>
                          <TableCell>{item.sku || '-'}</TableCell>
                          <TableCell>{item.categoryName || '-'}</TableCell>
                          <TableCell>{item.quantity}</TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                                item.stockStatus === 'IN_STOCK' && 'bg-emerald-100 text-emerald-800',
                                item.stockStatus === 'LOW_STOCK' && 'bg-amber-100 text-amber-800',
                                item.stockStatus === 'OUT_OF_STOCK' && 'bg-rose-100 text-rose-800',
                              )}
                            >
                              {item.stockStatus === 'IN_STOCK'
                                ? 'متوفر'
                                : item.stockStatus === 'LOW_STOCK'
                                  ? 'منخفض'
                                  : 'منعدم'}
                            </span>
                          </TableCell>
                          <TableCell>{item.minReorderLevel}</TableCell>
                          <TableCell>{item.price.toFixed(2)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedProductId(item.id)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => navigate(`/products/${item.id}`)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {displayData.pagination && displayData.pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      صفحة {displayData.pagination.page} من {displayData.pagination.totalPages} ({displayData.pagination.total} منتج)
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
                        onClick={() => setPage((p) => Math.min(displayData.pagination.totalPages, p + 1))}
                        disabled={page >= displayData.pagination.totalPages}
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

      {selectedProduct && (
        <ProductDetailsDrawer
          open={!!selectedProductId}
          product={selectedProduct}
          onClose={() => setSelectedProductId(null)}
          onEdit={(product) => {
            setSelectedProductId(null);
            navigate(`/products/${product.id}`);
          }}
        />
      )}
    </div>
  );
};
