import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { TokenPair } from '../types';

const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';
export const API_BASE_URL = `${API_URL}/api/v1`;

export const ACCESS_TOKEN_KEY = 'access_token';
export const REFRESH_TOKEN_KEY = 'refresh_token';

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

// Credential/refresh calls must never trigger a refresh-retry; /auth/me must (expired access token).
const NO_REFRESH_PATHS: readonly string[] = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/google'];

const api = axios.create({ baseURL: API_BASE_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshPromise: Promise<TokenPair> | null = null;

function refreshTokens(refreshToken: string): Promise<TokenPair> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post<TokenPair>(`${API_BASE_URL}/auth/refresh`, { refresh_token: refreshToken })
      .then((res) => res.data)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

function clearSession(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as RetriableRequestConfig | undefined;
    const isAuthCall = original?.url ? NO_REFRESH_PATHS.some((p) => original.url?.startsWith(p)) : false;
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);

    if (error.response?.status === 401 && original && !original._retry && !isAuthCall && refreshToken) {
      original._retry = true;
      try {
        const tokens = await refreshTokens(refreshToken);
        localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access_token);
        localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);
        return api(original);
      } catch (refreshError) {
        clearSession();
        window.location.assign('/login');
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  },
);

export default api;
