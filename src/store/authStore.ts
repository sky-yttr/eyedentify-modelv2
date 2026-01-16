import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { apiService } from '../lib/api';

export interface AdminUser {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: string;
}

interface AuthState {
  isAuthenticated: boolean;
  user: AdminUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  initialize: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set: (state: Partial<AuthState>) => void) => ({
      isAuthenticated: false,
      user: null,
      loading: true,

      login: async (username: string, password: string) => {
        try {
          const response = await apiService.login({ username, password });
          const { success, user, token, error } = response.data;

          if (!success) {
            return { success: false, error: error || 'Login failed' };
          }

          if (token) {
            localStorage.setItem('admin_token', token);
          }

          set({
            isAuthenticated: true,
            user,
            loading: false
          });

          return { success: true };
        } catch (error: any) {
          console.error('Login error:', error);
          return {
            success: false,
            error: error.response?.data?.error || 'An unexpected error occurred'
          };
        }
      },

      logout: async () => {
        try {
          await apiService.logout();
        } catch (error) {
          console.warn('Logout API call failed, continuing with local logout');
        }

        localStorage.removeItem('admin_token');
        set({
          isAuthenticated: false,
          user: null,
          loading: false
        });
      },

      initialize: async () => {
        const token = localStorage.getItem('admin_token');
        if (!token) {
          set({ loading: false });
          return;
        }

        try {
          const response = await apiService.getMe();
          if (response.data.success) {
            set({
              isAuthenticated: true,
              user: response.data.user,
              loading: false
            });
          } else {
            localStorage.removeItem('admin_token');
            set({ loading: false });
          }
        } catch (error) {
          console.warn('Session initialization failed');
          localStorage.removeItem('admin_token');
          set({ loading: false });
        }
      },
    }),
    {
      name: 'eyedentify-auth',
      partialize: (state: AuthState) => ({
        isAuthenticated: state.isAuthenticated,
        user: state.user
      }),
    }
  )
);