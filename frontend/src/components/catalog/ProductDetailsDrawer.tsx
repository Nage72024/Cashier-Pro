import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useStockMovements } from '@/hooks/queries/useInventory';
import type { Product } from '@/lib/ipcApi/catalog';
import { cn } from '@/lib/utils';

type ProductDetailsDrawerProps = {
  open: boolean;
  product: Product | null;
  onClose: () => void;
  onEdit: (product: Product) => void;
};

import { getImageSrc } from '@/utils/imageUtils';

type StockMovementType = 'Sale' | 'Purchase' | 'Return' | 'Manual';

const getTypeLabel = (type: StockMovementType) => {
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

const getTypeColor = (type: StockMovementType) => {
  switch (type) {
    case 'Sale':
      return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
    case 'Purchase':
      return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
    case 'Return':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400';
    case 'Manual':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/20 dark:text-gray-400';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700/20 dark:text-gray-400';
  }
};

export const ProductDetailsDrawer = ({ open, product, onClose, onEdit }: ProductDetailsDrawerProps) => {
  const { data: movements = [], isLoading: movementsLoading } = useStockMovements(
    product
      ? {
          productId: product.id,
          limit: 10,
        }
      : undefined,
  );

  if (!product) return null;

  const mainImage = product.images?.[0];
  const imageSrc = getImageSrc(mainImage?.url);

  return (
    <Drawer open={open} onOpenChange={onClose}>
      <DrawerContent className="max-w-2xl max-h-screen overflow-y-auto">
        <DrawerHeader>
          <DrawerTitle>تفاصيل المنتج</DrawerTitle>
          <DrawerDescription>معلومات المنتج الكاملة وآخر عمليات المخزون</DrawerDescription>
        </DrawerHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* صورة المنتج */}
          <div className="flex justify-center">
            {imageSrc ? (
              <img
                src={imageSrc}
                alt={product.name}
                className="h-64 w-64 rounded-lg object-cover border"
              />
            ) : (
              <div className="flex h-64 w-64 items-center justify-center rounded-lg border bg-muted text-muted-foreground">
                <span className="text-4xl font-semibold">{product.name.slice(0, 2).toUpperCase()}</span>
              </div>
            )}
          </div>

          {/* معلومات المنتج */}
          <Card>
            <CardHeader>
              <CardTitle>معلومات المنتج</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <div className="text-sm font-medium text-muted-foreground">الاسم</div>
                  <div className="mt-1 text-base font-semibold">{product.name}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">نوع المنتج</div>
                  <div className="mt-1 text-base">{product.type}</div>
                </div>
                {product.description && (
                  <div className="md:col-span-2">
                    <div className="text-sm font-medium text-muted-foreground">الوصف</div>
                    <div className="mt-1 text-base whitespace-pre-wrap">{product.description}</div>
                  </div>
                )}
                <div>
                  <div className="text-sm font-medium text-muted-foreground">SKU</div>
                  <div className="mt-1 text-base">{product.sku ?? '-'}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">الباركود</div>
                  <div className="mt-1 text-base">{product.barcode ?? '-'}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">الفئة</div>
                  <div className="mt-1 text-base">{product.category ?? product.categoryDetails?.name ?? 'بدون فئة'}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">الحالة</div>
                  <div className="mt-1">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold',
                        product.status === 'ACTIVE'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-900/20 dark:text-amber-400',
                      )}
                    >
                      {product.status === 'ACTIVE' ? 'نشط' : 'متوقف'}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">سعر البيع</div>
                  <div className="mt-1 text-base font-semibold">
                    {Number(product.sellPrice ?? product.price).toFixed(2)} EGP
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">سعر التكلفة</div>
                  <div className="mt-1 text-base">{Number(product.costPrice ?? product.cost).toFixed(2)} EGP</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">المخزون</div>
                  <div className="mt-1">
                    <div className="text-base font-semibold">{product.stockQuantity ?? 0}</div>
                    {product.stockStatus && (
                      <span
                        className={cn(
                          'mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium',
                          product.stockStatus === 'IN_STOCK' && 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400',
                          product.stockStatus === 'LOW_STOCK' && 'bg-amber-100 text-amber-800 dark:bg-amber-900/20 dark:text-amber-400',
                          product.stockStatus === 'OUT_OF_STOCK' && 'bg-rose-100 text-rose-800 dark:bg-rose-900/20 dark:text-rose-400',
                        )}
                      >
                        {product.stockStatus === 'IN_STOCK'
                          ? 'متوفر'
                          : product.stockStatus === 'LOW_STOCK'
                            ? 'منخفض'
                            : 'منعدم'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* آخر عمليات المخزون */}
          <Card>
            <CardHeader>
              <CardTitle>آخر 10 عمليات مخزون</CardTitle>
            </CardHeader>
            <CardContent>
              {movementsLoading ? (
                <div className="py-8 text-center text-muted-foreground">جاري تحميل العمليات...</div>
              ) : movements.length === 0 ? (
                <div className="py-8 text-center text-muted-foreground">لا توجد عمليات مخزون</div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>النوع</TableHead>
                        <TableHead>الكمية</TableHead>
                        <TableHead>التاريخ</TableHead>
                        <TableHead>المرجع</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {movements.map((movement: any) => (
                        <TableRow key={movement.id}>
                          <TableCell>
                            <span
                              className={cn(
                                'inline-flex items-center rounded-full px-2 py-1 text-xs font-medium',
                                getTypeColor(movement.type),
                              )}
                            >
                              {getTypeLabel(movement.type)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className={cn(movement.quantity > 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400')}>
                              {movement.quantity > 0 ? '+' : ''}
                              {movement.quantity}
                            </span>
                          </TableCell>
                          <TableCell>
                            {movement.created_at ? new Date(movement.created_at).toLocaleDateString('ar-EG', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            }) : '-'}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {movement.ref_id ? movement.ref_id.slice(0, 8) : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <DrawerFooter>
          <Button onClick={() => onEdit(product)} className="w-full">
            <Pencil className="mr-2 h-4 w-4" />
            تعديل المنتج
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};

