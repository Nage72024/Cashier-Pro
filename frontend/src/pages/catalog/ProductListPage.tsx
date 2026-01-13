import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Filter, Pencil, Plus, Search, Trash2, Warehouse } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuthStore } from '@/store/authStore';
import {
  useCatalogCategories,
  useCreateProduct,
  useDeleteProduct,
  useProducts,
  useUpdateProduct,
} from '@/hooks/queries/useCatalog';
import type { Product } from '@/lib/ipcApi/catalog';
import { cn } from '@/lib/utils';
import { ProductDetailsDrawer } from '@/components/catalog/ProductDetailsDrawer';
import { getImageSrc } from '@/utils/imageUtils';

type SortBy = 'createdAt' | 'name' | 'price';
type SortOrder = 'asc' | 'desc';
type ProductFormValues = {
  name: string;
  description?: string | null;
  sku?: string | null;
  barcode?: string | null;
  categoryId?: string | null;
  status: string;
  costPrice: number;
  sellPrice: number;
  type: string;
  initialStock: number;
};

const statusOptions: Array<{ label: string; value: string }> = [
  { label: 'نشط', value: 'ACTIVE' },
  { label: 'متوقف', value: 'INACTIVE' },
];

export const ProductListPage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const actorId = user?.id ?? '';
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<'ALL' | string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'all' | string>('all');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [stockStatusFilter, setStockStatusFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'>('ALL');
  const [sortBy, setSortBy] = useState<SortBy>('createdAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [detailsProduct, setDetailsProduct] = useState<Product | null>(null);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(searchTerm), 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, categoryFilter, minPrice, maxPrice, stockStatusFilter]);

  const listParams = useMemo(() => {
    if (!actorId) return undefined;
    return {
      actorId,
      page,
      limit: 10,
      search: debouncedSearch || undefined,
      status: statusFilter === 'ALL' ? undefined : statusFilter,
      categoryId: categoryFilter === 'all' ? undefined : categoryFilter,
      minPrice: minPrice ? Number(minPrice) : undefined,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      stockStatus: stockStatusFilter === 'ALL' ? undefined : stockStatusFilter,
      sortBy,
      sortOrder,
    };
  }, [actorId, page, debouncedSearch, statusFilter, categoryFilter, minPrice, maxPrice, stockStatusFilter, sortBy, sortOrder]);

  const { data, isLoading, isFetching, error } = useProducts(listParams!);
  const { data: categories = [], isLoading: categoriesLoading } = useCatalogCategories(
    actorId ? { actorId } : undefined,
  );
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const handleOpenCreate = () => {
    setDialogMode('create');
    setActiveProduct(null);
    setDialogOpen(true);
  };


  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProduct.mutateAsync({ productId: deleteTarget.id, actorId });
      setDeleteTarget(null);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'تعذر حذف المنتج');
    }
  };

  const products = data?.items ?? [];
  const meta = data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">المنتجات</h1>
          <p className="text-muted-foreground">إدارة المنتجات والفئات</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => navigate('/products/categories')}>
            الفئات
          </Button>
          <Button onClick={handleOpenCreate} disabled={!actorId}>
            <Plus className="mr-2 h-4 w-4" />
            إضافة منتج
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="ابحث بالاسم، الباركود أو SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pr-10"
              />
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Filter className="h-4 w-4" />
              فلاتر
            </div>
          </div>
          <div className="flex flex-wrap gap-4">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value || 'ALL')}
              className="w-40 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ALL">كل الحالات</option>
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value || 'all')}
              className="w-48 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              disabled={categoriesLoading}
            >
              <option value="all">كل الفئات</option>
              {categories.map((category: any) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="w-40 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="createdAt">الأحدث</option>
              <option value="name">الاسم</option>
              <option value="price">السعر</option>
            </select>

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder || 'desc')}
              className="w-32 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="desc">تنازلي</option>
              <option value="asc">تصاعدي</option>
            </select>

            <select
              value={stockStatusFilter}
              onChange={(e) => setStockStatusFilter(e.target.value as typeof stockStatusFilter || 'ALL')}
              className="w-40 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="ALL">كل المخزون</option>
              <option value="IN_STOCK">متوفر</option>
              <option value="LOW_STOCK">منخفض</option>
              <option value="OUT_OF_STOCK">منعدم</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <label className="text-sm text-muted-foreground whitespace-nowrap">السعر من:</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-32"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm text-muted-foreground whitespace-nowrap">إلى:</label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-32"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && <p className="text-sm text-destructive">فشل في تحميل المنتجات: {String(error)}</p>}
          {isLoading ? (
            <div className="py-10 text-center text-muted-foreground">جاري تحميل المنتجات...</div>
          ) : products.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground">لا توجد منتجات مطابقة للبحث الحالي.</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>المنتج</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>الباركود</TableHead>
                      <TableHead>الفئة</TableHead>
                      <TableHead>السعر</TableHead>
                      <TableHead>المخزون</TableHead>
                      <TableHead>حالة المنتج</TableHead>
                      <TableHead className="text-left">الإجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {products.map((product: any) => (
                      <TableRow key={product.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <ProductAvatar image={product.images?.[0]} name={product.name} />
                            <div>
                              <div className="font-semibold">{product.name}</div>
                              <div className="text-xs text-muted-foreground">
                                {product.type}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{product.sku ?? '-'}</TableCell>
                        <TableCell>{product.barcode ?? '-'}</TableCell>
                        <TableCell>{product.category ?? '-'}</TableCell>
                        <TableCell>
                          <div className="flex flex-col text-sm">
                            <span>بيع: {Number(product.sellPrice ?? product.price).toFixed(2)} EGP</span>
                            <span className="text-muted-foreground">
                              تكلفة: {Number(product.costPrice ?? product.cost).toFixed(2)} EGP
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col text-sm">
                            <span>{product.stockQuantity ?? 0}</span>
                            {product.stockStatus && (
                              <span
                                className={cn(
                                  'mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium',
                                  product.stockStatus === 'IN_STOCK' &&
                                    'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400',
                                  product.stockStatus === 'LOW_STOCK' &&
                                    'bg-amber-100 text-amber-800 dark:bg-amber-900/20 dark:text-amber-400',
                                  product.stockStatus === 'OUT_OF_STOCK' &&
                                    'bg-rose-100 text-rose-800 dark:bg-rose-900/20 dark:text-rose-400',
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
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              'rounded-full px-3 py-1 text-xs font-semibold',
                              product.status === 'ACTIVE'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-900/20 dark:text-amber-400',
                            )}
                          >
                            {product.status === 'ACTIVE' ? 'نشط' : 'متوقف'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setDetailsProduct(product)}
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              عرض
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => navigate(`/products/${product.id}`)}
                              disabled={!actorId}
                            >
                              <Pencil className="mr-2 h-4 w-4" />
                              تعديل
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => navigate(`/inventory?productId=${product.id}`)}
                            >
                              <Warehouse className="mr-2 h-4 w-4" />
                              مخزون
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => setDeleteTarget(product)}
                              disabled={deleteProduct.isPending}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              حذف
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {meta && (
                <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                  <span>
                    صفحة {meta.page} من {meta.totalPages} • {meta.total} منتج
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={meta.page <= 1 || isFetching}
                      onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                    >
                      السابق
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!meta || meta.page >= meta.totalPages || isFetching}
                      onClick={() => setPage((prev) => prev + 1)}
                    >
                      التالي
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
          {isFetching && !isLoading && (
            <p className="text-xs text-muted-foreground">يتم تحديث البيانات...</p>
          )}
        </CardContent>
      </Card>

      <ProductFormDialog
        open={dialogOpen}
        mode={dialogMode}
        product={activeProduct}
        categories={categories}
        onClose={() => setDialogOpen(false)}
        onSubmit={async (values) => {
          try {
            const payload = {
              ...values,
              categoryId: values.categoryId || null,
              actorId,
            };
            if (dialogMode === 'create') {
              await createProduct.mutateAsync(payload);
            } else if (activeProduct) {
              await updateProduct.mutateAsync({
                productId: activeProduct.id,
                ...payload,
              });
            }
            setDialogOpen(false);
          } catch (err) {
            window.alert(err instanceof Error ? err.message : 'تعذر حفظ المنتج');
          }
        }}
        isSubmitting={createProduct.isPending || updateProduct.isPending}
      />

      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>حذف المنتج</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            هل أنت متأكد من حذف المنتج {deleteTarget?.name}؟ سيتم إخفاؤه من القوائم ولن يظهر في نقطة
            البيع.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              إلغاء
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteProduct.isPending}>
              تأكيد الحذف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ProductDetailsDrawer
        open={!!detailsProduct}
        product={detailsProduct}
        onClose={() => setDetailsProduct(null)}
        onEdit={(product) => {
          setDetailsProduct(null);
          navigate(`/products/${product.id}`);
        }}
      />
    </div>
  );
};

const ProductAvatar = ({ image, name }: { image?: { url: string; altText: string | null }; name: string }) => {
  const src = image?.url;
  if (!src) {
    return (
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-sm font-semibold">
        {name.slice(0, 2).toUpperCase()}
      </div>
    );
  }
  const imageSrc = getImageSrc(src);
  return <img src={imageSrc || undefined} alt={name} className="h-10 w-10 rounded-full object-cover" />;
};

type ProductFormDialogProps = {
  open: boolean;
  mode: 'create' | 'edit';
  product: Product | null;
  categories: Array<{ id: string; name: string }>;
  onClose: () => void;
  onSubmit: (values: ProductFormValues) => Promise<void>;
  isSubmitting: boolean;
};

const ProductFormDialog = ({
  open,
  mode,
  product,
  categories,
  onClose,
  onSubmit,
  isSubmitting,
}: ProductFormDialogProps) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProductFormValues>({
    defaultValues: {
      name: '',
      description: '',
      sku: '',
      barcode: '',
      categoryId: '',
      status: 'ACTIVE',
      costPrice: 0,
      sellPrice: 0,
      type: 'STANDARD',
      initialStock: 0,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: product?.name ?? '',
        description: product?.description ?? '',
        sku: product?.sku ?? '',
        barcode: product?.barcode ?? '',
        categoryId: product?.categoryId ?? '',
        status: product?.status ?? 'ACTIVE',
        costPrice: Number(product?.costPrice ?? product?.cost ?? 0),
        sellPrice: Number(product?.sellPrice ?? product?.price ?? 0),
        type: product?.type ?? 'STANDARD',
        initialStock: mode === 'create' ? 0 : 0,
      });
    }
  }, [open, product, reset, mode]);

  const submitHandler = handleSubmit(async (values) => {
    await onSubmit({
      ...values,
      categoryId: values.categoryId || null,
    });
  });

  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'إضافة منتج جديد' : 'تعديل المنتج'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submitHandler} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">الاسم *</label>
              <Input {...register('name', { required: 'الاسم مطلوب' })} placeholder="اسم المنتج" />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-medium">الوصف</label>
              <textarea
                {...register('description')}
                placeholder="وصف المنتج (اختياري)"
                className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">SKU</label>
              <Input {...register('sku')} placeholder="SKU" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">الباركود</label>
              <Input {...register('barcode')} placeholder="Barcode" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">الفئة</label>
              <select
                {...register('categoryId')}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">بدون فئة</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">الحالة</label>
              <select
                {...register('status')}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">نوع المنتج</label>
              <select
                {...register('type')}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="STANDARD">اعتيادي</option>
                <option value="VARIANT">متعدد الخيارات</option>
                <option value="SERIALIZED">برقم تسلسلي</option>
                <option value="SERVICE">خدمة</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">سعر البيع</label>
              <Input type="number" step="0.01" {...register('sellPrice', { valueAsNumber: true })} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">تكلفة الشراء</label>
              <Input type="number" step="0.01" {...register('costPrice', { valueAsNumber: true })} />
            </div>
            {mode === 'create' && (
              <div className="space-y-2">
                <label className="text-sm font-medium">المخزون الابتدائي</label>
                <Input
                  type="number"
                  step="1"
                  min="0"
                  {...register('initialStock', { valueAsNumber: true })}
                  placeholder="0"
                />
                <p className="text-xs text-muted-foreground">
                  الكمية الأولية في المخزون لهذا المنتج (اختياري).
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" type="button" onClick={onClose}>
              إلغاء
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {mode === 'create' ? 'حفظ المنتج' : 'تحديث المنتج'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

