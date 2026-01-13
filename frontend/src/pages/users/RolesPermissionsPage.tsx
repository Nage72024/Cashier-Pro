import { useState, useMemo } from 'react';
import { Plus, Trash2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useRoles, usePermissions, useUpsertRole, useDeleteRole, useUsers } from '@/hooks/queries/useUsers';
import { useAuthStore } from '@/store/authStore';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Checkbox } from '@/components/ui/checkbox';

const roleSchema = z.object({
  name: z.string().min(1, 'اسم الدور مطلوب'),
  description: z.string().optional(),
  permissionKeys: z.array(z.string()),
});

type RoleFormData = z.infer<typeof roleSchema>;

export const RolesPermissionsPage = () => {
  const { user } = useAuthStore();
  const { data: roles } = useRoles();
  const { data: permissions } = usePermissions();
  const { data: users } = useUsers();
  const upsertRoleMutation = useUpsertRole();
  const deleteRoleMutation = useDeleteRole();
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState<string | null>(null);
  const [permissionSearch, setPermissionSearch] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
  } = useForm<RoleFormData>({
    resolver: zodResolver(roleSchema),
  });

  const selectedPermissions = watch('permissionKeys') || [];

  // Group permissions by module
  const groupedPermissions = useMemo(() => {
    if (!permissions) return {};
    const groups: Record<string, typeof permissions> = {};
    permissions.forEach((permission) => {
      const module = permission.key.split('.')[0] || 'other';
      if (!groups[module]) {
        groups[module] = [];
      }
      groups[module].push(permission);
    });
    return groups;
  }, [permissions]);

  // Filter permissions by search term
  const filteredPermissions = useMemo(() => {
    if (!permissions) return [];
    if (!permissionSearch) return permissions;
    const searchLower = permissionSearch.toLowerCase();
    return permissions.filter(
      (p) =>
        p.key.toLowerCase().includes(searchLower) ||
        p.description?.toLowerCase().includes(searchLower),
    );
  }, [permissions, permissionSearch]);

  // Get user count for each role
  const getUserCountForRole = (roleId: string) => {
    if (!users) return 0;
    return users.filter(
      (u) => u.role?.id === roleId || u.extraRoles?.some((r) => r.id === roleId),
    ).length;
  };

  const handleOpenModal = (roleId?: string) => {
    if (roleId) {
      const role = roles?.find((r) => r.id === roleId);
      if (role) {
        setEditingRole(roleId);
        reset({
          name: role.name,
          description: role.description || '',
          permissionKeys: role.rolePermissions?.map((rp) => rp.permission.key) || [],
        });
      }
    } else {
      setEditingRole(null);
      reset({
        name: '',
        description: '',
        permissionKeys: [],
      });
    }
    setShowRoleModal(true);
  };

  const onSubmit = async (data: RoleFormData) => {
    if (!user) return;

    try {
      await upsertRoleMutation.mutateAsync({
        id: editingRole || undefined,
        name: data.name,
        description: data.description || null,
        permissionKeys: data.permissionKeys,
        updatedBy: user.id,
      });
      setShowRoleModal(false);
      reset();
    } catch (error) {
      console.error('Save role error:', error);
    }
  };

  const handleDelete = async (roleId: string) => {
    if (!user || !confirm('هل أنت متأكد من حذف هذا الدور؟')) return;

    try {
      await deleteRoleMutation.mutateAsync({
        id: roleId,
        deletedBy: user.id,
      });
    } catch (error) {
      console.error('Delete role error:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">الأدوار والصلاحيات</h1>
          <p className="text-muted-foreground">إدارة الأدوار وصلاحيات الوصول</p>
        </div>
        <Button onClick={() => handleOpenModal()}>
          <Plus className="h-4 w-4 mr-2" />
          إضافة دور
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>الأدوار</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>الاسم</TableHead>
                <TableHead>الوصف</TableHead>
                <TableHead>عدد الصلاحيات</TableHead>
                <TableHead>عدد المستخدمين</TableHead>
                <TableHead>الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roles?.map((role) => (
                <TableRow key={role.id}>
                  <TableCell className="font-medium">{role.name}</TableCell>
                  <TableCell>{role.description ?? '-'}</TableCell>
                  <TableCell>{role.rolePermissions?.length ?? 0}</TableCell>
                  <TableCell>{getUserCountForRole(role.id)}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenModal(role.id)}
                      >
                        تعديل
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(role.id)}
                        disabled={getUserCountForRole(role.id) > 0}
                        title={
                          getUserCountForRole(role.id) > 0
                            ? 'لا يمكن حذف دور مستخدم من قبل مستخدمين'
                            : ''
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={showRoleModal} onOpenChange={setShowRoleModal}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingRole ? 'تعديل دور' : 'إضافة دور'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="roleName">اسم الدور</Label>
              <Input id="roleName" {...register('name')} />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="roleDescription">الوصف</Label>
              <Input id="roleDescription" {...register('description')} />
            </div>
            <div className="space-y-2">
              <Label>الصلاحيات</Label>
              <div className="relative mb-2">
                <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="ابحث عن صلاحية..."
                  value={permissionSearch}
                  onChange={(e) => setPermissionSearch(e.target.value)}
                  className="pr-10"
                />
              </div>
              <div className="border rounded-lg p-4 max-h-64 overflow-y-auto space-y-4">
                {permissionSearch ? (
                  // Show filtered permissions when searching
                  filteredPermissions.map((permission) => (
                    <label
                      key={permission.id}
                      className="flex items-center space-x-2 space-x-reverse cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedPermissions.includes(permission.key)}
                        onCheckedChange={(checked) => {
                          const current = selectedPermissions;
                          if (checked) {
                            setValue('permissionKeys', [...current, permission.key]);
                          } else {
                            setValue('permissionKeys', current.filter((k) => k !== permission.key));
                          }
                        }}
                      />
                      <div className="flex-1">
                        <span className="text-sm font-medium">{permission.key}</span>
                        {permission.description && (
                          <p className="text-xs text-muted-foreground">{permission.description}</p>
                        )}
                      </div>
                    </label>
                  ))
                ) : (
                  // Show grouped permissions when not searching
                  Object.entries(groupedPermissions).map(([module, modulePermissions]) => (
                    <div key={module} className="space-y-2">
                      <h4 className="text-sm font-semibold text-foreground capitalize border-b pb-1">
                        {module}
                      </h4>
                      {modulePermissions.map((permission) => (
                        <label
                          key={permission.id}
                          className="flex items-center space-x-2 space-x-reverse cursor-pointer ml-4"
                        >
                          <Checkbox
                            checked={selectedPermissions.includes(permission.key)}
                            onCheckedChange={(checked) => {
                              const current = selectedPermissions;
                              if (checked) {
                                setValue('permissionKeys', [...current, permission.key]);
                              } else {
                                setValue('permissionKeys', current.filter((k) => k !== permission.key));
                              }
                            }}
                          />
                          <div className="flex-1">
                            <span className="text-sm">{permission.description || permission.key}</span>
                          </div>
                        </label>
                      ))}
                    </div>
                  ))
                )}
                {permissionSearch && filteredPermissions.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    لا توجد صلاحيات تطابق البحث
                  </p>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowRoleModal(false)}>
                إلغاء
              </Button>
              <Button type="submit" disabled={upsertRoleMutation.isPending}>
                حفظ
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

