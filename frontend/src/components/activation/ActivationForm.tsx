import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Key, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useActivateLicense, useChangeActivationKey, useReactivateLicense } from '@/hooks/queries/useLicense';
import { useToast } from '@/hooks/use-toast';

const activationSchema = z.object({
  activationKey: z.string().min(1, 'مفتاح التفعيل مطلوب'),
});

type ActivationFormData = z.infer<typeof activationSchema>;

interface ActivationFormProps {
  mode?: 'activate' | 'change' | 'reactivate';
  onSuccess?: () => void;
}

export const ActivationForm = ({ mode = 'activate', onSuccess }: ActivationFormProps) => {
  const { toast } = useToast();
  const activateMutation = useActivateLicense();
  const changeKeyMutation = useChangeActivationKey();
  const reactivateMutation = useReactivateLicense();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ActivationFormData>({
    resolver: zodResolver(activationSchema),
  });

  const getMutation = () => {
    switch (mode) {
      case 'change':
        return changeKeyMutation;
      case 'reactivate':
        return reactivateMutation;
      default:
        return activateMutation;
    }
  };

  const getTitle = () => {
    switch (mode) {
      case 'change':
        return 'تغيير مفتاح التفعيل';
      case 'reactivate':
        return 'إعادة تفعيل';
      default:
        return 'تفعيل الترخيص';
    }
  };

  const getDescription = () => {
    switch (mode) {
      case 'change':
        return 'أدخل مفتاح التفعيل الجديد';
      case 'reactivate':
        return 'أدخل مفتاح التفعيل لإعادة التفعيل';
      default:
        return 'أدخل مفتاح التفعيل لتفعيل البرنامج';
    }
  };

  const mutation = getMutation();
  const isLoading = mutation.isPending;

  const onSubmit = async (data: ActivationFormData) => {
    console.log('Activation form submitted:', { activationKey: data.activationKey, mode });
    
    if (!data.activationKey || data.activationKey.trim() === '') {
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: 'يرجى إدخال مفتاح التفعيل',
      });
      return;
    }

    try {
      console.log('Calling mutation with activation key:', data.activationKey.substring(0, 20) + '...');
      const result = await mutation.mutateAsync(data.activationKey.trim());
      console.log('Activation successful:', result);
      
      toast({
        title: 'نجح',
        description: 'تم تفعيل النسخة بنجاح',
      });
      reset();
      onSuccess?.();
    } catch (error) {
      console.error('Activation error:', error);
      
      const errorMessage =
        error instanceof Error
          ? error.message
          : mode === 'change'
            ? 'فشل تغيير مفتاح التفعيل'
            : mode === 'reactivate'
              ? 'فشل إعادة التفعيل'
              : 'فشل تفعيل الترخيص';

      let displayMessage = errorMessage;

      // Map error codes to Arabic messages
      if (errorMessage.includes('LICENSE_INVALID') || errorMessage.includes('غير صالح')) {
        displayMessage = 'كود التفعيل غير صالح';
      } else if (errorMessage.includes('LICENSE_MACHINE_MISMATCH') || errorMessage.includes('لا يطابق')) {
        displayMessage = 'كود التفعيل لا يطابق هذا الجهاز';
      } else if (errorMessage.includes('LICENSE_EXPIRED') || errorMessage.includes('انتهت')) {
        displayMessage = 'انتهت صلاحية الترخيص';
      } else if (errorMessage.includes('LICENSE_NOT_FOUND')) {
        displayMessage = 'لا يوجد ترخيص مفعّل لتغييره';
      } else if (errorMessage.includes('IPC bridge')) {
        displayMessage = 'خطأ في الاتصال. يرجى إعادة تشغيل البرنامج';
      }

      toast({
        variant: 'destructive',
        title: 'فشل',
        description: displayMessage,
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Key className="h-5 w-5" />
          {getTitle()}
        </CardTitle>
        <CardDescription>{getDescription()}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="activationKey">مفتاح التفعيل</Label>
            <Input
              id="activationKey"
              {...register('activationKey')}
              placeholder="XXXX-XXXX-XXXX-XXXX"
              disabled={isLoading}
              autoFocus
            />
            {errors.activationKey && (
              <p className="text-sm text-destructive">{errors.activationKey.message}</p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                جاري التفعيل...
              </>
            ) : (
              'تفعيل الآن'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

