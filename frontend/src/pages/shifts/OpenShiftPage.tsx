import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useStartShift, useShiftStatus } from '@/hooks/queries/useShifts';
import { useAuthStore } from '@/store/authStore';

const openShiftSchema = z.object({
  openingBalance: z.number().min(0, 'يجب أن يكون الرصيد الافتتاحي أكبر من أو يساوي 0'),
  notes: z.string().optional(),
});

type OpenShiftFormData = z.infer<typeof openShiftSchema>;

export const OpenShiftPage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const startShiftMutation = useStartShift();
  const { data: existingShift, isLoading: isLoadingShift } = useShiftStatus();
  const [showResumeModal, setShowResumeModal] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OpenShiftFormData>({
    resolver: zodResolver(openShiftSchema),
    defaultValues: {
      openingBalance: 0,
    },
  });

  useEffect(() => {
    if (!isLoadingShift && existingShift && existingShift.status === 'OPEN') {
      setShowResumeModal(true);
    }
  }, [existingShift, isLoadingShift]);

  const handleResumeShift = () => {
    setShowResumeModal(false);
    navigate('/shifts/current');
  };

  const handleStartNewShift = () => {
    setShowResumeModal(false);
  };

  const onSubmit = async (data: OpenShiftFormData) => {
    if (!user || !user.id) {
      console.error('User not authenticated or user ID missing', { user });
      alert('يجب تسجيل الدخول أولاً');
      return;
    }

    // Log the user ID being sent for debugging

    try {
      await startShiftMutation.mutateAsync({
        operatorId: user.id,
        openingBalance: data.openingBalance,
        notes: data.notes || null,
      });
      navigate('/pos');
    } catch (error) {
      console.error('Start shift error:', error);
      // If user not found, suggest re-login
      if (error instanceof Error && error.message.includes('USER_NOT_FOUND')) {
        alert('خطأ في بيانات المستخدم. يرجى تسجيل الخروج وإعادة تسجيل الدخول.');
      }
    }
  };

  if (isLoadingShift) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <>
      <Dialog open={showResumeModal} onOpenChange={setShowResumeModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>وردية غير مغلقة</DialogTitle>
            <DialogDescription>
              تم العثور على وردية لم يتم إغلاقها. هل تريد استكمالها؟
            </DialogDescription>
          </DialogHeader>
          {existingShift && (
            <div className="space-y-2 py-4">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">رقم الوردية:</span>
                <span className="font-medium">#{existingShift.shiftNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">فتحت بواسطة:</span>
                <span className="font-medium">{existingShift.openedBy.username}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">وقت الفتح:</span>
                <span className="font-medium">
                  {new Date(existingShift.openedAt).toLocaleString('ar-EG')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">النقد المتوقع:</span>
                <span className="font-medium">{existingShift.expectedCash.toFixed(2)} EGP</span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={handleStartNewShift}>
              فتح وردية جديدة
            </Button>
            <Button onClick={handleResumeShift}>
              استكمال الوردية الحالية
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="container mx-auto py-6 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>فتح وردية جديدة</CardTitle>
            <CardDescription>أدخل عهدة بداية الوردية</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="openingBalance">العهدة الافتتاحية (EGP)</Label>
                <Input
                  id="openingBalance"
                  type="number"
                  step="0.01"
                  min="0"
                  {...register('openingBalance', { valueAsNumber: true })}
                  disabled={startShiftMutation.isPending}
                />
                {errors.openingBalance && (
                  <p className="text-sm text-destructive">{errors.openingBalance.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">ملاحظات (اختياري)</Label>
                <Input
                  id="notes"
                  {...register('notes')}
                  disabled={startShiftMutation.isPending}
                />
              </div>
              {startShiftMutation.isError && (
                <div className="rounded-lg bg-destructive/10 border border-destructive/50 p-3">
                  <p className="text-sm text-destructive">
                    {startShiftMutation.error instanceof Error
                      ? startShiftMutation.error.message
                      : 'فشل فتح الوردية'}
                  </p>
                </div>
              )}
              <div className="flex gap-2">
                <Button type="submit" disabled={startShiftMutation.isPending}>
                  {startShiftMutation.isPending ? 'جاري الفتح...' : 'فتح وردية'}
                </Button>
                <Button type="button" variant="outline" onClick={() => navigate('/shifts')}>
                  إلغاء
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </>
  );
};

