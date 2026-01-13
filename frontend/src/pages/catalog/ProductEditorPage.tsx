import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useAuthStore } from '@/store/authStore';
import {
  useCatalogCategories,
  useCreateProduct,
  useProduct,
  useUpdateProduct,
  useUploadProductImage,
} from '@/hooks/queries/useCatalog';
import { catalogApi } from '@/lib/ipcApi/catalog';
import { getImageSrc } from '@/utils/imageUtils';

type ProductFormValues = {
  name: string;
  description?: string | null;
  sku?: string | null;
  barcode?: string | null;
  categoryId?: string | null;
  status: string;
  costPrice: number;
  sellPrice: number;
  discountPrice?: number;
  unitOfMeasure?: string | null;
  minimumQuantity?: number;
  type: string;
  initialStock?: number;
};

const statusOptions: Array<{ label: string; value: string }> = [
  { label: 'نشط', value: 'ACTIVE' },
  { label: 'متوقف', value: 'INACTIVE' },
];

const typeOptions: Array<{ label: string; value: string }> = [
  { label: 'عادي', value: 'STANDARD' },
  { label: 'متغير', value: 'VARIANT' },
  { label: 'برقم تسلسلي', value: 'SERIALIZED' },
  { label: 'خدمة', value: 'SERVICE' },
];

const unitOfMeasureOptions = [
  { label: 'قطعة', value: 'PIECE' },
  { label: 'كيلو', value: 'KILO' },
  { label: 'لتر', value: 'LITER' },
  { label: 'متر', value: 'METER' },
  { label: 'صندوق', value: 'BOX' },
  { label: 'كرتون', value: 'CARTON' },
];

