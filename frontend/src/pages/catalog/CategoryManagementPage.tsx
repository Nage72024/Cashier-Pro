import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Pencil, Plus, Search, Trash2, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuthStore } from '@/store/authStore';
import {
  useCatalogCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from '@/hooks/queries/useCatalog';
import type { Category } from '@/lib/ipcApi/catalog';

type CategoryFormValues = {
  name: string;
  description?: string | null;
};

export const CategoryManagementPage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const actorId = user?.id ?? '';
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create');
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const form = useForm<CategoryFormValues>({
    defaultValues: {
      name: '',
      description: '',
    },
  });

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(searchTerm), 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  useEffect(() => {
    if (dialogOpen) {
      form.reset({
        name: activeCategory?.name ?? '',
        description: activeCategory?.description ?? '',
      });
    } else {
      form.reset({
        name: '',
        description: '',
      });
    }
  }, [dialogOpen, activeCategory, form]);

  const listParams = useMemo(() => {
    if (!actorId) return undefined;
    return {
      actorId,
      search: debouncedSearch || undefined,
    };
  }, [actorId, debouncedSearch]);

  const {
    data: categories = [],
    isLoading,
    isFetching,
    error,
  } = useCatalogCategories(listParams);
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const handleOpenCreate = () => {
    setDialogMode('create');
    setActiveCategory(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (category: Category) => {
    setDialogMode('edit');
    setActiveCategory(category);
    setDialogOpen(true);
  };

  const onSubmit = async (values: CategoryFormValues) => {
    try {
      if (!actorId) {
        window.alert('لا يوجد مستخدم نشط لإجراء العملية.');
        return;
      }
      if (dialogMode === 'create') {
        await createCategory.mutateAsync({
          name: values.name.trim(),
          description: values.description?.trim() || null,
          actorId,
        });
      } else if (activeCategory) {
        await updateCategory.mutateAsync({
          categoryId: activeCategory.id,
          name: values.name.trim(),
          description: values.description?.trim() || null,
          actorId,
        });
      }
      setDialogOpen(false);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'تعذر حفظ الفئة');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteCategory.mutateAsync({ categoryId: deleteTarget.id, actorId });
      setDeleteTarget(null);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'تعذر حذف الفئة');
    }
  };

  const formatDate = (value?: Date | string) => {
    if (!value) return '-';
    return new Date(value).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/products')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold">إدارة الفئات</h1>
          <p className="text-muted-foreground">تنظيم فئات المنتجات وربطها بالمنتجات.</p>
        </div>
        <Button onClick={handleOpenCreate} disabled={!actorId}>
          <Plus className="mr-2 h-4 w-4" />
          فئة جديدة
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>الفئات</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="ابحث باسم الفئة..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pr-9"
            />
          </div>
          {error && <p className="text-sm text-destructive">فشل في تحميل الفئات: {String(error)}</p>}
          {isLoading ? (
            <div className="py-10 text-center text-muted-foreground">جاري تحميل الفئات...</div>
          ) : categories.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground">لا توجد فئات مطابقة.</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>الاسم</TableHead>
                    <TableHead>الوصف</TableHead>
                    <TableHead>عدد المنتجات</TableHead>
                    <TableHead>تاريخ الإنشاء</TableHead>
                    <TableHead className="text-left">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.map((category: any) => (
                    <TableRow key={category.id}>
                      <TableCell className="font-medium">{category.name}</TableCell>
                      <TableCell className="max-w-sm text-sm text-muted-foreground">
                        {category.description?.length ? category.description : '-'}
                      </TableCell>
                      <TableCell>{category.productCount}</TableCell>
                      <TableCell>{formatDate(category.createdAt)}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-2">
                          <Button variant="outline" size="sm" onClick={() => handleOpenEdit(category)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            تعديل
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => setDeleteTarget(category)}
                            disabled={(category.productCount ?? 0) > 0}
                            title={
                              (category.productCount ?? 0) > 0
                                ? 'لا يمكن حذف فئة مرتبطة بمنتجات نشطة'
                                : undefined
                            }
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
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
          {isFetching && !isLoading && (
            <p className="text-xs text-muted-foreground">يتم تحديث البيانات...</p>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialogMode === 'create' ? 'إضافة فئة' : 'تعديل فئة'}</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit(onSubmit)}
          >
            <div className="space-y-2">
              <label className="text-sm font-medium">اسم الفئة</label>
              <Input
                placeholder="مثال: مشروبات"
                {...form.register('name', { required: true })}
                disabled={createCategory.isPending || updateCategory.isPending}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">الوصف</label>
              <Textarea
                rows={3}
                placeholder="وصف اختياري يساعد الفريق على التمييز بين الفئات."
                {...form.register('description')}
                disabled={createCategory.isPending || updateCategory.isPending}
              />
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" disabled={createCategory.isPending || updateCategory.isPending}>
                {dialogMode === 'create' ? 'حفظ الفئة' : 'تحديث الفئة'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent className="space-y-4">
          <DialogHeader>
            <DialogTitle>حذف الفئة</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            سيتم حذف الفئة <span className="font-semibold">{deleteTarget?.name}</span>. تأكد من أنها لا تحتوي على
            منتجات نشطة.
          </p>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              إلغاء
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteCategory.isPending}
            >
              حذف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

