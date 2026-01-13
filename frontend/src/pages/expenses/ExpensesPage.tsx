import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useExpenses, useExpenseCategories, useCreateExpense, useUpdateExpense, useDeleteExpense } from '@/hooks/queries/useExpenses';
import { useAuthStore } from '@/store/authStore';
import { useShiftStore } from '@/store/shiftStore';
import type { ExpenseEntry } from '@/lib/ipcApi/expenses';

type ExpenseFormValues = {
  categoryId: string;
  amount: number;
  description?: string | null;
  paidAt: string;
  linkToShift: boolean;
  cashMovement: boolean;
};

export const ExpensesPage = () => {
  const { user } = useAuthStore();
  const { currentShift } = useShiftStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create');
  const [activeExpense, setActiveExpense] = useState<ExpenseEntry | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<ExpenseEntry | null>(null);

  const { data: expenses, isLoading } = useExpenses();
  const { data: categories = [] } = useExpenseCategories();
  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense();
  const deleteExpense = useDeleteExpense();

  const form = useForm<ExpenseFormValues>({
    defaultValues: {
      categoryId: '',
      amount: 0,
      description: '',
      paidAt: new Date().toISOString().split('T')[0],
      linkToShift: true,
      cashMovement: false,
    },
    mode: 'onChange',
  });

  const filteredExpenses = expenses?.filter((exp) =>
    exp.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    exp.category?.name.toLowerCase().includes(searchTerm.toLowerCase()),
  ) ?? [];

  useEffect(() => {
    if (dialogOpen && dialogMode === 'edit' && activeExpense) {
      form.reset({
        categoryId: activeExpense.category?.id ?? '',
        amount: activeExpense.amount,
        description: activeExpense.description ?? '',
        paidAt: new Date(activeExpense.paidAt).toISOString().split('T')[0],
        linkToShift: !!activeExpense.shift,
        cashMovement: false,
      });
    } else if (dialogOpen && dialogMode === 'create') {
      form.reset({
        categoryId: '',
        amount: 0,
        description: '',
        paidAt: new Date().toISOString().split('T')[0],
        linkToShift: !!currentShift,
        cashMovement: false,
      });
    }
  }, [dialogOpen, dialogMode, activeExpense, currentShift, form]);

  const handleOpenCreateDialog = () => {
    setDialogMode('create');
    setActiveExpense(null);
    setDialogOpen(true);
  };

  const handleOpenEditDialog = (expense: ExpenseEntry) => {
    setDialogMode('edit');
    setActiveExpense(expense);
    setDialogOpen(true);
  };

  const handleOpenDeleteDialog = (expense: ExpenseEntry) => {
    setExpenseToDelete(expense);
    setDeleteDialogOpen(true);
  };

  const handleSubmit = async (values: ExpenseFormValues) => {
    if (!user) return;

    if (!values.categoryId) {
      form.setError('categoryId', { message: 'الفئة مطلوبة' });
      return;
    }

    try {
      const shiftId = values.linkToShift && currentShift ? currentShift.id : null;
      const paidAt = values.paidAt ? new Date(values.paidAt).toISOString() : new Date().toISOString();

      if (dialogMode === 'create') {
        await createExpense.mutateAsync({
          categoryId: values.categoryId,
          amount: values.amount,
          description: values.description || null,
          paidAt,
          shiftId,
          recordedBy: user.id,
          cashMovement: values.cashMovement && shiftId
            ? {
                operatorId: user.id,
                reason: values.description || 'مصروف',
              }
            : undefined,
        });
      } else if (activeExpense) {
        await updateExpense.mutateAsync({
          id: activeExpense.id,
          categoryId: values.categoryId,
          amount: values.amount,
          description: values.description || null,
          paidAt,
          shiftId,
          updatedBy: user.id,
        });
      }
      setDialogOpen(false);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'حدث خطأ أثناء حفظ المصروف');
    }
  };

  const handleDelete = async () => {
    if (!expenseToDelete) return;

    try {
      await deleteExpense.mutateAsync({
        id: expenseToDelete.id,
        deletedBy: user?.id ?? '',
      });
      setDeleteDialogOpen(false);
      setExpenseToDelete(null);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'حدث خطأ أثناء حذف المصروف');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">المصاريف</h1>
          <p className="text-muted-foreground">إدارة المصاريف والفئات</p>
        </div>
        <Button onClick={handleOpenCreateDialog}>
          <Plus className="h-4 w-4 mr-2" />
          إضافة مصروف
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="ابحث عن مصروف..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pr-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">جاري التحميل...</div>
          ) : filteredExpenses.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">لا توجد مصروفات</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>الوصف</TableHead>
                  <TableHead>الفئة</TableHead>
                  <TableHead>المبلغ</TableHead>
                  <TableHead>التاريخ</TableHead>
                  <TableHead>الوردية</TableHead>
                  <TableHead>الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredExpenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell>{expense.description ?? '-'}</TableCell>
                    <TableCell>{expense.category?.name ?? '-'}</TableCell>
                    <TableCell>{expense.amount.toFixed(2)} EGP</TableCell>
                    <TableCell>{new Date(expense.paidAt).toLocaleDateString('ar-EG')}</TableCell>
                    <TableCell>
                      {expense.shift ? `#${expense.shift.number}` : '-'}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenEditDialog(expense)}
                        >
                          <Pencil className="h-3 w-3 mr-1" />
                          تعديل
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenDeleteDialog(expense)}
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          حذف
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{dialogMode === 'create' ? 'إضافة مصروف جديد' : 'تعديل المصروف'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="categoryId">الفئة *</Label>
                <Select
                  value={form.watch('categoryId') || ''}
                  onValueChange={(value) => {
                    form.setValue('categoryId', value, { shouldValidate: true });
                  }}
                >
                  <SelectTrigger id="categoryId">
                    <SelectValue placeholder="اختر الفئة" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.categoryId && (
                  <p className="text-xs text-destructive">{form.formState.errors.categoryId.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">المبلغ *</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0"
                  {...form.register('amount', {
                    required: 'المبلغ مطلوب',
                    min: { value: 0.01, message: 'المبلغ يجب أن يكون أكبر من صفر' },
                    valueAsNumber: true,
                  })}
                  placeholder="0.00"
                />
                {form.formState.errors.amount && (
                  <p className="text-xs text-destructive">{form.formState.errors.amount.message}</p>
                )}
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="description">الوصف</Label>
                <Textarea
                  id="description"
                  {...form.register('description')}
                  placeholder="وصف المصروف (اختياري)"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="paidAt">التاريخ *</Label>
                <Input
                  id="paidAt"
                  type="date"
                  {...form.register('paidAt', { required: 'التاريخ مطلوب' })}
                />
                {form.formState.errors.paidAt && (
                  <p className="text-xs text-destructive">{form.formState.errors.paidAt.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>الوردية الحالية</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    {...form.register('linkToShift')}
                    className="h-4 w-4"
                    disabled={!currentShift}
                  />
                  <span className="text-sm text-muted-foreground">
                    {currentShift
                      ? `ربط بالوردية #${currentShift.shiftNumber}`
                      : 'لا توجد وردية مفتوحة'}
                  </span>
                </div>
              </div>

              {form.watch('linkToShift') && currentShift && dialogMode === 'create' && (
                <div className="space-y-2 md:col-span-2">
                  <Label>حركة نقدية</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      {...form.register('cashMovement')}
                      className="h-4 w-4"
                    />
                    <span className="text-sm text-muted-foreground">
                      خصم المبلغ من النقدية في الوردية
                    </span>
                  </div>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                إلغاء
              </Button>
              <Button
                type="submit"
                disabled={createExpense.isPending || updateExpense.isPending}
              >
                {createExpense.isPending || updateExpense.isPending
                  ? 'جاري الحفظ...'
                  : dialogMode === 'create'
                    ? 'إضافة'
                    : 'حفظ التغييرات'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تأكيد الحذف</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              هل أنت متأكد من حذف هذا المصروف؟ لا يمكن التراجع عن هذه العملية.
            </p>
            {expenseToDelete && (
              <div className="rounded-lg border p-4 space-y-2">
                <p className="font-medium">{expenseToDelete.description || 'بدون وصف'}</p>
                <p className="text-sm text-muted-foreground">
                  الفئة: {expenseToDelete.category?.name ?? '-'}
                </p>
                <p className="text-sm text-muted-foreground">
                  المبلغ: {expenseToDelete.amount.toFixed(2)} EGP
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              إلغاء
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteExpense.isPending}
            >
              {deleteExpense.isPending ? 'جاري الحذف...' : 'حذف'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

