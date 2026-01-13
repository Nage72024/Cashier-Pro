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
import { useCustomer, useCreateCustomer, useUpdateCustomer } from '@/hooks/queries/useCustomers';
import { useAuthStore } from '@/store/authStore';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';

const customerSchema = z.object({
  name: z.string().min(1, 'الاسم مطلوب'),
  phone: z.string().optional().or(z.literal('')),
  email: z.string().email('البريد الإلكتروني غير صحيح').optional().or(z.literal('')),
  address: z.string().optional().or(z.literal('')),
  password: z.string().optional().or(z.literal('')),
  openingBalance: z.coerce.number().default(0),
  creditLimit: z.coerce.number().default(0),
});

type CustomerFormData = z.infer<typeof customerSchema>;

export const CustomerEditorPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuthStore();
  const { toast } = useToast();
  const { data: customer, isLoading } = useCustomer(id);
  const createCustomerMutation = useCreateCustomer();
  const updateCustomerMutation = useUpdateCustomer();

  const isEdit = !!id && !!customer;

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      address: '',
      password: '',
      openingBalance: 0,
      creditLimit: 0,
    },
  });

  // Update form when customer data loads
  useEffect(() => {
    if (customer && isEdit) {
      reset({
        name: customer.name,
        phone: customer.phone ?? '',
        email: customer.email ?? '',
        address: customer.address ?? '',
        password: '',
        openingBalance: customer.opening_balance,
        creditLimit: customer.credit_limit,
      });
    }
  }, [customer, isEdit, reset]);

  const onSubmit = async (data: CustomerFormData) => {
    if (!currentUser) return;

    try {
      if (isEdit) {
        await updateCustomerMutation.mutateAsync({
          id: id!,
          name: data.name,
          phone: data.phone || null,
          email: data.email || null,
          address: data.address || null,
          creditLimit: data.creditLimit,
          updatedBy: currentUser.id,
        });
        toast({
          title: 'تم التحديث',
          description: 'تم تحديث بيانات العميل بنجاح',
        });
      } else {
        await createCustomerMutation.mutateAsync({
          name: data.name,
          phone: data.phone || null,
          email: data.email || null,
          address: data.address || null,
          password: data.password || null,
          openingBalance: data.openingBalance,
          creditLimit: data.creditLimit,
          createdBy: currentUser.id,
        });
        toast({
          title: 'تم الإضافة',
          description: 'تم إضافة العميل بنجاح',
        });
      }
      navigate('/customers');
    } catch (error) {
      toast({
        title: 'خطأ',
        description: error instanceof Error ? error.message : 'حدث خطأ أثناء الحفظ',
        variant: 'destructive',
      });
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
        <Button variant="ghost" size="icon" onClick={() => navigate('/customers')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">{isEdit ? 'تعديل عميل' : 'إضافة عميل جديد'}</h1>
          <p className="text-muted-foreground">{isEdit ? 'تعديل بيانات العميل' : 'إنشاء حساب عميل جديد'}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>بيانات العميل</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit as any)} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">
                الاسم <span className="text-destructive">*</span>
              </Label>
              <Input id="name" {...register('name')} placeholder="اسم العميل" />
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
              <Label htmlFor="openingBalance">الرصيد الابتدائي</Label>
              <Input
                id="openingBalance"
                {...register('openingBalance', { valueAsNumber: true })}
                type="number"
                step="0.01"
                placeholder="0.00"
                disabled={isEdit}
              />
              {errors.openingBalance && (
                <p className="text-sm text-destructive">{errors.openingBalance.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="creditLimit">حد الائتمان</Label>
              <Input
                id="creditLimit"
                {...register('creditLimit', { valueAsNumber: true })}
                type="number"
                step="0.01"
                placeholder="0.00"
              />
              {errors.creditLimit && (
                <p className="text-sm text-destructive">{errors.creditLimit.message}</p>
              )}
            </div>

            {!isEdit && (
              <div className="space-y-2">
                <Label htmlFor="password">كلمة المرور (اختياري - إذا كان العميل سيدخل على النظام)</Label>
                <Input id="password" {...register('password')} type="password" placeholder="كلمة المرور" />
                {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">العنوان</Label>
            <Textarea id="address" {...register('address')} placeholder="عنوان العميل" rows={3} />
            {errors.address && <p className="text-sm text-destructive">{errors.address.message}</p>}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => navigate('/customers')}>
              إلغاء
            </Button>
            <Button type="submit" disabled={createCustomerMutation.isPending || updateCustomerMutation.isPending}>
              {createCustomerMutation.isPending || updateCustomerMutation.isPending
                ? 'جاري الحفظ...'
                : isEdit
                  ? 'حفظ التغييرات'
                  : 'إضافة العميل'}
            </Button>
          </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

