import { api } from './client';
import { User, Report } from '../types';

export const usersApi = {
  getMe: () => api.get<{ success: boolean; data: User }>('/users/me'),
  updateMe: (data: { name?: string; email?: string }) =>
    api.post<{ success: boolean; data: User }>('/users/me', data),
  getReports: () =>
    api.get<{ success: boolean; data: Report[] }>('/users/me/reports'),
};
