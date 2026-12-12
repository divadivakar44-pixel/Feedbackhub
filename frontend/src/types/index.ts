export type QuestionType = 'rating' | 'text' | 'multiple_choice' | 'yes_no';

export type SentimentLabel = 'positive' | 'neutral' | 'negative';

export interface User {
  id: number;
  email: string;
  full_name: string | null;
  is_active: boolean;
  is_verified: boolean;
  is_admin: boolean;
  oauth_provider: string | null;
  created_at: string;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface Question {
  id: number;
  form_id: number;
  text: string;
  type: QuestionType;
  options: string[] | null;
  required: boolean;
  position: number;
}

export interface QuestionInput {
  id?: number;
  text: string;
  type: QuestionType;
  options: string[] | null;
  required: boolean;
  position: number;
}

export interface Form {
  id: number;
  user_id: number;
  title: string;
  description: string | null;
  slug: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  questions: Question[];
  response_count?: number;
}

export interface FormInput {
  title: string;
  description: string | null;
  questions: QuestionInput[];
}

export interface AdminStats {
  total_users: number;
  active_users: number;
  total_forms: number;
  total_responses: number;
  responses_by_sentiment: Record<string, number>;
}

export interface AdminUserList {
  items: User[];
  total: number;
  page: number;
  page_size: number;
}

export interface AdminUserUpdate {
  is_active?: boolean;
  is_admin?: boolean;
  is_verified?: boolean;
}

export interface ApiErrorBody {
  detail: string;
}