export const ProductEditorPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const actorId = user?.id ?? '';
  const isEditMode = Boolean(id);

  const { data: product, isLoading } = useProduct(id ?? null);
  const { data: categories = [] } = useCatalogCategories(actorId ? { actorId } : undefined);

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const uploadImage = useUploadProductImage();
  const [isGeneratingBarcode, setIsGeneratingBarcode] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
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
      discountPrice: 0,
      unitOfMeasure: '',
      minimumQuantity: 0,
      type: 'STANDARD',
      initialStock: 0,
    },
  });

  useEffect(() => {
    if (product) {
      reset({
        name: product.name,
        description: product.description ?? '',
        sku: product.sku ?? '',
        barcode: product.barcode ?? '',
        categoryId: product.categoryId ?? '',
        status: product.status ?? 'ACTIVE',
        costPrice: Number(product.costPrice ?? product.cost ?? 0),
        sellPrice: Number(product.sellPrice ?? product.price ?? 0),
        discountPrice: Number(product.discountPrice ?? 0),
        unitOfMeasure: product.unitOfMeasure ?? '',
        minimumQuantity: Number(product.minimumQuantity ?? 0),
        type: product.type ?? 'STANDARD',
      });
    }
  }, [product, reset]);

  const handleGenerateBarcode = async () => {
    if (!actorId) return;
    setIsGeneratingBarcode(true);
    try {
      const newBarcode = await catalogApi.generateAutoBarcode();
      setValue('barcode', newBarcode);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'فشل توليد الباركود');
    } finally {
      setIsGeneratingBarcode(false);
    }
  };

  const handleSelectImage = async () => {
    if (!actorId || !id) {
      window.alert('يجب حفظ المنتج أولاً قبل رفع الصور');
      return;
    }

    try {
      const result = await catalogApi.selectImageFile();
      if (!result || !result.filePath) {
        return;
      }

      const pathParts = result.filePath.split(/[/\\]/);
      const filename = pathParts[pathParts.length - 1] || 'image.png';
      const extension = filename.split('.').pop()?.toLowerCase() || 'png';
      const mimeType = extension === 'jpg' || extension === 'jpeg' ? 'image/jpeg' : 'image/png';

      await uploadImage.mutateAsync({
        productId: id,
        filePath: result.filePath,
        filename,
        mimeType,
        size: 0,
        altText: watch('name') || 'صورة المنتج',
        actorId: actorId || '',
      });
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'فشل رفع الصورة');
    }
  };

  const onSubmit = async (values: ProductFormValues) => {
    if (!actorId) {
      window.alert('لا يوجد مستخدم نشط لإجراء العملية.');
      return;
    }

    const payload = {
      ...values,
      description: values.description || null,
      sku: values.sku || null,
      barcode: values.barcode || null,
      categoryId: values.categoryId || null,
      discountPrice: values.discountPrice ?? 0,
      unitOfMeasure: values.unitOfMeasure || null,
      minimumQuantity: values.minimumQuantity ?? 0,
      actorId,
    };

    try {
      if (isEditMode && id) {
        await updateProduct.mutateAsync({ productId: id, ...payload });
      } else {
        await createProduct.mutateAsync(payload);
      }
      navigate('/products');
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'تعذر حفظ المنتج');
    }
  };

  if (isEditMode && isLoading) {
    return <div className="container mx-auto py-6">جاري تحميل بيانات المنتج...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/products')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">{isEditMode ? 'تعديل منتج' : 'إضافة منتج'}</h1>
          <p className="text-sm text-muted-foreground">
            {isEditMode
              ? 'تعديل بيانات المنتج وربطه بالفئات والمخزون.'
              : 'إنشاء منتج جديد وتحديد الفئة والأسعار.'}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>بيانات المنتج</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">اسم المنتج</label>
                <Input
                  {...register('name', { required: 'اسم المنتج مطلوب' })}
                  placeholder="مثال: بيبسي كان 330 مل"
                />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">وصف المنتج</label>
                <Textarea
                  {...register('description')}
                  placeholder="وصف تفصيلي للمنتج (اختياري)"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">SKU</label>
                <Input {...register('sku')} placeholder="اختياري، كود داخلي" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">الباركود</label>
                <div className="flex gap-2">
                  <Input {...register('barcode')} placeholder="اختياري، كود باركود" />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleGenerateBarcode}
                    disabled={isGeneratingBarcode}
                    title="توليد باركود تلقائي"
                  >
                    <RefreshCw className={`h-4 w-4 ${isGeneratingBarcode ? 'animate-spin' : ''}`} />
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">الفئة</label>
                <select
                  {...register('categoryId')}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">بدون فئة</option>
                  {categories.map((category: any) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">الحالة</label>
                <select
                  {...register('status', { required: true })}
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
                  {...register('type', { required: true })}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {typeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">سعر البيع</label>
                <Input
                  type="number"
                  step="0.01"
                  {...register('sellPrice', {
                    required: 'سعر البيع مطلوب',
                    valueAsNumber: true,
                  })}
                />
                {errors.sellPrice && (
                  <p className="text-xs text-destructive">{errors.sellPrice.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">سعر التكلفة</label>
                <Input
                  type="number"
                  step="0.01"
                  {...register('costPrice', {
                    required: 'سعر التكلفة مطلوب',
                    valueAsNumber: true,
                  })}
                />
                {errors.costPrice && (
                  <p className="text-xs text-destructive">{errors.costPrice.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">السعر بعد الخصم</label>
                <Input
                  type="number"
                  step="0.01"
                  {...register('discountPrice', {
                    valueAsNumber: true,
                    min: { value: 0, message: 'السعر يجب أن يكون أكبر من أو يساوي صفر' },
                  })}
                />
                {errors.discountPrice && (
                  <p className="text-xs text-destructive">{errors.discountPrice.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">وحدة القياس</label>
                <select
                  {...register('unitOfMeasure')}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">اختر وحدة القياس</option>
                  {unitOfMeasureOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">أقل كمية مسموح بها</label>
                <Input
                  type="number"
                  step="1"
                  min="0"
                  {...register('minimumQuantity', {
                    valueAsNumber: true,
                    min: { value: 0, message: 'الكمية يجب أن تكون أكبر من أو تساوي صفر' },
                  })}
                />
                {errors.minimumQuantity && (
                  <p className="text-xs text-destructive">{errors.minimumQuantity.message}</p>
                )}
              </div>

              {!isEditMode && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">المخزون الابتدائي</label>
                  <Input
                    type="number"
                    step="1"
                    min="0"
                    {...register('initialStock', {
                      valueAsNumber: true,
                      min: { value: 0, message: 'الكمية يجب أن تكون أكبر من أو تساوي صفر' },
                    })}
                    placeholder="0"
                  />
                  {errors.initialStock && (
                    <p className="text-xs text-destructive">{errors.initialStock.message}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    الكمية الأولية في المخزون لهذا المنتج (اختياري).
                  </p>
                </div>
              )}
            </div>

            {isEditMode && id && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">صور المنتج</label>
                  <div className="flex flex-wrap gap-4">
                    {product?.images && product.images.length > 0 ? (
                      product.images.map((image: any) => {
                        const imageSrc = getImageSrc(image.url);
                        return (
                          <div key={image.id} className="relative">
                            <img
                              src={imageSrc || undefined}
                              alt={image.altText || product?.name || 'صورة المنتج'}
                              className="h-24 w-24 rounded-md object-cover border"
                            />
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-sm text-muted-foreground">لا توجد صور للمنتج</p>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSelectImage}
                    disabled={uploadImage.isPending}
                    className="mt-2"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    {uploadImage.isPending ? 'جاري الرفع...' : 'رفع صورة جديدة'}
                  </Button>
                </div>
              </div>
            )}

            {product && (
              <div className="grid gap-4 md:grid-cols-3 rounded-md border bg-muted/30 p-4 text-sm">
                <div>
                  <div className="text-xs text-muted-foreground">المخزون الحالي</div>
                  <div className="mt-1 font-semibold">{product.stockQuantity ?? 0}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">حالة المخزون</div>
                  <div className="mt-1 font-semibold">
                    {product.stockStatus === 'IN_STOCK'
                      ? 'متوفر'
                      : product.stockStatus === 'LOW_STOCK'
                        ? 'منخفض'
                        : product.stockStatus === 'OUT_OF_STOCK'
                          ? 'منعدم'
                          : '-'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">الفئة الحالية</div>
                  <div className="mt-1 font-semibold">
                    {product.categoryDetails?.name ?? product.category ?? 'بدون فئة'}
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/products')}
              >
                إلغاء
              </Button>
              <Button type="submit" disabled={isSubmitting || createProduct.isPending || updateProduct.isPending}>
                {isEditMode ? 'تحديث المنتج' : 'حفظ المنتج'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

