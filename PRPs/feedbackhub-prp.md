# PRP: FeedbackHub

> Implementation blueprint for parallel agent execution

---

## METADATA

| Field | Value |
|-------|-------|
| **Product** | FeedbackHub |
| **Type** | SaaS |
| **Version** | 1.0 |
| **Created** | 2026-12-12 |
| **Complexity** | Medium |

---

## PRODUCT OVERVIEW

**Description:** Customer feedback platform. Business owners build feedback forms, share them via link and QR code, collect reviews from customers (no signup needed), and get AI sentiment analysis plus an analytics dashboard.

**Value Proposition:** Small businesses get a feedback system in minutes: print a QR code, collect reviews, and see at a glance what customers feel, without reading every response.

**MVP Scope:**
- [ ] User registration and login (email/password + Google OAuth)
- [ ] Create and manage feedback forms
- [ ] Share forms via public link and QR code
- [ ] Collect customer reviews through a public form
- [ ] AI sentiment analysis of responses
- [ ] Feedback analytics dashboard

---

## TECH STACK

| Layer | Technology | Skill Reference |
|-------|------------|-----------------|
| Backend | FastAPI + Python 3.11+ | skills/BACKEND.md |
| Frontend | React + TypeScript + Vite | skills/FRONTEND.md |
| Database | PostgreSQL + SQLAlchemy + Alembic | skills/DATABASE.md |
| Auth | JWT + bcrypt + Google OAuth | skills/BACKEND.md |
| UI | Chakra UI + Framer Motion | skills/FRONTEND.md |
| AI | Claude API (`claude-haiku-5-5`) for sentiment | skills/BACKEND.md |
| QR | `qrcode` (Python), server-side SVG/PNG | skills/BACKEND.md |
| Charts | Recharts | skills/FRONTEND.md |
| Testing | pytest + React Testing Library | skills/TESTING.md |
| Deployment | Docker + GitHub Actions | skills/DEPLOYMENT.md |

---

## DATABASE MODELS

### User
- id, email (unique), hashed_password (nullable for OAuth), full_name, is_active, is_verified, is_admin, oauth_provider, created_at

### RefreshToken
- id, user_id (FK User), token, expires_at, revoked

### Form
- id, user_id (FK User), title, description, slug (unique, non-guessable), is_active, created_at, updated_at
- Relationships: User 1-N Form; Form 1-N Question; Form 1-N Response

### Question
- id, form_id (FK Form, cascade delete), text, type (`rating` | `text` | `multiple_choice` | `yes_no`), options (JSON), required, position

### Response
- id, form_id (FK Form, cascade delete), submitted_at, respondent_name (optional), respondent_email (optional), overall_rating, sentiment_label (`positive` | `neutral` | `negative`, nullable until analyzed), sentiment_score, sentiment_summary/keywords (optional)
- Indexes: (form_id, submitted_at), (form_id, sentiment_label)

### Answer
- id, response_id (FK Response, cascade delete), question_id (FK Question), value (text/JSON)

---

## MODULES

### Module 1: Authentication
**Agents:** DATABASE-AGENT + BACKEND-AGENT + FRONTEND-AGENT

**Backend Endpoints:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/auth/register | Create account |
| POST | /api/v1/auth/login | Get tokens |
| POST | /api/v1/auth/google | Google OAuth login/register |
| POST | /api/v1/auth/refresh | Refresh access token |
| POST | /api/v1/auth/logout | Revoke refresh token |
| GET | /api/v1/auth/me | Current user |
| PUT | /api/v1/auth/me | Update profile |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| /login | LoginPage | LoginForm, GoogleButton |
| /register | RegisterPage | RegisterForm |
| /forgot-password | ForgotPasswordPage | ForgotPasswordForm |
| /profile | ProfilePage | ProfileForm (protected) |

---

### Module 2: Forms
**Agents:** BACKEND-AGENT + FRONTEND-AGENT

**Backend Endpoints:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/forms | List my forms |
| POST | /api/v1/forms | Create form with questions |
| GET | /api/v1/forms/{id} | Get form detail |
| PUT | /api/v1/forms/{id} | Update form and questions |
| DELETE | /api/v1/forms/{id} | Delete form |
| PATCH | /api/v1/forms/{id}/status | Activate / deactivate |
| GET | /api/v1/forms/{id}/qr | QR code (PNG/SVG) for `{FRONTEND_URL}/f/{slug}` |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| /forms | FormsListPage | FormCard, EmptyState |
| /forms/new | FormBuilderPage | QuestionEditor, QuestionTypePicker |
| /forms/:id/edit | FormBuilderPage | QuestionEditor |
| /forms/:id/share | SharePage | QrCodeCard, CopyLinkButton, DownloadQrButton |

---

### Module 3: Reviews (Responses)
**Agents:** BACKEND-AGENT + FRONTEND-AGENT

