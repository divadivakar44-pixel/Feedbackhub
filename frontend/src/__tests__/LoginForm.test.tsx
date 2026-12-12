import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginForm } from '../components/auth/LoginForm';
import { renderWithProviders } from './testUtils';

const loginMock = vi.fn();
const navigateMock = vi.fn();

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ login: loginMock }) }));
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => navigateMock };
});

function fill(email: string, password: string): void {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } });
}

describe('LoginForm', () => {
  beforeEach(() => {
    loginMock.mockReset();
    navigateMock.mockReset();
  });

  it('shows validation errors and does not call login for empty input', async () => {
    renderWithProviders(<LoginForm />);
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it('rejects a malformed email', async () => {
    renderWithProviders(<LoginForm />);
    fill('not-an-email', 'secret123');
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(loginMock).not.toHaveBeenCalled();
  });

  it('logs in and navigates to the dashboard on success', async () => {
    loginMock.mockResolvedValue(undefined);
    renderWithProviders(<LoginForm />);
    fill('user@example.com', 'secret123');
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    await waitFor(() => expect(loginMock).toHaveBeenCalledWith('user@example.com', 'secret123'));
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/dashboard', { replace: true }));
  });

  it('shows an error message when login fails', async () => {
    loginMock.mockRejectedValue(new Error('nope'));
    renderWithProviders(<LoginForm />);
    fill('user@example.com', 'wrongpass');
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(navigateMock).not.toHaveBeenCalled();
  });
});
