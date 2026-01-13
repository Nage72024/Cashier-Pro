import { Key, Calendar, RefreshCw, Copy } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useLicenseStatus } from '@/hooks/queries/useLicense';
import { useToast } from '@/hooks/use-toast';
import { useState } from 'react';

const formatDate = (dateString?: string) => {
  if (!dateString) return 'غير محدد';
  try {
    return new Date(dateString).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateString;
  }
};

const maskActivationKey = (key?: string) => {
  if (!key) return 'غير متوفر';
  // Show first 4 and last 4 characters, mask the rest
  if (key.length <= 8) return key;
  const start = key.substring(0, 4);
  const end = key.substring(key.length - 4);
  return `${start}-****-****-${end}`;
};

export const ProductKeyInfo = () => {
  const { data: status, isLoading } = useLicenseStatus();
  const { toast } = useToast();
  const [showFullKey, setShowFullKey] = useState(false);

  const handleCopyKey = () => {
    if (status) {
      // Get the actual key from secureStore would require a new API endpoint
      // For now, we'll just copy the masked version
      const masked = maskActivationKey(status.machineId);
      navigator.clipboard.writeText(masked);
      toast({
        title: 'نجح',
        description: 'تم نسخ المفتاح',
      });
    }
  };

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
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Key className="h-5 w-5" />
          معلومات مفتاح المنتج
        </CardTitle>
        <CardDescription>تفاصيل مفتاح التفعيل المستخدم</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">المفتاح المستخدم:</span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-mono">
                {showFullKey ? status.machineId : maskActivationKey(status.machineId)}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCopyKey}
                className="h-8 w-8 p-0"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {status.activationDate && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              تاريخ التفعيل:
            </span>
            <span className="text-sm font-medium">{formatDate(status.activationDate)}</span>
          </div>
        )}

        {status.lastCheckDate && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground flex items-center gap-2">
              <RefreshCw className="h-4 w-4" />
              آخر فحص:
            </span>
            <span className="text-sm font-medium">{formatDate(status.lastCheckDate)}</span>
          </div>
        )}

        <div className="pt-4 border-t">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFullKey(!showFullKey)}
            className="w-full"
          >
            {showFullKey ? 'إخفاء المفتاح' : 'إظهار المفتاح الكامل'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

