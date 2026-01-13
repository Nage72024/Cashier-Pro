import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/lib/ipcApi';
import type { LoginPayload } from '@/store/authStore';
import { useAuthStore } from '@/store/authStore';

export const useLogin = () => {
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation({
    mutationFn: (payload: LoginPayload) => authApi.login(payload),
    onSuccess: (data) => {
      setAuth(data);
    },
  });
};

export const useValidatePin = () => {
  return useMutation({
    mutationFn: (pin: string) => authApi.validatePin(pin),
  });
};

