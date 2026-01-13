import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Plus, Minus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAdjustStock } from '@/hooks/queries/useInventory';
import { useCatalogSearch, useProduct } from '@/hooks/queries/useCatalog';
import type { StockMovementType } from '@/lib/ipcApi/inventory';

type AdjustFormValues = {
  productId: string;
  variantId?: string | null;
  quantity: number;
  reason: StockMovementType;
  referenceId?: string;
};

export const InventoryAdjustTab = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const adjustStock = useAdjustStock();

  const { data: searchResults = [] } = useCatalogSearch(searchTerm);
  const { data: selectedProduct } = useProduct(selectedProductId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
    setValue,
    getValues,
    watch,
  } = useForm<AdjustFormValues>({
    defaultValues: {
      productId: '',
      variantId: null,
      quantity: 0,
      reason: 'ADJUSTMENT',
      referenceId: '',
    },
  });

  const watchedProductId = watch('productId');

  useEffect(() => {
    if (!watchedProductId) {
      setValue('variantId', null);
    }
  }, [watchedProductId, setValue]);

  const onSubmit = async (values: AdjustFormValues) => {
    if (!values.productId) {
      window.alert('يرجى اختيار منتج');
      return;
    }

    if (values.quantity === 0) {
      window.alert('الكمية يجب أن تكون أكبر من صفر');
      return;
    }

    try {
      await adjustStock.mutateAsync({
        productId: values.productId,
        quantity: values.quantity,
        reason: values.reason,
        referenceId: values.referenceId || null,
        variantId: values.variantId || null,
      });
      window.alert('تم تعديل المخزون بنجاح');
      reset();
      setSelectedProductId('');
      setSearchTerm('');
    } catch (error: any) {
      const errorMessage =
        error?.message || error?.code === 'OUT_OF_STOCK'
          ? 'المخزون غير كافٍ'
          : error?.code === 'INVALID_QUANTITY'
            ? 'الكمية غير صحيحة'
            : error?.code === 'STOCKTAKE_IN_PROGRESS'
              ? 'لا يمكن تعديل المخزون أثناء جلسة جرد نشطة'
              : 'فشل تعديل المخزون';
      window.alert(errorMessage);
    }
  };

  const handleQuickAdjust = (delta: number) => {
    const currentValue = getValues('quantity') || 0;
    setValue('quantity', currentValue + delta, { shouldValidate: true });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>تعديل المخزون</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">اختيار المنتج *</label>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="ابحث عن منتج..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pr-9"
                />
              </div>
              {searchTerm && searchResults.length > 0 && (
                <div className="border rounded-lg max-h-48 overflow-y-auto">
                  {searchResults.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => {
                        setSelectedProductId(product.id);
                        setValue('productId', product.id);
                        setSearchTerm(product.name);
                      }}
                      className="w-full text-right px-4 py-2 hover:bg-muted transition-colors"
                    >
                      <div className="font-medium">{product.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {product.sku ? `SKU: ${product.sku}` : ''} | المخزون: {product.stockQuantity || 0}
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {selectedProductId && (
                <div className="text-sm text-muted-foreground">
                  المنتج المحدد: {searchResults.find((p) => p.id === selectedProductId)?.name || 'غير معروف'}
                </div>
              )}
              <input type="hidden" {...register('productId', { required: 'المنتج مطلوب' })} />
              {errors.productId && <p className="text-xs text-destructive">{errors.productId.message}</p>}
            </div>

            {selectedProduct && selectedProduct.variants && selectedProduct.variants.length > 0 && (
              <div className="space-y-2">
                <label className="text-sm font-medium">المتغير (اختياري)</label>
                <select
                  {...register('variantId')}
                  onChange={(e) => setValue('variantId', e.target.value || null)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">بدون متغير (المنتج الأساسي)</option>
                  {selectedProduct.variants.map((variant) => (
                    <option key={variant.id} value={variant.id}>
                      {[variant.size, variant.color].filter(Boolean).join(' - ') || `متغير ${variant.id.slice(0, 8)}`}
                      {variant.stock_qty !== undefined ? ` (المخزون: ${variant.stock_qty})` : ''}
                    </option>
                  ))}
                </select>
                {errors.variantId && <p className="text-xs text-destructive">{errors.variantId.message}</p>}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium">نوع الحركة *</label>
              <select
                {...register('reason', { required: 'نوع الحركة مطلوب' })}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="ADJUSTMENT">تعديل يدوي</option>
                <option value="PURCHASE">شراء</option>
                <option value="SALE">بيع</option>
                <option value="RETURN">إرجاع</option>
                <option value="DAMAGED">تالف</option>
                <option value="LOSS">فقدان</option>
              </select>
              {errors.reason && <p className="text-xs text-destructive">{errors.reason.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">الكمية *</label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => handleQuickAdjust(-1)}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <Input
                  type="number"
                  step="1"
                  {...register('quantity', {
                    required: 'الكمية مطلوبة',
                    valueAsNumber: true,
                    validate: (value) => value !== 0 || 'الكمية يجب أن تكون مختلفة عن صفر',
                  })}
                  className="flex-1"
                  placeholder="0"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => handleQuickAdjust(1)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                استخدم + و - للزيادة أو النقصان. القيمة الموجبة تزيد المخزون، والقيمة السالبة تنقصه.
              </p>
              {errors.quantity && <p className="text-xs text-destructive">{errors.quantity.message}</p>}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">المرجع (اختياري)</label>
              <Input {...register('referenceId')} placeholder="رقم المرجع أو الملاحظة" />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  reset();
                  setSelectedProductId('');
                  setSearchTerm('');
                }}
              >
                إلغاء
              </Button>
              <Button type="submit" disabled={adjustStock.isPending}>
                {adjustStock.isPending ? 'جاري الحفظ...' : 'حفظ التعديل'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
