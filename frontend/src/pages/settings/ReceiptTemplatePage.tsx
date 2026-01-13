import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePrintSettings, useUpdatePrintSettings } from '@/hooks/useSettings';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks/use-toast';
import { Eye } from 'lucide-react';

const receiptTemplateSchema = z.object({
  headerMessage: z.string().nullable().optional(),
  footerMessage: z.string().nullable().optional(),
});

type ReceiptTemplateFormData = z.infer<typeof receiptTemplateSchema>;

export const ReceiptTemplatePage = () => {
  const { user } = useAuthStore();
  const { data: settings, isLoading } = usePrintSettings();
  const updateSettingsMutation = useUpdatePrintSettings();
  const { toast } = useToast();
  const [showPreview, setShowPreview] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
  } = useForm<ReceiptTemplateFormData>({
    resolver: zodResolver(receiptTemplateSchema),
    values: settings
      ? {
          headerMessage: settings.headerMessage || null,
          footerMessage: settings.footerMessage || null,
        }
      : undefined,
  });

  const headerMessage = watch('headerMessage') || '';
  const footerMessage = watch('footerMessage') || '';

  const onSubmit = async (data: ReceiptTemplateFormData) => {
    if (!user) return;

    try {
      await updateSettingsMutation.mutateAsync({
        actorId: user.id,
        headerMessage: data.headerMessage || null,
        footerMessage: data.footerMessage || null,
      });
      toast({
        title: 'تم الحفظ',
        description: 'تم حفظ قالب الفاتورة بنجاح',
      });
    } catch (error: any) {
      toast({
        title: 'خطأ',
        description: error.message || 'حدث خطأ أثناء حفظ القالب',
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return <div className="container mx-auto py-6">جاري التحميل...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>تخصيص القالب</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="headerMessage">رسالة الرأس</Label>
                <Textarea
                  id="headerMessage"
                  placeholder="مثال: مرحباً بكم في متجرنا..."
                  {...register('headerMessage')}
                  rows={4}
                />
                <p className="text-sm text-muted-foreground">
                  رسالة تظهر في أعلى كل إيصال (اختياري)
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="footerMessage">رسالة التذييل</Label>
                <Textarea
                  id="footerMessage"
                  placeholder="مثال: شكراً لزيارتكم..."
                  {...register('footerMessage')}
                  rows={4}
                />
                <p className="text-sm text-muted-foreground">
                  رسالة تظهر في أسفل كل إيصال (اختياري)
                </p>
              </div>

              <div className="flex gap-2">
                <Button type="submit" disabled={updateSettingsMutation.isPending}>
                  {updateSettingsMutation.isPending ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowPreview(!showPreview)}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  {showPreview ? 'إخفاء المعاينة' : 'معاينة'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {showPreview && (
          <Card>
            <CardHeader>
              <CardTitle>معاينة الإيصال</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 bg-white min-h-[400px]">
                <div className="text-center space-y-4">
                  {headerMessage && (
                    <div className="border-b pb-2">
                      <p className="text-sm whitespace-pre-line">{headerMessage}</p>
                    </div>
                  )}
                  
                  <div className="space-y-2 text-right">
                    <div className="font-bold text-lg">فاتورة #12345</div>
                    <div className="text-sm text-gray-600">التاريخ: {new Date().toLocaleDateString('ar-EG')}</div>
                    <div className="text-sm text-gray-600">الوقت: {new Date().toLocaleTimeString('ar-EG')}</div>
                    <div className="border-t pt-2 mt-4">
                      <div className="flex justify-between">
                        <span>منتج 1</span>
                        <span>100.00 ج.م</span>
                      </div>
                      <div className="flex justify-between">
                        <span>منتج 2</span>
                        <span>50.00 ج.م</span>
                      </div>
                    </div>
                    <div className="border-t pt-2 mt-4">
                      <div className="flex justify-between font-bold">
                        <span>الإجمالي</span>
                        <span>150.00 ج.م</span>
                      </div>
                    </div>
                  </div>

                  {footerMessage && (
                    <div className="border-t pt-2 mt-4">
                      <p className="text-sm whitespace-pre-line">{footerMessage}</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

