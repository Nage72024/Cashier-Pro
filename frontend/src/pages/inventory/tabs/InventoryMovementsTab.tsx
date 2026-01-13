import { useMemo, useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useStockMovementsGlobal } from '@/hooks/queries/useInventory';
import { useCatalogSearch } from '@/hooks/queries/useCatalog';
import type { ListMovementsParams, StockMovementType } from '@/lib/ipcApi/inventory';
import { cn } from '@/lib/utils';

export const InventoryMovementsTab = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<'all' | StockMovementType>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const { data: searchResults = [] } = useCatalogSearch(searchTerm);

  useEffect(() => {
    if (searchResults.length === 1) {
      setSelectedProductId(searchResults[0].id);
    } else if (searchTerm && searchResults.length === 0) {
      setSelectedProductId(null);
    }
  }, [searchResults, searchTerm]);

  const listParams = useMemo<ListMovementsParams>(() => ({
    productId: selectedProductId || null,
    type: typeFilter === 'all' ? null : typeFilter,
    from: fromDate || null,
    to: toDate || null,
    page,
    limit: 20,
  }), [selectedProductId, typeFilter, fromDate, toDate, page]);

  const { data: movementsData, isLoading, isFetching } = useStockMovementsGlobal(listParams);

  const getTypeLabel = (type: StockMovementType) => {
    switch (type) {
      case 'SALE':
        return 'بيع';
      case 'PURCHASE':
        return 'شراء';
      case 'RETURN':
        return 'إرجاع';
      case 'ADJUSTMENT':
        return 'تعديل';
      case 'DAMAGED':
        return 'تالف';
      case 'LOSS':
        return 'فقدان';
      case 'TRANSFER':
        return 'نقل';
      case 'STOCKTAKE':
        return 'جرد';
      default:
        return type;
    }
  };

  const getTypeColor = (type: StockMovementType) => {
    switch (type) {
      case 'SALE':
        return 'bg-red-100 text-red-800';
      case 'PURCHASE':
        return 'bg-green-100 text-green-800';
      case 'RETURN':
        return 'bg-blue-100 text-blue-800';
      case 'ADJUSTMENT':
        return 'bg-gray-100 text-gray-800';
      case 'DAMAGED':
        return 'bg-orange-100 text-orange-800';
      case 'LOSS':
        return 'bg-red-100 text-red-800';
      case 'TRANSFER':
        return 'bg-purple-100 text-purple-800';
      case 'STOCKTAKE':
        return 'bg-indigo-100 text-indigo-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>سجل حركات المخزون</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex gap-2 flex-wrap">
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="بحث (اسم المنتج، SKU، باركود)..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setPage(1);
                      if (!e.target.value) {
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
                          {product.barcode ? ` | باركود: ${product.barcode}` : ''}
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
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as typeof typeFilter);
                  setPage(1);
                }}
                className="min-w-[150px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="all">جميع الأنواع</option>
                <option value="SALE">بيع</option>
                <option value="PURCHASE">شراء</option>
                <option value="RETURN">إرجاع</option>
                <option value="ADJUSTMENT">تعديل</option>
                <option value="DAMAGED">تالف</option>
                <option value="LOSS">فقدان</option>
              </select>
              <div className="flex gap-2">
                <Input
                  type="date"
                  placeholder="من تاريخ"
                  value={fromDate}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setPage(1);
                  }}
                  className="min-w-[150px]"
                />
                <Input
                  type="date"
                  placeholder="إلى تاريخ"
                  value={toDate}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setPage(1);
                  }}
                  className="min-w-[150px]"
                />
              </div>
            </div>

            {isLoading || isFetching ? (
              <div className="text-center py-8 text-muted-foreground">جاري التحميل...</div>
            ) : !movementsData?.items.length ? (
              <div className="text-center py-8 text-muted-foreground">لا توجد حركات</div>
            ) : (
              <>
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>التاريخ</TableHead>
                        <TableHead>المنتج</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>المتغير</TableHead>
                        <TableHead>الكمية</TableHead>
                        <TableHead>نوع الحركة</TableHead>
                        <TableHead>المرجع</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {movementsData.items.map((movement) => (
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
                          <TableCell className="font-medium">{movement.productName || '-'}</TableCell>
                          <TableCell>{movement.productSku || '-'}</TableCell>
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

                {movementsData.pagination && movementsData.pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      صفحة {movementsData.pagination.page} من {movementsData.pagination.totalPages} ({movementsData.pagination.total} حركة)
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
                        onClick={() => setPage((p) => Math.min(movementsData.pagination.totalPages, p + 1))}
                        disabled={page >= movementsData.pagination.totalPages}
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
