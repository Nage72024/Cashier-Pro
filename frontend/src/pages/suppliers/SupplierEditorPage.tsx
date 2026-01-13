import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useSupplier, useCreateSupplier, useUpdateSupplier } from '@/hooks/queries/useSuppliers';
import { useAuthStore } from '@/store/authStore';

const supplierSchema = z.object({
  name: z.string().min(1, 'الاسم مطلوب'),
  phone: z.string().optional().or(z.literal('')),
  email: z.string().email('البريد الإلكتروني غير صحيح').optional().or(z.literal('')),
  contactInfo: z.string().optional().or(z.literal('')),
  taxNumber: z.string().optional().or(z.literal('')),
  address: z.string().optional().or(z.literal('')),
  openingBalance: z.coerce.number().default(0),
});

type SupplierFormData = z.infer<typeof supplierSchema>;

export const SupplierEditorPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuthStore();
  const { data: supplier, isLoading } = useSupplier(id);
  const createSupplierMutation = useCreateSupplier();
  const updateSupplierMutation = useUpdateSupplier();

  const isEdit = !!id && !!supplier;

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      contactInfo: '',
      taxNumber: '',
      address: '',
      openingBalance: 0,
    },
  });

  // Update form when supplier data loads
  useEffect(() => {
    if (supplier && isEdit) {
      reset({
        name: supplier.name,
        phone: supplier.phone ?? '',
        email: supplier.email ?? '',
        contactInfo: supplier.contactInfo ?? '',
        taxNumber: supplier.taxNumber ?? '',
        address: supplier.address ?? '',
        openingBalance: supplier.openingBalance,
      });
    }
  }, [supplier, isEdit, reset]);

  const onSubmit = async (data: SupplierFormData) => {
    if (!currentUser) return;

    try {
      if (isEdit) {
        await updateSupplierMutation.mutateAsync({
          id: id!,
          name: data.name,
          phone: data.phone || null,
          email: data.email || null,
          contactInfo: data.contactInfo || null,
          taxNumber: data.taxNumber || null,
          address: data.address || null,
          updatedBy: currentUser.id,
        });
      } else {
        await createSupplierMutation.mutateAsync({
          name: data.name,
          phone: data.phone || null,
          email: data.email || null,
          contactInfo: data.contactInfo || null,
          taxNumber: data.taxNumber || null,
          address: data.address || null,
          openingBalance: data.openingBalance,
          createdBy: currentUser.id,
        });
      }
      navigate('/suppliers');
    } catch (error) {
      console.error('Save supplier error:', error);
      window.alert(error instanceof Error ? error.message : 'تعذر حفظ المورد');
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <p>جاري التحميل...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/suppliers')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">{isEdit ? 'تعديل مورد' : 'إضافة مورد جديد'}</h1>
          <p className="text-muted-foreground">{isEdit ? 'تعديل بيانات المورد' : 'إنشاء مورد جديد'}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>بيانات المورد</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit as any)} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">
                  الاسم <span className="text-destructive">*</span>
                </Label>
                <Input id="name" {...register('name')} placeholder="اسم المورد" />
                {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">رقم الهاتف</Label>
                <Input id="phone" {...register('phone')} placeholder="رقم الهاتف" type="tel" />
                {errors.phone && <p className="text-sm text-destructive">{errors.phone.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">البريد الإلكتروني (اختياري)</Label>
                <Input id="email" {...register('email')} placeholder="example@email.com" type="email" />
                {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="taxNumber">الرقم الضريبي</Label>
                <Input id="taxNumber" {...register('taxNumber')} placeholder="الرقم الضريبي" />
                {errors.taxNumber && <p className="text-sm text-destructive">{errors.taxNumber.message}</p>}
              </div>

              {!isEdit && (
                <div className="space-y-2">
                  <Label htmlFor="openingBalance">الرصيد الابتدائي</Label>
                  <Input
                    id="openingBalance"
                    {...register('openingBalance', { valueAsNumber: true })}
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                  />
                  {errors.openingBalance && (
                    <p className="text-sm text-destructive">{errors.openingBalance.message}</p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="contactInfo">معلومات الاتصال</Label>
              <Textarea id="contactInfo" {...register('contactInfo')} placeholder="معلومات الاتصال الإضافية" rows={2} />
              {errors.contactInfo && <p className="text-sm text-destructive">{errors.contactInfo.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">العنوان</Label>
              <Textarea id="address" {...register('address')} placeholder="عنوان المورد" rows={3} />
              {errors.address && <p className="text-sm text-destructive">{errors.address.message}</p>}
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => navigate('/suppliers')}>
                إلغاء
              </Button>
              <Button type="submit" disabled={createSupplierMutation.isPending || updateSupplierMutation.isPending}>
                {createSupplierMutation.isPending || updateSupplierMutation.isPending
                  ? 'جاري الحفظ...'
                  : isEdit
                    ? 'حفظ التغييرات'
                    : 'إضافة المورد'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

