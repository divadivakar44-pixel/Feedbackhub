import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProtectedRoute } from '../components/layout/ProtectedRoute';
import type { User } from '../types';
import { renderWithProviders } from './testUtils';

const useAuthMock = vi.fn();
vi.mock('../context/AuthContext', () => ({ useAuth: () => useAuthMock() }));

const baseUser: User = {
  id: 1,
  email: 'a@example.com',
  full_name: 'A',
  is_active: true,
  is_verified: true,
  is_admin: false,
  oauth_provider: null,
  created_at: '2026-01-01T00:00:00Z',
};

function renderRoutes(route: string): void {
  renderWithProviders(
    <Routes>
      <Route path="/login" element={<div>Login page</div>} />
      <Route path="/dashboard" element={<div>Dashboard page</div>} />
      <Route element={<ProtectedRoute />}>
        <Route path="/private" element={<div>Private content</div>} />
      </Route>
      <Route element={<ProtectedRoute adminOnly />}>
        <Route path="/admin" element={<div>Admin content</div>} />
      </Route>
    </Routes>,
    route,
  );
}

describe('ProtectedRoute', () => {
  beforeEach(() => useAuthMock.mockReset());

  it('shows neither content nor redirect while loading', () => {
    useAuthMock.mockReturnValue({ user: null, isLoading: true });
    renderRoutes('/private');
    expect(screen.queryByText('Private content')).not.toBeInTheDocument();
    expect(screen.queryByText('Login page')).not.toBeInTheDocument();
  });

  it('redirects anonymous users to /login', () => {
    useAuthMock.mockReturnValue({ user: null, isLoading: false });
    renderRoutes('/private');
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('renders the outlet for authenticated users', () => {
    useAuthMock.mockReturnValue({ user: baseUser, isLoading: false });
    renderRoutes('/private');
    expect(screen.getByText('Private content')).toBeInTheDocument();
  });

  it('redirects non-admins away from admin routes', () => {
    useAuthMock.mockReturnValue({ user: baseUser, isLoading: false });
    renderRoutes('/admin');
    expect(screen.getByText('Dashboard page')).toBeInTheDocument();
  });

  it('allows admins into admin routes', () => {
    useAuthMock.mockReturnValue({ user: { ...baseUser, is_admin: true }, isLoading: false });
    renderRoutes('/admin');
    expect(screen.getByText('Admin content')).toBeInTheDocument();
  });
});
