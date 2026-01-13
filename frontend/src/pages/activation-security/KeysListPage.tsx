import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Copy, Check, Key, Calendar, User, FileText } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useActivationKeys, useSearchActivationKeys } from '@/hooks/queries/useLicense';
import { useToast } from '@/hooks/use-toast';
import type { LicensePlan } from '@/lib/ipcApi/licensing';

const planTypeLabels: Record<LicensePlan, string> = {
  TRIAL: 'تجريبي',
  DAILY: 'يومي',
  YEARLY: 'سنوي',
  THREE_YEARS: '3 سنوات',
  LIFETIME: 'مدى الحياة',
};

const planTypeColors: Record<LicensePlan, string> = {
  TRIAL: 'bg-blue-500',
  DAILY: 'bg-yellow-500',
  YEARLY: 'bg-green-500',
  THREE_YEARS: 'bg-purple-500',
  LIFETIME: 'bg-pink-500',
};

export const KeysListPage = () => {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { data: allKeys, isLoading: isLoadingAll } = useActivationKeys();
  const { data: searchResults, isLoading: isLoadingSearch } = useSearchActivationKeys(searchQuery);

  const keys = searchQuery.length > 0 ? searchResults || [] : allKeys || [];
  const isLoading = isLoadingAll || isLoadingSearch;

  const handleCopy = async (key: string, id: string) => {
    await navigator.clipboard.writeText(key);
    setCopiedId(id);
    toast({
      title: 'نجح',
      description: 'تم نسخ كود التفعيل',
    });
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatDate = (dateString: string) => {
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">قائمة أكواد التفعيل</h1>
          <p className="text-muted-foreground">عرض جميع أكواد التفعيل المُولدة</p>
          <p className="text-sm text-muted-foreground mt-1">
            ملاحظة: يتم إنشاء أكواد التفعيل من برنامج License Generator الخارجي
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            الأكواد المُولدة
          </CardTitle>
          <CardDescription>
            {keys.length} كود تفعيل {searchQuery && `(نتائج البحث: "${searchQuery}")`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="ابحث عن Machine ID أو نوع الخطة..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-9"
              />
            </div>
            {searchQuery && (
              <Button variant="outline" onClick={() => setSearchQuery('')}>
                إلغاء البحث
              </Button>
            )}
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <p className="text-muted-foreground">جاري التحميل...</p>
            </div>
          ) : keys.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Key className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                {searchQuery ? 'لا توجد نتائج للبحث' : 'لا توجد أكواد مُولدة بعد'}
              </p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Machine ID</TableHead>
                    <TableHead>نوع الخطة</TableHead>
                    <TableHead>تاريخ الانتهاء</TableHead>
                    <TableHead>تاريخ الإنشاء</TableHead>
                    <TableHead>الحالة</TableHead>
                    <TableHead>ملاحظات</TableHead>
                    <TableHead className="text-left">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {keys.map((key) => (
                    <TableRow key={key.id}>
                      <TableCell className="font-mono text-xs">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          {key.machineId.substring(0, 16)}...
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={`${planTypeColors[key.planType]} text-white border-0`}
                        >
                          {planTypeLabels[key.planType]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          {formatDate(key.expiryDate)}
                        </div>
                      </TableCell>
                      <TableCell>{formatDate(key.createdAt)}</TableCell>
                      <TableCell>
                        {key.isUsed ? (
                          <Badge variant="secondary">مستخدم</Badge>
                        ) : (
                          <Badge variant="outline">غير مستخدم</Badge>
                        )}
                      </TableCell>
                      <TableCell className="max-w-xs truncate">
                        {key.notes || '-'}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopy(key.activationKey, key.id)}
                          title="نسخ كود التفعيل"
                        >
                          {copiedId === key.id ? (
                            <Check className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

