import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Key, Copy, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { licenseApi } from '@/lib/ipcApi/license';

export function LicenseActivationPage() {
  const [licenseKey, setLicenseKey] = useState('');
  const [machineId, setMachineId] = useState('Loading...');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'valid' | 'invalid' | null>(null);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { toast } = useToast();

  // Load machine ID on mount
  useEffect(() => {
    loadMachineId();
  }, []);

  const loadMachineId = async () => {
    try {
      const response = await licenseApi.getMachineId();
      setMachineId(response.machineId);
    } catch (error) {
      console.error('Error loading machine ID:', error);
      setMachineId('Error loading Machine ID');
    }
  };

  const copyMachineId = () => {
    navigator.clipboard.writeText(machineId);
    toast({
      title: t('common.success'),
      description: 'Machine ID copied to clipboard',
    });
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!licenseKey || licenseKey.trim() === '') {
      toast({
        variant: 'destructive',
        title: t('common.error'),
        description: 'يرجى إدخال كود التفعيل',
      });
      return;
    }

    console.log('Activation button clicked, license key:', licenseKey.substring(0, 20) + '...');
    setLoading(true);
    setStatus(null);

    try {
      console.log('Calling licenseApi.activate...');
      const result = await licenseApi.activate(licenseKey.trim());
      console.log('Activation result:', result);
      
      if (result.isValid || result.isActivated) {
        setStatus('valid');
        toast({
          title: t('common.success'),
          description: t('license.valid'),
        });
        
        setTimeout(() => {
          navigate('/dashboard');
        }, 1500);
      } else {
        setStatus('invalid');
        toast({
          variant: 'destructive',
          title: t('common.error'),
          description: result.message || t('license.invalid'),
        });
      }
    } catch (error: any) {
      console.error('Activation error:', error);
      setStatus('invalid');
      
      let errorMessage = error.message || t('license.invalid');
      
      // Map error codes to Arabic messages
      if (errorMessage.includes('LICENSE_INVALID') || errorMessage.includes('غير صالح')) {
        errorMessage = 'كود التفعيل غير صالح';
      } else if (errorMessage.includes('LICENSE_MACHINE_MISMATCH') || errorMessage.includes('لا يطابق')) {
        errorMessage = 'كود التفعيل لا يطابق هذا الجهاز';
      } else if (errorMessage.includes('IPC bridge')) {
        errorMessage = 'خطأ في الاتصال. يرجى إعادة تشغيل البرنامج';
      }
      
      toast({
        variant: 'destructive',
        title: t('common.error'),
        description: errorMessage,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-purple-50 to-pink-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="space-y-4 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary">
            <Key className="h-8 w-8 text-primary-foreground" />
          </div>
          <div>
            <CardTitle className="text-2xl">{t('license.title')}</CardTitle>
            <CardDescription>
              Enter your license key to activate Cashier Pro
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Machine ID */}
          <div className="space-y-2">
            <Label>{t('license.machineId')}</Label>
            <div className="flex gap-2">
              <Input
                value={machineId}
                readOnly
                className="font-mono text-sm"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={copyMachineId}
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Share this ID with the vendor to get your license key
            </p>
          </div>

          {/* License Key Form */}
          <form onSubmit={handleActivate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="licenseKey">{t('license.licenseKey')}</Label>
              <Input
                id="licenseKey"
                type="text"
                placeholder="XXXXX-XXXXX-XXXXX-XXXXX"
                value={licenseKey}
                onChange={(e) => setLicenseKey(e.target.value.toUpperCase())}
                required
                className="font-mono"
              />
            </div>

            {/* Status Badge */}
            {status && (
              <div className="flex items-center justify-center gap-2">
                {status === 'valid' ? (
                  <>
                    <CheckCircle className="h-5 w-5 text-green-500" />
                    <Badge variant="success">{t('license.valid')}</Badge>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-destructive" />
                    <Badge variant="destructive">{t('license.invalid')}</Badge>
                  </>
                )}
              </div>
            )}

            <Button 
              type="submit" 
              className="w-full" 
              disabled={loading || status === 'valid' || !licenseKey.trim()}
              onClick={(e) => {
                if (!licenseKey.trim()) {
                  e.preventDefault();
                  toast({
                    variant: 'destructive',
                    title: t('common.error'),
                    description: 'يرجى إدخال كود التفعيل',
                  });
                }
              }}
            >
              {loading && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
              {loading ? 'جاري التفعيل...' : t('license.activate')}
            </Button>
          </form>

          {/* Help Text */}
          <div className="rounded-lg bg-muted p-4 text-sm">
            <p className="font-medium mb-2">Need help?</p>
            <ul className="space-y-1 text-muted-foreground">
              <li>• Contact support for a license key</li>
              <li>• Make sure you're connected to the internet</li>
              <li>• Each license can only be used on one machine</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

