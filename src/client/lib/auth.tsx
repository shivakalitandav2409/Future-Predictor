import React, { createContext, useContext } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from './api';
import type { UserRole } from '@shared/types';

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  emailVerified: boolean;
  preferredLanguage: string;
}

interface AuthContextValue {
  user: SessionUser | null;
  walletBalanceInr: number;
  consents: Record<string, boolean>;
  isLoading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  walletBalanceInr: 0,
  consents: {},
  isLoading: true,
  refresh: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () =>
      apiFetch<{
        user: SessionUser | null;
        walletBalanceInr?: number;
        consents?: Record<string, boolean>;
      }>('/api/auth/me'),
    retry: false,
  });

  const refresh = async () => {
    await refetch();
  };

  const logout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    await qc.invalidateQueries({ queryKey: ['auth', 'me'] });
  };

  return (
    <AuthContext.Provider
      value={{
        user: data?.user ?? null,
        walletBalanceInr: data?.walletBalanceInr ?? 0,
        consents: data?.consents ?? {},
        isLoading,
        refresh,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
