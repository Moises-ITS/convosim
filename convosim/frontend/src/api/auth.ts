import { api } from './client';
import { User, AuthTokens } from '../types';

interface AuthResponse {
  success: boolean;
  data: { user: User } & AuthTokens;
}

interface RefreshResponse {
  success: boolean;
  data: AuthTokens;
}

export const authApi = {
  register: (email: string, name: string, password: string) =>
    api.post<AuthResponse>('/auth/register', { email, name, password }),

  login: (email: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { email, password }),

  refresh: (refreshToken: string) =>
    api.post<RefreshResponse>('/auth/refresh', { refreshToken }),

  logout: (refreshToken: string) =>
    api.post<void>('/auth/logout', { refreshToken }),
};
