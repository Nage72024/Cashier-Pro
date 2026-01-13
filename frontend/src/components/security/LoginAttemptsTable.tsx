import { Shield, CheckCircle2, XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useLoginAttempts } from '@/hooks/queries/useSecurity';

const formatDate = (dateString: string) => {
  try {
    return new Date(dateString).toLocaleString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateString;
  }
};

export const LoginAttemptsTable = () => {
  const { data: attempts, isLoading } = useLoginAttempts(50);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">جاري التحميل...</div>
        </CardContent>
      </Card>
    );
  }

  if (!attempts || attempts.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            سجل محاولات الدخول
          </CardTitle>
          <CardDescription>سجل محاولات تسجيل الدخول الناجحة والفاشلة</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            لا توجد محاولات دخول مسجلة
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          سجل محاولات الدخول
        </CardTitle>
        <CardDescription>سجل محاولات تسجيل الدخول الناجحة والفاشلة</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>المستخدم</TableHead>
              <TableHead>الوقت</TableHead>
              <TableHead>الجهاز</TableHead>
              <TableHead>الحالة</TableHead>
              <TableHead>السبب</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {attempts.map((attempt) => (
              <TableRow key={attempt.id}>
                <TableCell className="font-medium">
                  {attempt.username || attempt.userId || 'غير معروف'}
                </TableCell>
                <TableCell>{formatDate(attempt.createdAt)}</TableCell>
                <TableCell className="text-muted-foreground">
                  {attempt.device || 'غير معروف'}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={attempt.status === 'SUCCESS' ? 'default' : 'destructive'}
                    className="flex items-center gap-1 w-fit"
                  >
                    {attempt.status === 'SUCCESS' ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <XCircle className="h-3 w-3" />
                    )}
                    {attempt.status === 'SUCCESS' ? 'نجحت' : 'فشلت'}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {attempt.reason || '-'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

