import { useState } from 'react';
import {
  Download,
  Upload,
  Trash2,
  Database,
  Clock,
  HardDrive,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/store/authStore';
import { useToast } from '@/hooks/use-toast';
import {
  useBackupList,
  useCreateBackup,
  useDeleteBackup,
  useDownloadBackup,
  useRestoreBackup,
  useBackupScheduleSettings,
  useUpdateBackupSchedule,
  useUploadBackup,
} from '@/hooks/queries/useBackup';
import type { BackupRecord } from '@/lib/ipcApi/backup';

export const BackupRestorePage = () => {
  const { user } = useAuthStore();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('backups');
  const [deleteTarget, setDeleteTarget] = useState<BackupRecord | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<BackupRecord | null>(null);
  const [restorePassword, setRestorePassword] = useState('');
  const [restorePasswordError, setRestorePasswordError] = useState('');

  const { data: backups = [], isLoading } = useBackupList();
  const createBackup = useCreateBackup();
  const deleteBackup = useDeleteBackup();
  const downloadBackup = useDownloadBackup();
  const restoreBackup = useRestoreBackup();
  const uploadBackup = useUploadBackup();
  const { data: scheduleSettings } = useBackupScheduleSettings();
  const updateSchedule = useUpdateBackupSchedule();

  // Calculate summary statistics
  const lastBackup = backups[0];
  const totalBackups = backups.length;
  const totalSize = backups.reduce((sum, b) => sum + b.size, 0);
  const totalSizeMB = totalSize / 1024 / 1024;
  const totalSizeGB = totalSizeMB / 1024;
  const storageWarning = totalSizeGB > 1; // Warn if over 1GB

  const handleStartBackup = async () => {
    if (!user) {
      toast({
        title: 'خطأ',
        description: 'يجب تسجيل الدخول أولاً',
        variant: 'destructive',
      });
      return;
    }

    try {
      await createBackup.mutateAsync({
        actorId: user.id,
        type: 'Manual',
      });
      toast({
        title: 'نجح',
        description: 'تم إنشاء النسخة الاحتياطية بنجاح',
      });
    } catch (error) {
      toast({
        title: 'فشل',
        description: error instanceof Error ? error.message : 'فشل إنشاء النسخة الاحتياطية',
        variant: 'destructive',
      });
    }
  };

  const handleUploadBackup = async () => {
    if (!user) {
      toast({
        title: 'خطأ',
        description: 'يجب تسجيل الدخول أولاً',
        variant: 'destructive',
      });
      return;
    }

    try {
      await uploadBackup.mutateAsync({
        actorId: user.id,
        // filePath will be selected via Electron dialog in the backend
      });
      toast({
        title: 'نجح',
        description: 'تم رفع النسخة الاحتياطية بنجاح',
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'فشل رفع النسخة الاحتياطية';
      if (errorMessage.includes('cancelled') || errorMessage.includes('إلغاء')) {
        // Don't show error for cancellation
        return;
      }
      toast({
        title: 'فشل',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  const handleDownload = async (backup: BackupRecord) => {
    try {
      await downloadBackup.mutateAsync(backup.id);
      toast({
        title: 'نجح',
        description: 'تم تحميل النسخة الاحتياطية بنجاح',
      });
    } catch (error) {
      toast({
        title: 'فشل',
        description: error instanceof Error ? error.message : 'فشل تحميل النسخة الاحتياطية',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !user) return;

    try {
      await deleteBackup.mutateAsync({
        backupId: deleteTarget.id,
        actorId: user.id,
      });
      toast({
        title: 'نجح',
        description: 'تم حذف النسخة الاحتياطية بنجاح',
      });
      setDeleteTarget(null);
    } catch (error) {
      toast({
        title: 'فشل',
        description: error instanceof Error ? error.message : 'فشل حذف النسخة الاحتياطية',
        variant: 'destructive',
      });
    }
  };

  const handleRestore = async () => {
    if (!restoreTarget || !user) return;

    if (!restorePassword.trim()) {
      setRestorePasswordError('يجب إدخال كلمة مرور المدير');
      return;
    }

    try {
      await restoreBackup.mutateAsync({
        backupId: restoreTarget.id,
        actorId: user.id,
        password: restorePassword,
      });
      toast({
        title: 'نجح',
        description: 'تم استعادة النسخة الاحتياطية بنجاح. سيتم إعادة تحميل الصفحة.',
      });
      setRestoreTarget(null);
      setRestorePassword('');
      setRestorePasswordError('');
      // Reload page after 2 seconds
      setTimeout(() => {
        window.location.reload();
      }, 2000);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'فشل استعادة النسخة الاحتياطية';
      toast({
        title: 'فشل',
        description: errorMessage,
        variant: 'destructive',
      });
      if (errorMessage.includes('password') || errorMessage.includes('كلمة')) {
        setRestorePasswordError('كلمة المرور غير صحيحة');
      }
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
    return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
  };

  const getStatusBadge = (status: string) => {
    if (status === 'Successful') {
      return <Badge className="bg-green-500">ناجح</Badge>;
    }
    return <Badge variant="destructive">تالف</Badge>;
  };

  const getTypeBadge = (type: string) => {
    if (type === 'Manual') {
      return <Badge variant="outline">يدوي</Badge>;
    }
    return <Badge variant="outline">تلقائي</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">النسخ الاحتياطي واستعادة النظام</h2>
          <p className="text-muted-foreground mt-1">إدارة النسخ الاحتياطية واستعادة البيانات</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={handleStartBackup} disabled={createBackup.isPending}>
            {createBackup.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                جاري النسخ...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                إنشاء نسخة احتياطية الآن
              </>
            )}
          </Button>
          <Button onClick={handleUploadBackup} disabled={uploadBackup.isPending} variant="outline">
            {uploadBackup.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                جاري الرفع...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                رفع نسخة احتياطية
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">آخر نسخة احتياطية</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {lastBackup ? (
              <>
                <div className="text-2xl font-bold">
                  {new Date(lastBackup.createdAt).toLocaleDateString('ar-EG')}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatFileSize(lastBackup.size)} • {lastBackup.createdByName || 'غير معروف'}
                </p>
              </>
            ) : (
              <div className="text-2xl font-bold text-muted-foreground">لا توجد نسخ</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">عدد النسخ</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalBackups}</div>
            <p className="text-xs text-muted-foreground mt-1">نسخة احتياطية محفوظة</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">مساحة التخزين</CardTitle>
            <HardDrive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatFileSize(totalSize)}</div>
            {storageWarning && (
              <p className="text-xs text-destructive mt-1 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                المساحة قاربت على النفاد
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="backups">النسخ الاحتياطية</TabsTrigger>
          <TabsTrigger value="schedule">النسخ التلقائي</TabsTrigger>
          <TabsTrigger value="restore">استعادة البيانات</TabsTrigger>
        </TabsList>

        {/* Backups Tab */}
        <TabsContent value="backups" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>النسخ الاحتياطية</CardTitle>
              <CardDescription>قائمة بجميع النسخ الاحتياطية المحفوظة</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                  <p className="text-muted-foreground">جاري التحميل...</p>
                </div>
              ) : backups.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">لا توجد نسخ احتياطية</div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>رقم النسخة</TableHead>
                        <TableHead>التاريخ</TableHead>
                        <TableHead>الحجم</TableHead>
                        <TableHead>النوع</TableHead>
                        <TableHead>منشئ النسخة</TableHead>
                        <TableHead>الحالة</TableHead>
                        <TableHead>الإجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {backups.map((backup) => (
                        <TableRow key={backup.id}>
                          <TableCell className="font-medium">{backup.filename}</TableCell>
                          <TableCell>{new Date(backup.createdAt).toLocaleString('ar-EG')}</TableCell>
                          <TableCell>{formatFileSize(backup.size)}</TableCell>
                          <TableCell>{getTypeBadge(backup.type)}</TableCell>
                          <TableCell>{backup.createdByName || 'غير معروف'}</TableCell>
                          <TableCell>{getStatusBadge(backup.status)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDownload(backup)}
                                disabled={downloadBackup.isPending}
                              >
                                <Download className="h-4 w-4 mr-1" />
                                تحميل
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setRestoreTarget(backup)}
                              >
                                <Upload className="h-4 w-4 mr-1" />
                                استرجاع
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => setDeleteTarget(backup)}
                              >
                                <Trash2 className="h-4 w-4 mr-1" />
                                حذف
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Schedule Tab */}
        <TabsContent value="schedule" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>النسخ التلقائي</CardTitle>
              <CardDescription>إعدادات النسخ الاحتياطي التلقائي</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {scheduleSettings && (
                <>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label htmlFor="enable-schedule">تفعيل النسخ التلقائي</Label>
                      <p className="text-sm text-muted-foreground">
                        إنشاء نسخ احتياطية تلقائياً حسب الجدولة المحددة
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      id="enable-schedule"
                      checked={scheduleSettings.enabled}
                      onChange={async (e) => {
                        if (!user) return;
                        try {
                          await updateSchedule.mutateAsync({
                            settings: { ...scheduleSettings, enabled: e.target.checked },
                            actorId: user.id,
                          });
                          toast({
                            title: 'نجح',
                            description: 'تم تحديث الإعدادات بنجاح',
                          });
                        } catch (error) {
                          toast({
                            title: 'فشل',
                            description: 'فشل تحديث الإعدادات',
                            variant: 'destructive',
                          });
                        }
                      }}
                      className="h-4 w-4 rounded border-gray-300"
                    />
                  </div>

                  {scheduleSettings.enabled && (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="frequency">تكرار النسخ</Label>
                        <Select
                          value={scheduleSettings.frequency}
                          onValueChange={async (value) => {
                            if (!user) return;
                            try {
                              await updateSchedule.mutateAsync({
                                settings: { ...scheduleSettings, frequency: value as any },
                                actorId: user.id,
                              });
                              toast({
                                title: 'نجح',
                                description: 'تم تحديث الإعدادات بنجاح',
                              });
                            } catch (error) {
                              toast({
                                title: 'فشل',
                                description: 'فشل تحديث الإعدادات',
                                variant: 'destructive',
                              });
                            }
                          }}
                        >
                          <SelectTrigger id="frequency">
                            <SelectValue placeholder="اختر التكرار" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="daily">يومي</SelectItem>
                            <SelectItem value="weekly">أسبوعي</SelectItem>
                            <SelectItem value="monthly">شهري</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="time">وقت النسخ</Label>
                        <Input
                          id="time"
                          type="time"
                          value={scheduleSettings.time}
                          onChange={async (e) => {
                            if (!user) return;
                            try {
                              await updateSchedule.mutateAsync({
                                settings: { ...scheduleSettings, time: e.target.value },
                                actorId: user.id,
                              });
                              toast({
                                title: 'نجح',
                                description: 'تم تحديث الإعدادات بنجاح',
                              });
                            } catch (error) {
                              toast({
                                title: 'فشل',
                                description: 'فشل تحديث الإعدادات',
                                variant: 'destructive',
                              });
                            }
                          }}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="retention">عدد النسخ المسموح تخزينها</Label>
                        <Input
                          id="retention"
                          type="number"
                          min="1"
                          max="100"
                          value={scheduleSettings.retentionCount}
                          onChange={async (e) => {
                            if (!user) return;
                            const count = parseInt(e.target.value, 10);
                            if (!isNaN(count) && count >= 1 && count <= 100) {
                              try {
                                await updateSchedule.mutateAsync({
                                  settings: { ...scheduleSettings, retentionCount: count },
                                  actorId: user.id,
                                });
                                toast({
                                  title: 'نجح',
                                  description: 'تم تحديث الإعدادات بنجاح',
                                });
                              } catch (error) {
                                toast({
                                  title: 'فشل',
                                  description: 'فشل تحديث الإعدادات',
                                  variant: 'destructive',
                                });
                              }
                            }
                          }}
                        />
                        <p className="text-sm text-muted-foreground">
                          سيتم حذف النسخ القديمة تلقائياً عند تجاوز هذا العدد
                        </p>
                      </div>
                    </>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Restore Tab */}
        <TabsContent value="restore" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>استعادة البيانات</CardTitle>
              <CardDescription>استعادة النظام من نسخة احتياطية سابقة</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="restore-backup">اختر النسخة للاستعادة</Label>
                <Select
                  value={restoreTarget?.id || ''}
                  onValueChange={(value) => {
                    const backup = backups.find((b) => b.id === value);
                    setRestoreTarget(backup || null);
                    setRestorePassword('');
                    setRestorePasswordError('');
                  }}
                >
                  <SelectTrigger id="restore-backup">
                    <SelectValue placeholder="-- اختر نسخة احتياطية --" />
                  </SelectTrigger>
                  <SelectContent>
                    {backups.map((backup) => (
                      <SelectItem key={backup.id} value={backup.id}>
                        {backup.filename} - {new Date(backup.createdAt).toLocaleString('ar-EG')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {restoreTarget && (
                <>
                  <div className="rounded-lg border p-4 space-y-2">
                    <h4 className="font-semibold">معلومات النسخة المختارة:</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">الاسم:</span>{' '}
                        <span className="font-medium">{restoreTarget.filename}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">الحجم:</span>{' '}
                        <span className="font-medium">{formatFileSize(restoreTarget.size)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">تاريخ الإنشاء:</span>{' '}
                        <span className="font-medium">
                          {new Date(restoreTarget.createdAt).toLocaleString('ar-EG')}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">النوع:</span>{' '}
                        <span className="font-medium">{getTypeBadge(restoreTarget.type)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="restore-password">كلمة مرور المدير *</Label>
                    <Input
                      id="restore-password"
                      type="password"
                      value={restorePassword}
                      onChange={(e) => {
                        setRestorePassword(e.target.value);
                        setRestorePasswordError('');
                      }}
                      placeholder="أدخل كلمة مرور المدير للتأكيد"
                    />
                    {restorePasswordError && (
                      <p className="text-sm text-destructive">{restorePasswordError}</p>
                    )}
                  </div>

                  <div className="rounded-lg border border-destructive bg-destructive/10 p-4">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-5 w-5 text-destructive mt-0.5" />
                      <div className="space-y-1">
                        <p className="font-semibold text-destructive">تحذير مهم</p>
                        <p className="text-sm text-destructive/90">
                          سيتم فقدان جميع التغييرات التي تمت بعد تاريخ هذه النسخة. هذه العملية لا يمكن
                          التراجع عنها. تأكد من أنك تريد المتابعة.
                        </p>
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="destructive"
                    onClick={handleRestore}
                    disabled={restoreBackup.isPending || !restorePassword.trim()}
                    className="w-full"
                  >
                    {restoreBackup.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        جاري الاستعادة...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 mr-2" />
                        استعادة النظام الآن
                      </>
                    )}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Delete Confirmation Modal */}
      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>حذف النسخة الاحتياطية</DialogTitle>
            <DialogDescription>
              هل أنت متأكد من حذف النسخة الاحتياطية {deleteTarget?.filename}؟ لا يمكن التراجع عن
              هذه العملية.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              إلغاء
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteBackup.isPending}>
              {deleteBackup.isPending ? 'جاري الحذف...' : 'تأكيد الحذف'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Restore Confirmation Modal */}
      <Dialog open={!!restoreTarget && activeTab !== 'restore'} onOpenChange={() => setRestoreTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>استعادة النسخة الاحتياطية</DialogTitle>
            <DialogDescription>
              سيتم استعادة النسخة {restoreTarget?.filename}. يرجى الانتقال إلى تبويب "استعادة البيانات"
              لإكمال العملية.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRestoreTarget(null)}>
              إلغاء
            </Button>
            <Button
              onClick={() => {
                setActiveTab('restore');
                setRestoreTarget(restoreTarget);
              }}
            >
              الانتقال للتبويب
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

