import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().min(1, 'اسم المستخدم مطلوب'),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const pinSchema = z.object({
  pin: z.string().length(4, 'يجب أن يكون PIN 4 أرقام'),
});

export type PinFormData = z.infer<typeof pinSchema>;

