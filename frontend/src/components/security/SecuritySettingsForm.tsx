import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Shield, Lock, Key, Database } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  useSecuritySettings,
  useUpdateSecuritySettings,
  useRegenerateEncryptionKeys,
} from '@/hooks/queries/useSecurity';
import { useToast } from '@/hooks/use-toast';
import { useAuthStore } from '@/store/authStore';
import { Loader2 } from 'lucide-react';

const securitySchema = z.object({
  loginProtection: z.boolean(),
  sessionTimeout: z.number().min(5).max(480),
  forceLogoutEnabled: z.boolean(),
  twoFactorEnabled: z.boolean(),
  posPinEnabled: z.boolean(),
  posAutoLock: z.number().min(1).max(60),
  posForcePinReopen: z.boolean(),
  databaseEncryption: z.boolean(),
  criticalFilesProtection: z.boolean(),
});

type SecurityFormData = z.infer<typeof securitySchema>;

export const SecuritySettingsForm = () => {
  const { user } = useAuthStore();
  const { toast } = useToast();
  const { data: settings, isLoading } = useSecuritySettings();
  const updateMutation = useUpdateSecuritySettings();
  const regenerateKeysMutation = useRegenerateEncryptionKeys();

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
    setValue,
  } = useForm<SecurityFormData>({
    resolver: zodResolver(securitySchema),
    values: settings
      ? {
          loginProtection: settings.loginProtection,
          sessionTimeout: settings.sessionTimeout,
          forceLogoutEnabled: settings.forceLogoutEnabled,
          twoFactorEnabled: settings.twoFactorEnabled,
          posPinEnabled: settings.posPinEnabled,
          posAutoLock: settings.posAutoLock,
          posForcePinReopen: settings.posForcePinReopen,
          databaseEncryption: settings.databaseEncryption,
          criticalFilesProtection: settings.criticalFilesProtection,
        }
      : undefined,
  });

  const onSubmit = async (data: SecurityFormData) => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: 'يجب تسجيل الدخول أولاً',
      });
      return;
    }

    try {
      await updateMutation.mutateAsync(data);
      toast({
        title: 'نجح',
        description: 'تم تحديث إعدادات الأمان بنجاح',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'فشل',
        description: error instanceof Error ? error.message : 'فشل تحديث إعدادات الأمان',
      });
    }
  };

  const handleRegenerateKeys = async () => {
    if (!user || user.role !== 'admin') {
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: 'هذه العملية متاحة للمدير فقط',
      });
      return;
    }

    if (!confirm('هل أنت متأكد من إعادة توليد مفاتيح التشفير؟ هذه العملية لا يمكن التراجع عنها.')) {
      return;
    }

    try {
      await regenerateKeysMutation.mutateAsync();
      toast({
        title: 'نجح',
        description: 'تم إعادة توليد مفاتيح التشفير بنجاح',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'فشل',
        description: error instanceof Error ? error.message : 'فشل إعادة توليد مفاتيح التشفير',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="text-center">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Security Hardening */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            إعدادات الأذونات والحماية
          </CardTitle>
          <CardDescription>إعدادات حماية تسجيل الدخول والجلسات</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="loginProtection">تفعيل حماية تسجيل الدخول</Label>
              <p className="text-sm text-muted-foreground">
                تفعيل حماية إضافية عند تسجيل الدخول
              </p>
            </div>
            <Switch
              id="loginProtection"
              checked={watch('loginProtection')}
              onCheckedChange={(checked) => setValue('loginProtection', checked)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="sessionTimeout">مدة الجلسة (بالدقائق)</Label>
            <Input
              id="sessionTimeout"
              type="number"
              min={5}
              max={480}
              {...register('sessionTimeout', { valueAsNumber: true })}
            />
            {errors.sessionTimeout && (
              <p className="text-sm text-destructive">{errors.sessionTimeout.message}</p>
            )}
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="forceLogoutEnabled">إجبار تسجيل الخروج بعد مدة</Label>
              <p className="text-sm text-muted-foreground">
                إجبار تسجيل الخروج تلقائياً بعد انتهاء مدة الجلسة
              </p>
            </div>
            <Switch
              id="forceLogoutEnabled"
              checked={watch('forceLogoutEnabled')}
              onCheckedChange={(checked) => setValue('forceLogoutEnabled', checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="twoFactorEnabled">التحقق بخطوتين (2FA) للمدير</Label>
              <p className="text-sm text-muted-foreground">
                تفعيل التحقق بخطوتين للمستخدمين ذوي صلاحيات المدير
              </p>
            </div>
            <Switch
              id="twoFactorEnabled"
              checked={watch('twoFactorEnabled')}
              onCheckedChange={(checked) => setValue('twoFactorEnabled', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* PIN Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            إعدادات PIN لشاشة POS
          </CardTitle>
          <CardDescription>إعدادات PIN لفتح الوردية وإعادة فتح الشاشة</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="posPinEnabled">تفعيل فتح الوردية بـ PIN</Label>
              <p className="text-sm text-muted-foreground">
                يتطلب إدخال PIN عند فتح الوردية
              </p>
            </div>
            <Switch
              id="posPinEnabled"
              checked={watch('posPinEnabled')}
              onCheckedChange={(checked) => setValue('posPinEnabled', checked)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="posAutoLock">مدة القفل التلقائي (بالدقائق)</Label>
            <Input
              id="posAutoLock"
              type="number"
              min={1}
              max={60}
              {...register('posAutoLock', { valueAsNumber: true })}
            />
            {errors.posAutoLock && (
              <p className="text-sm text-destructive">{errors.posAutoLock.message}</p>
            )}
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="posForcePinReopen">إجبار إدخال PIN عند إعادة فتح الشاشة</Label>
              <p className="text-sm text-muted-foreground">
                يتطلب إدخال PIN عند إعادة فتح شاشة POS بعد القفل
              </p>
            </div>
            <Switch
              id="posForcePinReopen"
              checked={watch('posForcePinReopen')}
              onCheckedChange={(checked) => setValue('posForcePinReopen', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Encryption Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            إعدادات التشفير وتخزين البيانات
          </CardTitle>
          <CardDescription>حالة التشفير وإدارة المفاتيح</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="databaseEncryption">تشفير قاعدة البيانات</Label>
              <p className="text-sm text-muted-foreground">
                حالة تشفير قاعدة البيانات
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                {watch('databaseEncryption') ? 'مفعّل' : 'غير مفعّل'}
              </span>
              <Switch
                id="databaseEncryption"
                checked={watch('databaseEncryption')}
                onCheckedChange={(checked) => setValue('databaseEncryption', checked)}
                disabled={watch('databaseEncryption')} // Can't disable encryption once enabled
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="criticalFilesProtection">حماية الملفات الحساسة</Label>
              <p className="text-sm text-muted-foreground">
                حماية الملفات الحساسة من الوصول غير المصرح به
              </p>
            </div>
            <Switch
              id="criticalFilesProtection"
              checked={watch('criticalFilesProtection')}
              onCheckedChange={(checked) => setValue('criticalFilesProtection', checked)}
            />
          </div>

          {user?.role === 'admin' && (
            <div className="pt-4 border-t">
              <Button
                variant="outline"
                onClick={handleRegenerateKeys}
                disabled={regenerateKeysMutation.isPending}
              >
                {regenerateKeysMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    جاري التوليد...
                  </>
                ) : (
                  <>
                    <Key className="mr-2 h-4 w-4" />
                    إعادة توليد مفاتيح التشفير
                  </>
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Submit Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleSubmit(onSubmit)}
          disabled={updateMutation.isPending}
        >
          {updateMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              جاري الحفظ...
            </>
          ) : (
            'حفظ الإعدادات'
          )}
        </Button>
      </div>
    </div>
  );
};

