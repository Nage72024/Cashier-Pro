import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStoreSettings, useUpdateStoreSettings } from '@/hooks/useSettings';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

const settingsSchema = z.object({
  storeName: z.string().min(1, 'اسم المحل مطلوب'),
  storeMode: z.string().min(1, 'وضع المحل مطلوب'),
  currency: z.string().min(1, 'العملة مطلوبة'),
  vatRate: z.number().min(0).max(100),
  logo: z.string().nullable().optional(),
});

type SettingsFormData = z.infer<typeof settingsSchema>;

export const GeneralSettingsPage = () => {
  const { user } = useAuthStore();
  const { data: settings, isLoading } = useStoreSettings();
  const updateSettingsMutation = useUpdateStoreSettings();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<SettingsFormData>({
    resolver: zodResolver(settingsSchema),
    values: settings
      ? {
          storeName: settings.storeName,
          storeMode: settings.storeMode,
          currency: settings.currency,
          vatRate: settings.vatRate * 100, // Convert to percentage
          logo: settings.logo || null,
        }
      : undefined,
  });

  const onSubmit = async (data: SettingsFormData) => {
    if (!user) return;

    try {
      await updateSettingsMutation.mutateAsync({
        actorId: user.id,
        storeName: data.storeName,
        storeMode: data.storeMode,
        currency: data.currency,
        vatRate: data.vatRate / 100, // Convert back to decimal
        logo: data.logo || null,
      });
      toast({
        title: 'تم الحفظ',
        description: 'تم حفظ الإعدادات بنجاح',
      });
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'حدث خطأ أثناء حفظ الإعدادات',
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="shadow-sm">
        <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20">
          <CardTitle className="text-xl">بيانات المحل</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="storeName">اسم المحل</Label>
                <Input id="storeName" {...register('storeName')} className="text-base" />
                {errors.storeName && (
                  <p className="text-sm text-destructive">{errors.storeName.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="storeMode">وضع المحل</Label>
              <Select
                value={watch('storeMode')}
                onValueChange={(value) => setValue('storeMode', value)}
              >
                <SelectTrigger id="storeMode">
                  <SelectValue placeholder="اختر وضع المحل" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Retail">بيع بالتجزئة (Retail)</SelectItem>
                  <SelectItem value="Wholesale">بيع بالجملة (Wholesale)</SelectItem>
                  <SelectItem value="Mixed">مختلط (Mixed)</SelectItem>
                </SelectContent>
              </Select>
              {errors.storeMode && (
                <p className="text-sm text-destructive">{errors.storeMode.message}</p>
              )}
                <p className="text-sm text-muted-foreground">
                  يحدد وضع المحل كيفية عمل النظام (بيع بالتجزئة، بالجملة، أو مختلط)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="currency">العملة</Label>
              <Select
                value={watch('currency')}
                onValueChange={(value) => setValue('currency', value)}
              >
                <SelectTrigger id="currency">
                  <SelectValue placeholder="اختر العملة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EGP">جنيه مصري (EGP)</SelectItem>
                  <SelectItem value="USD">دولار أمريكي (USD)</SelectItem>
                  <SelectItem value="EUR">يورو (EUR)</SelectItem>
                  <SelectItem value="SAR">ريال سعودي (SAR)</SelectItem>
                  <SelectItem value="AED">درهم إماراتي (AED)</SelectItem>
                </SelectContent>
              </Select>
                {errors.currency && (
                  <p className="text-sm text-destructive">{errors.currency.message}</p>
                )}
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="vatRate">نسبة الضريبة (%)</Label>
              <Input
                id="vatRate"
                type="number"
                step="0.01"
                min="0"
                max="100"
                {...register('vatRate', { valueAsNumber: true })}
              />
                {errors.vatRate && (
                  <p className="text-sm text-destructive">{errors.vatRate.message}</p>
                )}
                <p className="text-sm text-muted-foreground">
                  نسبة الضريبة المضافة (VAT) كنسبة مئوية
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="logo">رابط الشعار (URL)</Label>
                <Input
                  id="logo"
                  type="url"
                  placeholder="https://example.com/logo.png"
                  {...register('logo')}
                />
                <p className="text-sm text-muted-foreground">
                  رابط URL لشعار المحل (اختياري)
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <Button 
                type="submit" 
                disabled={updateSettingsMutation.isPending}
                className="min-w-[150px]"
              >
                {updateSettingsMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    جاري الحفظ...
                  </>
                ) : (
                  'حفظ التغييرات'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

