import { useParams, useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useUsers, useCreateUser, useUpdateUser, useRoles } from '@/hooks/queries/useUsers';
import { useAuthStore } from '@/store/authStore';

const userSchema = z.object({
  username: z.string().min(1, 'اسم المستخدم مطلوب'),
  email: z.string().email('البريد الإلكتروني غير صحيح').optional().or(z.literal('')),
  password: z.string().optional(),
  pinCode: z
    .string()
    .optional()
    .refine(
      (val) => !val || val === '' || /^\d{4}$/.test(val),
      'PIN Code يجب أن يكون 4 أرقام بالضبط',
    ),
  status: z.enum(['ACTIVE', 'INACTIVE']),
  roleId: z.string().min(1, 'الدور مطلوب'),
  extraRoleIds: z.array(z.string()).optional(),
});

type UserFormData = z.infer<typeof userSchema>;

export const UserEditorPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser } = useAuthStore();
  const { data: users } = useUsers();
  const { data: roles } = useRoles();
  const createUserMutation = useCreateUser();
  const updateUserMutation = useUpdateUser();

  const existingUser = id ? users?.find((u) => u.id === id) : null;
  const isEdit = !!existingUser;

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<UserFormData>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      username: existingUser?.username ?? '',
      email: existingUser?.email ?? '',
      pinCode: '',
      status: (existingUser?.status as 'ACTIVE' | 'INACTIVE') ?? 'ACTIVE',
      roleId: existingUser?.role?.id ?? '',
      extraRoleIds: existingUser?.extraRoles?.map((r) => r.id) ?? [],
    },
  });

  const extraRoleIds = watch('extraRoleIds') || [];
  const pinCodeValue = watch('pinCode');

  useEffect(() => {
    if (existingUser) {
      reset({
        username: existingUser.username,
        email: existingUser.email ?? '',
        pinCode: '',
        status: (existingUser.status as 'ACTIVE' | 'INACTIVE') ?? 'ACTIVE',
        roleId: existingUser.role?.id ?? '',
        extraRoleIds: existingUser.extraRoles?.map((r) => r.id) ?? [],
      });
    }
  }, [existingUser, reset]);

  const onSubmit = async (data: UserFormData) => {
    if (!currentUser) return;

    try {
      if (isEdit) {
        // For edit: only send pinCode if user entered a new one (4 digits)
        // If empty, don't send it (to keep current value)
        const pinCodeValue =
          data.pinCode && data.pinCode.length === 4 ? data.pinCode : undefined;

        await updateUserMutation.mutateAsync({
          id: id!,
          email: data.email || null,
          password: data.password || undefined,
          pinCode: pinCodeValue,
          status: data.status,
          roleId: data.roleId,
          extraRoleIds: data.extraRoleIds && data.extraRoleIds.length > 0 ? data.extraRoleIds : undefined,
          updatedBy: currentUser.id,
        });
      } else {
        // For create: pinCode is optional, send null if empty
        await createUserMutation.mutateAsync({
          username: data.username,
          email: data.email || null,
          password: data.password || undefined,
          pinCode: data.pinCode && data.pinCode.length === 4 ? data.pinCode : null,
          status: data.status,
          roleId: data.roleId,
          extraRoleIds: data.extraRoleIds && data.extraRoleIds.length > 0 ? data.extraRoleIds : undefined,
          createdBy: currentUser.id,
        });
      }
      navigate('/users');
    } catch (error) {
      console.error('Save user error:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/users')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">{isEdit ? 'تعديل مستخدم' : 'إضافة مستخدم'}</h1>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>بيانات المستخدم</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">اسم المستخدم</Label>
              <Input id="username" {...register('username')} disabled={isEdit} />
              {errors.username && (
                <p className="text-sm text-destructive">{errors.username.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">البريد الإلكتروني</Label>
              <Input id="email" type="email" {...register('email')} />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">كلمة المرور {isEdit && '(اتركه فارغاً للاحتفاظ بالحالي)'}</Label>
              <Input id="password" type="password" {...register('password')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pinCode">
                PIN Code (4 أرقام)
                {isEdit && existingUser?.pinCode && !pinCodeValue && (
                  <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-green-100 text-green-800 mr-2">
                    تم تعيينه
                  </span>
                )}
              </Label>
              <Controller
                name="pinCode"
                control={control}
                render={({ field }) => (
                  <Input
                    id="pinCode"
                    type="password"
                    maxLength={4}
                    {...field}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '');
                      if (value.length <= 4) {
                        field.onChange(value);
                      }
                    }}
                    placeholder={isEdit && existingUser?.pinCode ? 'اتركه فارغاً للاحتفاظ بالحالي' : '0000'}
                    inputMode="numeric"
                    pattern="[0-9]*"
                  />
                )}
              />
              {errors.pinCode && (
                <p className="text-sm text-destructive">{errors.pinCode.message}</p>
              )}
              {isEdit && existingUser?.pinCode && !pinCodeValue && (
                <p className="text-xs text-muted-foreground">
                  اتركه فارغاً للاحتفاظ بـ PIN Code الحالي، أو أدخل 4 أرقام جديدة لتغييره
                </p>
              )}
              {!isEdit && (
                <p className="text-xs text-muted-foreground">
                  PIN Code اختياري - يجب أن يكون 4 أرقام بالضبط
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">الحالة</Label>
              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الحالة" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">نشط</SelectItem>
                      <SelectItem value="INACTIVE">معطل</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.status && (
                <p className="text-sm text-destructive">{errors.status.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="roleId">الدور الأساسي</Label>
              <Controller
                name="roleId"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="اختر الدور" />
                    </SelectTrigger>
                    <SelectContent>
                      {roles?.map((role) => (
                        <SelectItem key={role.id} value={role.id}>
                          {role.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.roleId && (
                <p className="text-sm text-destructive">{errors.roleId.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>الأدوار الإضافية</Label>
              <div className="border rounded-lg p-4 max-h-48 overflow-y-auto space-y-2">
                {roles?.filter((role) => role.id !== watch('roleId')).map((role) => (
                  <label
                    key={role.id}
                    className="flex items-center space-x-2 space-x-reverse cursor-pointer"
                  >
                    <Checkbox
                      checked={extraRoleIds.includes(role.id)}
                      onCheckedChange={(checked) => {
                        const current = extraRoleIds;
                        if (checked) {
                          setValue('extraRoleIds', [...current, role.id]);
                        } else {
                          setValue(
                            'extraRoleIds',
                            current.filter((id) => id !== role.id),
                          );
                        }
                      }}
                    />
                    <span className="text-sm">{role.name}</span>
                  </label>
                ))}
                {roles?.filter((role) => role.id !== watch('roleId')).length === 0 && (
                  <p className="text-sm text-muted-foreground">لا توجد أدوار إضافية متاحة</p>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={createUserMutation.isPending || updateUserMutation.isPending}>
                {isEdit ? 'حفظ التغييرات' : 'إضافة مستخدم'}
              </Button>
              <Button type="button" variant="outline" onClick={() => navigate('/users')}>
                إلغاء
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

