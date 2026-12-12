import axios, { isAxiosError } from 'axios';
import api, { API_BASE_URL } from './api';
import type { QuestionType, SentimentLabel } from '../types';

export interface PublicQuestion {
  id: number;
  text: string;
  type: QuestionType;
  options: string[] | null;
  required: boolean;
  position: number;
}

export interface PublicForm {
  title: string;
  description: string | null;
  slug: string;
  questions: PublicQuestion[];
}

export type SubmitValue = string | number | boolean | null;

export interface SubmitAnswer {
  question_id: number;
  value: SubmitValue;
}

export interface SubmitPayload {
  respondent_name?: string | null;
  respondent_email?: string | null;
  answers: SubmitAnswer[];
}

export interface ResponseListItem {
  id: number;
  form_id: number;
  submitted_at: string;
  respondent_name: string | null;
  respondent_email: string | null;
  overall_rating: number | null;
  sentiment_label: SentimentLabel | null;
  sentiment_score: number | null;
}

export interface AnswerRead {
  question_id: number;
  question_text: string;
  question_type: QuestionType;
  value: string | number | boolean | string[] | null;
}

export interface ResponseDetail extends ResponseListItem {
  sentiment_summary: string | null;
  sentiment_keywords: string[] | null;
  answers: AnswerRead[];
}

export interface ResponsePage {
  items: ResponseListItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface ResponseFilterValues {
  rating: string;
  sentiment: string;
  date_from: string;
  date_to: string;
}

export const EMPTY_FILTERS: ResponseFilterValues = {
  rating: '',
  sentiment: '',
  date_from: '',
  date_to: '',
};

export interface SentimentTheme {
  name: string;
  description: string;
  sentiment: SentimentLabel;
}

export interface SentimentCounts {
  positive: number;
  neutral: number;
  negative: number;
  unanalyzed: number;
}

export interface FormSentimentSummary {
  form_id: number;
  counts: SentimentCounts;
  average_score: number | null;
  themes: SentimentTheme[];
  keywords: string[];
  overview: string;
  ai_available: boolean;
}

export interface ResponseSentiment {
  response_id: number;
  sentiment_label: SentimentLabel | null;
  sentiment_score: number | null;
  sentiment_summary: string | null;
  sentiment_keywords: string[] | null;
  analyzed: boolean;
}

/** Unauthenticated client for public form endpoints (no token, no refresh logic). */
const publicApi = axios.create({ baseURL: API_BASE_URL });

export function httpStatus(error: unknown): number | null {
  return isAxiosError(error) && error.response ? error.response.status : null;
}

function filterParams(filters: ResponseFilterValues): Record<string, string> {
  const params: Record<string, string> = {};
  if (filters.rating) params.rating = filters.rating;
  if (filters.sentiment) params.sentiment = filters.sentiment;
  if (filters.date_from) params.date_from = `${filters.date_from}T00:00:00`;
  if (filters.date_to) params.date_to = `${filters.date_to}T23:59:59`;
  return params;
}

export async function getPublicForm(slug: string): Promise<PublicForm> {
  const res = await publicApi.get<PublicForm>(`/public/forms/${encodeURIComponent(slug)}`);
  return res.data;
}

export async function submitPublicResponse(slug: string, payload: SubmitPayload): Promise<void> {
  await publicApi.post(`/public/forms/${encodeURIComponent(slug)}/responses`, payload);
}

export async function listResponses(
  formId: number,
  filters: ResponseFilterValues,
  page: number,
  pageSize: number,
): Promise<ResponsePage> {
  const res = await api.get<ResponsePage>(`/forms/${formId}/responses`, {
    params: { ...filterParams(filters), page, page_size: pageSize },
  });
  return res.data;
}

export async function getResponse(responseId: number): Promise<ResponseDetail> {
  const res = await api.get<ResponseDetail>(`/responses/${responseId}`);
  return res.data;
}

export async function deleteResponse(responseId: number): Promise<void> {
  await api.delete(`/responses/${responseId}`);
}

export async function analyzeResponse(responseId: number): Promise<ResponseSentiment> {
  const res = await api.post<ResponseSentiment>(`/responses/${responseId}/analyze`);
  return res.data;
}

export async function getSentimentSummary(formId: number): Promise<FormSentimentSummary> {
  const res = await api.get<FormSentimentSummary>(`/forms/${formId}/sentiment/summary`);
  return res.data;
}

export async function exportResponsesCsv(formId: number, filters: ResponseFilterValues): Promise<void> {
  const res = await api.get<Blob>(`/forms/${formId}/responses/export`, {
    params: filterParams(filters),
    responseType: 'blob',
  });
  const url = URL.createObjectURL(res.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = `form-${formId}-responses.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
