import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useShiftsList } from '@/hooks/queries/useShifts';

export const ShiftsListPage = () => {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const limit = 20;

  const { data, isLoading, error, isError } = useShiftsList({
    page,
    limit,
    status: statusFilter !== 'all' ? statusFilter : undefined,
  });

  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">جاري التحميل...</div>
      </div>
    );
  }

  if (isError || error) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center text-destructive space-y-2">
          <p>حدث خطأ في تحميل البيانات</p>
          <p className="text-sm">{error instanceof Error ? error.message : 'خطأ غير معروف'}</p>
        </div>
      </div>
    );
  }

  // Ensure data has the correct structure
  const shiftsData = data || {
    shifts: [],
    pagination: {
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
    },
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">قائمة الورديات</h1>
          <p className="text-muted-foreground">مراجعة جميع الورديات السابقة والحالية</p>
        </div>
        <div className="flex gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="الحالة" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">الكل</SelectItem>
              <SelectItem value="OPEN">مفتوحة</SelectItem>
              <SelectItem value="CLOSED">مغلقة</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => navigate('/shifts/open')}>فتح وردية جديدة</Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>الورديات</CardTitle>
          <CardDescription>
            إجمالي {shiftsData.pagination.total} وردية - الصفحة {shiftsData.pagination.page} من {shiftsData.pagination.totalPages || 1}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!shiftsData.shifts || shiftsData.shifts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">لا توجد ورديات</div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>رقم الوردية</TableHead>
                    <TableHead>الحالة</TableHead>
                    <TableHead>الكاشير</TableHead>
                    <TableHead>وقت الفتح</TableHead>
                    <TableHead>وقت الإغلاق</TableHead>
                    <TableHead>العهدة الافتتاحية</TableHead>
                    <TableHead>إجمالي المبيعات</TableHead>
                    <TableHead>عدد الفواتير</TableHead>
                    <TableHead>النقد الفعلي</TableHead>
                    <TableHead>الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shiftsData.shifts.map((shift) => (
                    <TableRow key={shift.id}>
                      <TableCell className="font-medium">#{shift.shiftNumber}</TableCell>
                      <TableCell>
                        <Badge
                          variant={shift.status === 'OPEN' ? 'default' : 'secondary'}
                          className={
                            shift.status === 'OPEN'
                              ? 'bg-green-500 hover:bg-green-600'
                              : 'bg-gray-500 hover:bg-gray-600'
                          }
                        >
                          {shift.status === 'OPEN' ? 'مفتوحة' : 'مغلقة'}
                        </Badge>
                      </TableCell>
                      <TableCell>{shift.openedBy.username}</TableCell>
                      <TableCell>
                        {new Date(shift.openedAt).toLocaleString('ar-EG')}
                      </TableCell>
                      <TableCell>
                        {shift.closedAt ? new Date(shift.closedAt).toLocaleString('ar-EG') : '-'}
                      </TableCell>
                      <TableCell>{shift.openingBalance.toFixed(2)} EGP</TableCell>
                      <TableCell className="font-medium text-green-600">
                        {shift.totalSales.toFixed(2)} EGP
                      </TableCell>
                      <TableCell>{shift.invoiceCount}</TableCell>
                      <TableCell>
                        {shift.actualCash !== null ? (
                          <span className="font-medium">{shift.actualCash.toFixed(2)} EGP</span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (shift.status === 'OPEN') {
                              navigate('/shifts/current');
                            } else {
                              navigate(`/shifts/${shift.id}`);
                            }
                          }}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          عرض
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {shiftsData.pagination.totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    عرض {((page - 1) * limit) + 1} - {Math.min(page * limit, shiftsData.pagination.total)} من {shiftsData.pagination.total}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      <ChevronRight className="h-4 w-4" />
                      السابق
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(shiftsData.pagination.totalPages, p + 1))}
                      disabled={page === shiftsData.pagination.totalPages}
                    >
                      التالي
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

