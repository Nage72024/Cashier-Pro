import { useState } from 'react';
import { Smartphone, RefreshCw, Copy, Calendar } from 'lucide-react';
import { ActivationStatusCard } from '@/components/activation/ActivationStatusCard';
import { ActivationForm } from '@/components/activation/ActivationForm';
import { ProductKeyInfo } from '@/components/activation/ProductKeyInfo';
import { useLicenseStatus } from '@/hooks/queries/useLicense';
import { useTrialStatus } from '@/hooks/queries/useTrial';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';

export const ActivationTab = () => {
  const { data: status } = useLicenseStatus();
  const { data: trialStatus } = useTrialStatus();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [mode, setMode] = useState<'activate' | 'change' | 'reactivate'>('activate');

  const handleSuccess = () => {
    // Refresh status after successful activation
    window.location.reload();
  };

  const handleRevalidate = async () => {
    try {
      // Invalidate and refetch trial and license status
      await queryClient.invalidateQueries({ queryKey: ['trial-status'] });
      await queryClient.invalidateQueries({ queryKey: ['license', 'status'] });
      toast({
        title: 'نجح',
        description: 'تم إعادة التحقق من حالة التفعيل',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'خطأ',
        description: 'فشل إعادة التحقق',
      });
    }
  };

  const handleCopyDeviceId = () => {
    const deviceId = status?.machineId || trialStatus?.deviceHash || '';
    if (deviceId) {
      navigator.clipboard.writeText(deviceId);
      toast({
        title: 'نجح',
        description: 'تم نسخ Device ID',
      });
    }
  };

  const appVersion = '1.0.0'; // You can get this from package.json or env

  return (
    <div className="space-y-6">
      <ActivationStatusCard />

      {/* Device and Version Info */}
      <Card>
        <CardHeader>
          <CardTitle>معلومات الجهاز والنسخة</CardTitle>
          <CardDescription>معلومات الجهاز ونسخة البرنامج</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label className="flex items-center gap-2">
              <Smartphone className="h-4 w-4" />
              Device ID
            </Label>
            <div className="flex gap-2">
              <Input
                value={status?.machineId || trialStatus?.deviceHash || ''}
                readOnly
                className="font-mono text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleCopyDeviceId}
                title="نسخ"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>نسخة البرنامج</Label>
            <Input value={appVersion} readOnly />
          </div>

          {trialStatus && !trialStatus.isActivated && (
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                الأيام المتبقية
              </Label>
              <div className="rounded-lg bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 p-3">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  {trialStatus.trialDaysLeft > 0
                    ? `متبقي ${trialStatus.trialDaysLeft} يوم على انتهاء الفترة التجريبية`
                    : 'انتهت الفترة التجريبية'}
                </p>
              </div>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={handleRevalidate}
            className="w-full"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            إعادة التفعيل (Revalidate)
          </Button>
        </CardContent>
      </Card>

      {status ? (
        <>
          <div className="flex gap-2">
            <button
              onClick={() => setMode('change')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                mode === 'change'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
              }`}
            >
              تغيير مفتاح التفعيل
            </button>
            <button
              onClick={() => setMode('reactivate')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                mode === 'reactivate'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
              }`}
            >
              إعادة تفعيل
            </button>
          </div>

          {(mode === 'change' || mode === 'reactivate') && (
            <ActivationForm mode={mode} onSuccess={handleSuccess} />
          )}

          <ProductKeyInfo />
        </>
      ) : (
        <ActivationForm mode="activate" onSuccess={handleSuccess} />
      )}
    </div>
  );
};

