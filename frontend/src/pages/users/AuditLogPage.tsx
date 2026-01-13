import { useState } from 'react';
import { Search, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuditLog, useUsers } from '@/hooks/queries/useUsers';
import { cn } from '@/lib/utils';

export const AuditLogPage = () => {
  const [filters, setFilters] = useState<{
    userId?: string | null;
    module?: string | null;
    action?: string | null;
    from?: string | null;
    to?: string | null;
  }>({});
  const [showFilters, setShowFilters] = useState(false);

  const { data: auditLogs, isLoading } = useAuditLog(filters);
  const { data: users } = useUsers();

  // Get unique modules and actions from logs
  const modules = Array.from(new Set(auditLogs?.map((log) => log.module) || [])).sort();
  const actions = Array.from(new Set(auditLogs?.map((log) => log.action) || [])).sort();

  const handleFilterChange = (key: string, value: string | null) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value || null,
    }));
  };

  const clearFilters = () => {
    setFilters({});
  };

  const hasActiveFilters = Object.values(filters).some((v) => v !== null && v !== undefined && v !== '');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">سجل العمليات</h1>
          <p className="text-muted-foreground">عرض سجل جميع العمليات والأنشطة في النظام</p>
        </div>
        <Button variant="outline" onClick={() => setShowFilters(!showFilters)}>
          <Filter className="h-4 w-4 mr-2" />
          {showFilters ? 'إخفاء الفلاتر' : 'عرض الفلاتر'}
        </Button>
      </div>

      {showFilters && (
        <Card>
          <CardHeader>
            <CardTitle>الفلاتر</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>المستخدم</Label>
                <Select
                  value={filters.userId || ''}
                  onValueChange={(value) => handleFilterChange('userId', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="جميع المستخدمين" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">جميع المستخدمين</SelectItem>
                    {users?.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.username}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>الوحدة</Label>
                <Select
                  value={filters.module || ''}
                  onValueChange={(value) => handleFilterChange('module', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="جميع الوحدات" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">جميع الوحدات</SelectItem>
                    {modules.map((module) => (
                      <SelectItem key={module} value={module}>
                        {module}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>الإجراء</Label>
                <Select
                  value={filters.action || ''}
                  onValueChange={(value) => handleFilterChange('action', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="جميع الإجراءات" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">جميع الإجراءات</SelectItem>
                    {actions.map((action) => (
                      <SelectItem key={action} value={action}>
                        {action}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>من تاريخ</Label>
                <Input
                  type="datetime-local"
                  value={filters.from || ''}
                  onChange={(e) => handleFilterChange('from', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>إلى تاريخ</Label>
                <Input
                  type="datetime-local"
                  value={filters.to || ''}
                  onChange={(e) => handleFilterChange('to', e.target.value)}
                />
              </div>

              <div className="space-y-2 flex items-end">
                {hasActiveFilters && (
                  <Button variant="outline" onClick={clearFilters} className="w-full">
                    مسح الفلاتر
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>السجل</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">جاري التحميل...</div>
          ) : auditLogs && auditLogs.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>التاريخ والوقت</TableHead>
                  <TableHead>المستخدم</TableHead>
                  <TableHead>الوحدة</TableHead>
                  <TableHead>الإجراء</TableHead>
                  <TableHead>المعرف</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      {new Date(log.createdAt).toLocaleString('ar-EG', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </TableCell>
                    <TableCell>{log.user?.username || '-'}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-800">
                        {log.module}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                          log.action === 'create'
                            ? 'bg-green-100 text-green-800'
                            : log.action === 'update'
                              ? 'bg-blue-100 text-blue-800'
                              : log.action === 'delete'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-gray-100 text-gray-800',
                        )}
                      >
                        {log.action}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{log.entityId || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">لا توجد سجلات</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

