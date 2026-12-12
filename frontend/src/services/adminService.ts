import api from './api';
import type { AdminStats, AdminUserList, AdminUserUpdate, User } from '../types';

export interface ListUsersParams {
  search?: string;
  page: number;
  page_size: number;
}

export async function getAdminStats(): Promise<AdminStats> {
  const res = await api.get<AdminStats>('/admin/stats');
  return res.data;
}

export async function listAdminUsers(params: ListUsersParams): Promise<AdminUserList> {
  const query: Record<string, string | number> = { page: params.page, page_size: params.page_size };
  if (params.search) query.search = params.search;
  const res = await api.get<AdminUserList>('/admin/users', { params: query });
  return res.data;
}

export async function updateAdminUser(id: number, payload: AdminUserUpdate): Promise<User> {
  const res = await api.put<User>(`/admin/users/${id}`, payload);
  return res.data;
}
