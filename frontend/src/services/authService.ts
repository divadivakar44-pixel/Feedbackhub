import axios from 'axios';
import api from './api';
import type { ApiErrorBody, TokenPair, User } from '../types';

export interface RegisterPayload {
  email: string;
  password: string;
  full_name: string | null;
}

export interface AuthResult extends TokenPair {
  user: User;
}

export async function registerUser(payload: RegisterPayload): Promise<AuthResult> {
  const { data } = await api.post<AuthResult>('/auth/register', payload);
  return data;
}

export async function loginWithGoogle(idToken: string): Promise<AuthResult> {
  const { data } = await api.post<AuthResult>('/auth/google', { id_token: idToken });
  return data;
}

export async function updateProfile(fullName: string | null): Promise<User> {
  const { data } = await api.put<User>('/auth/me', { full_name: fullName });
  return data;
}

export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError<ApiErrorBody | { detail: Array<{ msg: string }> }>(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail) && detail.length > 0) return detail[0].msg;
    if (!error.response) return 'Cannot reach the server. Please check your connection.';
  }
  return fallback;
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
