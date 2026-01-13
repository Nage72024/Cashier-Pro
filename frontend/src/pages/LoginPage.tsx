import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LogIn } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useLogin } from '@/hooks/queries/useAuth';
import { loginSchema, type LoginFormData } from '@/lib/validations/auth';
import { shiftsApi } from '@/lib/ipcApi';
import { useTrialStatus } from '@/hooks/queries/useTrial';

export function LoginPage() {
  const navigate = useNavigate();
  const loginMutation = useLogin();
  const { data: trialStatus } = useTrialStatus();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: 'admin',
      password: 'Admin@123',
    },
  });

  // Check trial status and redirect if expired
  useEffect(() => {
    if (trialStatus && !trialStatus.isActivated && trialStatus.trialStatus === 'EXPIRED') {
      navigate('/activate', { replace: true });
    }
  }, [trialStatus, navigate]);

  const onSubmit = async (data: LoginFormData) => {
    try {
      await loginMutation.mutateAsync(data);
      
      // التحقق من حالة الوردية بعد تسجيل الدخول
      try {
        const shiftStatus = await shiftsApi.status();
        
        // إذا لم تكن هناك وردية مفتوحة، التوجيه إلى صفحة فتح الوردية
        if (!shiftStatus || shiftStatus.status !== 'OPEN') {
          navigate('/shifts/open');
        } else {
          // إذا كانت هناك وردية مفتوحة، التوجيه إلى Dashboard
          navigate('/dashboard');
        }
      } catch (shiftError) {
        // في حالة خطأ في التحقق من الوردية، التوجيه إلى صفحة فتح الوردية كإجراء احتياطي
        console.error('Error checking shift status:', shiftError);
        navigate('/shifts/open');
      }
    } catch (error) {
      // Error is handled by mutation
    }
  };

  useEffect(() => {
    if (!window.reversoSales?.ipc) {
      console.error('IPC bridge is not available');
    }
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Reverso Sales</CardTitle>
          <CardDescription>أدخل بياناتك لبدء جلسة الكاشير</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">اسم المستخدم</Label>
              <Input
                id="username"
                {...register('username')}
                autoComplete="username"
                disabled={loginMutation.isPending}
              />
              {errors.username && (
                <p className="text-sm text-destructive">{errors.username.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">كلمة المرور</Label>
              <Input
                id="password"
                type="password"
                {...register('password')}
                autoComplete="current-password"
                disabled={loginMutation.isPending}
              />
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password.message}</p>
              )}
            </div>
            {loginMutation.isError && (
              <div className="rounded-lg bg-destructive/10 border border-destructive/50 p-3">
                <p className="text-sm text-destructive">
                  {loginMutation.error instanceof Error
                    ? loginMutation.error.message
                    : 'فشل تسجيل الدخول'}
                </p>
              </div>
            )}
            {!window.reversoSales?.ipc && (
              <div className="rounded-lg bg-destructive/10 border border-destructive/50 p-3">
                <p className="text-sm text-destructive">
                  تحذير: IPC bridge غير متاح. يرجى إعادة تشغيل التطبيق.
                </p>
              </div>
            )}
            <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
              {loginMutation.isPending ? 'جاري التحقق...' : 'تسجيل الدخول'}
              <LogIn className="ml-2 h-4 w-4" />
            </Button>
          </form>
          <div className="mt-6 space-y-2">
            <p className="text-center text-xs text-muted-foreground">
              سيتم التحقق من الترخيص والحصول على البيانات محلياً دون اتصال.
            </p>
            <div className="rounded-lg bg-muted/50 border border-muted p-3 text-xs">
              <p className="font-medium mb-1 text-muted-foreground">بيانات الدخول الافتراضية:</p>
              <div className="space-y-1 text-muted-foreground">
                <p>اسم المستخدم: <span className="font-mono font-semibold">admin</span></p>
                <p>كلمة المرور: <span className="font-mono font-semibold">Admin@123</span></p>
                <p className="text-[10px] mt-2 opacity-75">PIN Code: 1234</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
