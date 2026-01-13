import { invoke } from '../ipcClient';
import type { LoginPayload, LoginResponse } from '@/store/authStore';

export const authApi = {
  login: (payload: LoginPayload) => invoke<LoginResponse>('auth:login', payload),
  validatePin: (pin: string) => invoke<boolean>('auth:validate-pin', { pin }),
};