**Backend Endpoints:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/public/forms/{slug} | Fetch public form (no auth) |
| POST | /api/v1/public/forms/{slug}/responses | Submit feedback (no auth, rate limited, rejects inactive forms) |
| GET | /api/v1/forms/{id}/responses | List responses (filter rating, sentiment, date) |
| GET | /api/v1/responses/{id} | Response detail |
| DELETE | /api/v1/responses/{id} | Delete response |
| GET | /api/v1/forms/{id}/responses/export | Export CSV |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| /f/:slug | PublicFormPage | RatingInput, QuestionRenderer (mobile-first, no login) |
| /f/:slug/thanks | ThanksPage | ThankYouCard |
| /forms/:id/responses | ResponsesPage | ResponseTable, FilterBar, ExportButton |

---

### Module 4: Sentiment Analysis
**Agents:** BACKEND-AGENT + FRONTEND-AGENT

**Backend Endpoints:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/responses/{id}/analyze | Re-run sentiment analysis |
| GET | /api/v1/forms/{id}/sentiment/summary | AI summary of themes and keywords |

**Behavior:**
- `sentiment_service` runs as a FastAPI background task after each submission.
- Only free-text answers are sent to the AI; never send respondent name/email.
- AI failures are logged (`logging`) and never block submission; retry via `/analyze`.
- API key from `ANTHROPIC_API_KEY`; mock the client in tests.

**Frontend Components:** SentimentBadge, ThemesCard (used in reviews list, response detail, analytics page)

---

### Module 5: Analytics Dashboard
**Agents:** BACKEND-AGENT + FRONTEND-AGENT

**Backend Endpoints:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/dashboard/overview | Totals, average rating, sentiment split |
| GET | /api/v1/forms/{id}/analytics | Responses over time, rating distribution, sentiment trend |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| /dashboard | DashboardPage | StatCard, SentimentChart, RecentReviews |
| /forms/:id/analytics | FormAnalyticsPage | ResponsesOverTimeChart, RatingDistributionChart, ThemesCard |
| /settings | SettingsPage | SettingsForm |

---

### Module 6: Admin Panel
**Agents:** BACKEND-AGENT + FRONTEND-AGENT

**Backend Endpoints:**
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/v1/admin/users | List all users |
| PUT | /api/v1/admin/users/{id} | Update user status |
| GET | /api/v1/admin/stats | Platform statistics |

**Frontend Pages:**
| Route | Page | Components |
|-------|------|------------|
| /admin | AdminDashboardPage | StatCard (admin only) |
| /admin/users | AdminUsersPage | UsersTable |

---

## PHASE EXECUTION PLAN

**Phase 1: Foundation (4 agents in parallel)**
- DATABASE-AGENT: All 6 models, Alembic migration, `database.py`
- BACKEND-AGENT: `main.py`, `config.py`, `/health`, project structure, rate-limit and CORS setup
- FRONTEND-AGENT: Vite + TypeScript strict setup, Chakra theme, router, auth context, API client, base layout
- DEVOPS-AGENT: Dockerfiles, `docker-compose.yml` (api, web, postgres), GitHub Actions CI, `.env.example`

**Validation Gate 1:** `pip install -r requirements.txt`, `alembic upgrade head`, `npm install`, `docker-compose config`

**Phase 2: Modules (backend + frontend parallel per module)**
- Auth: JWT + Google endpoints and Login/Register/Profile pages (must land first; others depend on it)
- Forms: CRUD + QR endpoint, builder and share pages
- Reviews: public submission + owner list/export, public form and responses pages
- Sentiment: background analysis service, badges and themes card (after Reviews)
- Dashboard: overview and per-form analytics endpoints, charts (after Reviews + Sentiment)
- Admin: admin endpoints and pages

**Validation Gate 2:** `ruff check backend/`, `mypy backend/app`, `npm run lint`, `npm run type-check`

**Phase 3: Quality (3 agents in parallel)**
- TEST-AGENT: pytest + RTL tests, 80%+ backend coverage; mock Claude API
- REVIEW-AGENT: Security audit (public endpoint abuse, ownership checks, XSS, OAuth state), performance review
- RESEARCH-AGENT: Best-practice validation (QR sizing, rate limits, sentiment prompt)

**Final Validation:** Full test suite, docker build, health checks

---

## VALIDATION GATES

| Gate | Commands |
|------|----------|
| 1 | `alembic upgrade head`, `npm install`, `docker-compose config` |
| 2 | `ruff check backend/`, `npm run type-check` |
| 3 | `pytest --cov --cov-fail-under=80`, `npm test` |
| Final | `docker-compose up -d`, `curl localhost:8000/health` |

---

## ENVIRONMENT VARIABLES

```env
DATABASE_URL=postgresql://user:password@localhost:5432/feedbackhub
SECRET_KEY=your-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-secret
ANTHROPIC_API_KEY=your-anthropic-api-key
FRONTEND_URL=http://localhost:5173
VITE_API_URL=http://localhost:8000
```

---

## NEXT STEP

Execute with parallel agents:
/execute-prp PRPs/feedbackhub-prp.md
