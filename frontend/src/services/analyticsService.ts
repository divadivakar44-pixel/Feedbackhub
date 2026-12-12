import api from './api';

export interface SentimentCounts {
  positive: number;
  neutral: number;
  negative: number;
  unanalyzed: number;
}

export interface RecentReviewItem {
  id: number;
  form_id: number;
  form_title: string;
  respondent_name: string | null;
  overall_rating: number | null;
  sentiment_label: string | null;
  sentiment_summary: string | null;
  submitted_at: string;
}

export interface DashboardData {
  total_forms: number;
  total_responses: number;
  average_rating: number | null;
  sentiment_split: SentimentCounts;
  responses_last_7_days: number;
  responses_last_30_days: number;
  recent_reviews: RecentReviewItem[];
}

export interface DailyCount {
  date: string;
  count: number;
}

export interface RatingCount {
  rating: number;
  count: number;
}

export interface SentimentTrendItem {
  date: string;
  positive: number;
  neutral: number;
  negative: number;
  average_score: number | null;
}

export interface FormAnalyticsData {
  form_id: number;
  form_title: string;
  total_responses: number;
  average_rating: number | null;
  sentiment_split: SentimentCounts;
  responses_per_day: DailyCount[];
  rating_distribution: RatingCount[];
  sentiment_trend: SentimentTrendItem[];
}

export async function getDashboardOverview(): Promise<DashboardData> {
  const res = await api.get<DashboardData>('/dashboard/overview');
  return res.data;
}

export async function getFormAnalytics(formId: number, days = 30): Promise<FormAnalyticsData> {
  const res = await api.get<FormAnalyticsData>(`/forms/${formId}/analytics`, { params: { days } });
  return res.data;
}
