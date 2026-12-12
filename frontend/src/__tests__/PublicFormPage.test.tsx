import { fireEvent, screen, waitFor } from '@testing-library/react';
import { AxiosError, type AxiosResponse } from 'axios';
import { Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PublicFormPage from '../pages/PublicFormPage';
import type { PublicForm } from '../services/responseService';
import { renderWithProviders } from './testUtils';

const getPublicFormMock = vi.fn();
const submitMock = vi.fn();
const navigateMock = vi.fn();

vi.mock('../services/responseService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/responseService')>();
  return {
    ...actual,
    getPublicForm: (slug: string) => getPublicFormMock(slug),
    submitPublicResponse: (slug: string, payload: unknown) => submitMock(slug, payload),
  };
});
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return { ...actual, useNavigate: () => navigateMock };
});

const form: PublicForm = {
  title: 'Cafe feedback',
  description: 'Tell us how we did',
  slug: 'abc',
  questions: [
    { id: 1, text: 'Overall rating', type: 'rating', options: null, required: true, position: 0 },
    { id: 2, text: 'Comments', type: 'text', options: null, required: false, position: 1 },
  ],
};

function httpError(status: number): AxiosError {
  return new AxiosError('failed', String(status), undefined, undefined, { status } as AxiosResponse);
}

function renderPage(): void {
  renderWithProviders(
    <Routes>
      <Route path="/f/:slug" element={<PublicFormPage />} />
    </Routes>,
    '/f/abc',
  );
}

describe('PublicFormPage', () => {
  beforeEach(() => {
    getPublicFormMock.mockReset();
    submitMock.mockReset();
    navigateMock.mockReset();
  });

  it('renders the form once loaded', async () => {
    getPublicFormMock.mockResolvedValue(form);
    renderPage();
    expect(await screen.findByText('Cafe feedback')).toBeInTheDocument();
    expect(screen.getByText('Overall rating')).toBeInTheDocument();
    expect(getPublicFormMock).toHaveBeenCalledWith('abc');
  });

  it('shows not-found and closed states', async () => {
    getPublicFormMock.mockRejectedValue(httpError(404));
    renderPage();
    expect(await screen.findByText('Form not found')).toBeInTheDocument();
  });

  it('shows the closed state for an inactive form (410)', async () => {
    getPublicFormMock.mockRejectedValue(httpError(410));
    renderPage();
    expect(await screen.findByText('Form closed')).toBeInTheDocument();
  });

  it('blocks submission when a required question is unanswered', async () => {
    getPublicFormMock.mockResolvedValue(form);
    renderPage();
    await screen.findByText('Cafe feedback');
    fireEvent.click(screen.getByRole('button', { name: /submit feedback/i }));
    expect(await screen.findByText('This question is required')).toBeInTheDocument();
    expect(submitMock).not.toHaveBeenCalled();
  });

  it('rejects an invalid optional email', async () => {
    getPublicFormMock.mockResolvedValue(form);
    renderPage();
    await screen.findByText('Cafe feedback');
    fireEvent.click(screen.getByRole('radio', { name: '5 of 5 stars' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'bad-email' } });
    fireEvent.click(screen.getByRole('button', { name: /submit feedback/i }));
    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(submitMock).not.toHaveBeenCalled();
  });

  it('submits only answered questions and navigates to the thanks page', async () => {
    getPublicFormMock.mockResolvedValue(form);
    submitMock.mockResolvedValue(undefined);
    renderPage();
    await screen.findByText('Cafe feedback');
    fireEvent.click(screen.getByRole('radio', { name: '4 of 5 stars' }));
    fireEvent.click(screen.getByRole('button', { name: /submit feedback/i }));
    await waitFor(() => expect(submitMock).toHaveBeenCalledTimes(1));
    expect(submitMock).toHaveBeenCalledWith('abc', {
      respondent_name: null,
      respondent_email: null,
      answers: [{ question_id: 1, value: 4 }],
    });
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith('/f/abc/thanks'));
  });

  it('shows a rate-limit message on 429', async () => {
    getPublicFormMock.mockResolvedValue(form);
    submitMock.mockRejectedValue(httpError(429));
    renderPage();
    await screen.findByText('Cafe feedback');
    fireEvent.click(screen.getByRole('radio', { name: '3 of 5 stars' }));
    fireEvent.click(screen.getByRole('button', { name: /submit feedback/i }));
    expect(await screen.findByText(/submitting too quickly/i)).toBeInTheDocument();
    expect(navigateMock).not.toHaveBeenCalled();
  });
});
