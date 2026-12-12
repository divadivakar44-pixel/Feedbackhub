import axios from 'axios';
import api from './api';
import type { ApiErrorBody, Form, FormInput } from '../types';

export interface FormListItem {
  id: number;
  title: string;
  description: string | null;
  slug: string;
  is_active: boolean;
  created_at: string;
  question_count: number;
  response_count: number;
}

export type QrFormat = 'png' | 'svg';

export function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorBody | { detail: unknown }>(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      const first: unknown = detail[0];
      if (typeof first === 'object' && first !== null && 'msg' in first) {
        const msg = (first as { msg: unknown }).msg;
        if (typeof msg === 'string') return msg;
      }
    }
  }
  return fallback;
}

export const formService = {
  async list(): Promise<FormListItem[]> {
    const res = await api.get<FormListItem[]>('/forms');
    return res.data;
  },
  async get(id: number): Promise<Form> {
    const res = await api.get<Form>(`/forms/${id}`);
    return res.data;
  },
  async create(input: FormInput): Promise<Form> {
    const res = await api.post<Form>('/forms', input);
    return res.data;
  },
  async update(id: number, input: FormInput): Promise<Form> {
    const res = await api.put<Form>(`/forms/${id}`, input);
    return res.data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/forms/${id}`);
  },
  async setStatus(id: number, isActive: boolean): Promise<Form> {
    const res = await api.patch<Form>(`/forms/${id}/status`, { is_active: isActive });
    return res.data;
  },
  async getQr(id: number, format: QrFormat = 'png'): Promise<Blob> {
    const res = await api.get<Blob>(`/forms/${id}/qr`, { params: { format }, responseType: 'blob' });
    return res.data;
  },
};
