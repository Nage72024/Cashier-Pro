import { CheckCircle2, XCircle, AlertTriangle, Key } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useLicenseStatus } from '@/hooks/queries/useLicense';
import type { LicenseStatus } from '@/lib/ipcApi/licensing';

const getPlanName = (plan: string) => {
  const planMap: Record<string, string> = {
    TRIAL: 'تجريبي',
    YEARLY: 'سنوي',
    LIFETIME: 'مدى الحياة',
  };
  return planMap[plan] || plan;
};

const formatDate = (dateString?: string) => {
  if (!dateString) return 'غير محدد';
  try {
    return new Date(dateString).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return dateString;
  }
};

export const ActivationStatusCard = () => {
  const { data: status, isLoading } = useLicenseStatus();

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">جاري التحميل...</div>
        </CardContent>
      </Card>
    );
  }

  if (!status) {
    return (
      <Card className="border-destructive">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <XCircle className="h-5 w-5 text-destructive" />
            حالة التفعيل: غير مفعّل
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">البرنامج غير مفعّل. يرجى إدخال كود التفعيل.</p>
        </CardContent>
      </Card>
    );
  }

  const getStatusIcon = () => {
    if (status.isExpired) {
      return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
    }
    return <CheckCircle2 className="h-5 w-5 text-green-500" />;
  };

  const getStatusText = () => {
    if (status.isExpired) {
      return 'انتهى الترخيص';
    }
    return 'مفعل';
  };

  const getStatusColor = () => {
    if (status.isExpired) {
      return 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20';
    }
    return 'bg-green-500/10 text-green-600 border-green-500/20';
  };

  return (
    <Card className={status.isExpired ? 'border-yellow-500' : 'border-green-500'}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {getStatusIcon()}
          حالة التفعيل: {getStatusText()}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">نوع الخطة:</span>
          <Badge variant="outline">{getPlanName(status.planType)}</Badge>
        </div>

        {status.expiryDate && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">تاريخ الانتهاء:</span>
            <span className="text-sm font-medium">{formatDate(status.expiryDate)}</span>
          </div>
        )}

        {status.activationDate && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">تاريخ التفعيل:</span>
            <span className="text-sm font-medium">{formatDate(status.activationDate)}</span>
          </div>
        )}

        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">معرف الجهاز:</span>
          <span className="text-xs font-mono text-muted-foreground">
            {status.machineId.substring(0, 8)}...
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">عدد الأجهزة المسموح بها:</span>
          <Badge variant="secondary">1</Badge>
        </div>
      </CardContent>
    </Card>
  );
};

