import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePrintSettings, useUpdatePrintSettings } from '@/hooks/useSettings';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

const printSettingsSchema = z.object({
  paperSize: z.string().min(1, 'حجم الورق مطلوب'),
  autoPrint: z.boolean(),
  autoOpenDrawer: z.boolean(),
  headerMessage: z.string().nullable().optional(),
  footerMessage: z.string().nullable().optional(),
});

type PrintSettingsFormData = z.infer<typeof printSettingsSchema>;

export const PrintersSettingsPage = () => {
  const { user } = useAuthStore();
  const { data: settings, isLoading } = usePrintSettings();
  const updateSettingsMutation = useUpdatePrintSettings();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<PrintSettingsFormData>({
    resolver: zodResolver(printSettingsSchema),
    values: settings
      ? {
          paperSize: settings.paperSize,
          autoPrint: settings.autoPrint,
          autoOpenDrawer: settings.autoOpenDrawer,
          headerMessage: settings.headerMessage || null,
          footerMessage: settings.footerMessage || null,
        }
      : undefined,
  });

  const autoPrint = watch('autoPrint');
  const autoOpenDrawer = watch('autoOpenDrawer');

  const onSubmit = async (data: PrintSettingsFormData) => {
    if (!user) return;

    try {
      await updateSettingsMutation.mutateAsync({
        actorId: user.id,
        paperSize: data.paperSize,
        autoPrint: data.autoPrint,
        autoOpenDrawer: data.autoOpenDrawer,
        headerMessage: data.headerMessage || null,
        footerMessage: data.footerMessage || null,
      });
      toast({
        title: 'تم الحفظ',
        description: 'تم حفظ إعدادات الطباعة بنجاح',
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
          <CardTitle className="text-xl">إعدادات الطباعة</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="paperSize">حجم الورق</Label>
              <Select
                value={watch('paperSize')}
                onValueChange={(value) => setValue('paperSize', value)}
              >
                <SelectTrigger id="paperSize">
                  <SelectValue placeholder="اختر حجم الورق" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="80mm">80mm (طابعة إيصالات)</SelectItem>
                  <SelectItem value="58mm">58mm (طابعة إيصالات صغيرة)</SelectItem>
                  <SelectItem value="A4">A4 (ورق عادي)</SelectItem>
                  <SelectItem value="A5">A5 (ورق صغير)</SelectItem>
                </SelectContent>
              </Select>
              {errors.paperSize && (
                <p className="text-sm text-destructive">{errors.paperSize.message}</p>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-center space-x-2 space-x-reverse">
                <input
                  type="checkbox"
                  id="autoPrint"
                  checked={autoPrint}
                  onChange={(e) => setValue('autoPrint', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <Label htmlFor="autoPrint" className="cursor-pointer">
                  الطباعة التلقائية
                </Label>
              </div>
              <p className="text-sm text-muted-foreground">
                طباعة الفواتير تلقائياً بعد إتمام البيع
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center space-x-2 space-x-reverse">
                <input
                  type="checkbox"
                  id="autoOpenDrawer"
                  checked={autoOpenDrawer}
                  onChange={(e) => setValue('autoOpenDrawer', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <Label htmlFor="autoOpenDrawer" className="cursor-pointer">
                  فتح الدرج التلقائي
                </Label>
              </div>
              <p className="text-sm text-muted-foreground">
                فتح درج النقد تلقائياً بعد إتمام البيع
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="headerMessage">رسالة الرأس</Label>
              <Textarea
                id="headerMessage"
                placeholder="رسالة تظهر في أعلى الإيصال..."
                {...register('headerMessage')}
                rows={3}
              />
              <p className="text-sm text-muted-foreground">
                رسالة اختيارية تظهر في أعلى كل إيصال
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="footerMessage">رسالة التذييل</Label>
              <Textarea
                id="footerMessage"
                placeholder="رسالة تظهر في أسفل الإيصال..."
                {...register('footerMessage')}
                rows={3}
              />
              <p className="text-sm text-muted-foreground">
                رسالة اختيارية تظهر في أسفل كل إيصال
              </p>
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

