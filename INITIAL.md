# INITIAL.md - FeedbackHub Product Definition

> A SaaS that lets businesses create feedback forms, share them via QR codes, collect customer reviews, and understand them with AI sentiment analysis.

---

## PRODUCT

### Name
FeedbackHub

### Description
FeedbackHub is a customer feedback platform. Business owners build custom feedback forms, publish them with a shareable link and printable QR code, collect customer reviews without requiring customers to sign up, and view AI-powered sentiment analysis and analytics on a dashboard.

### Target User
Small businesses (cafes, shops, clinics, service providers) that want to collect and understand customer feedback.

### Type
- [x] SaaS (Software as a Service)

---

## TECH STACK

### Backend
- [x] FastAPI + Python 3.11+

### Frontend
- [x] React + Vite + TypeScript

### Database
- [x] PostgreSQL + SQLAlchemy + Alembic

### Authentication
- [x] Email/Password + Google OAuth (JWT)

### UI Framework
- [x] Chakra UI (+ Framer Motion)

### Payments
- [ ] None (free product for now)

### AI
- [x] Claude API for sentiment analysis (model `claude-haiku-5-5`, key via env var)

---

## MODULES

### Module 1: Authentication (Required)

**Description:** User authentication and authorization

**Models:**
- User: id, email, hashed_password, full_name, is_active, is_verified, is_admin, oauth_provider, created_at
- RefreshToken: id, user_id, token, expires_at, revoked

**API Endpoints:**
- POST /api/v1/auth/register - Create new account
- POST /api/v1/auth/login - Login with email/password
- POST /api/v1/auth/google - Login/register with Google OAuth
- POST /api/v1/auth/refresh - Refresh access token
- POST /api/v1/auth/logout - Revoke refresh token
- GET /api/v1/auth/me - Get current user profile
- PUT /api/v1/auth/me - Update profile

**Frontend Pages:**
- /login - Login page
- /register - Registration page
- /forgot-password - Forgot password page
- /profile - User profile page (protected)

---

### Module 2: Forms

**Description:** Create and manage feedback forms, and share them via link and QR code.

**Models:**
- Form: id, user_id, title, description, slug (unique), is_active, created_at, updated_at
- Question: id, form_id, text, type (rating | text | multiple_choice | yes_no), options (JSON), required, position

**API Endpoints:**
- GET /api/v1/forms - List my forms
- POST /api/v1/forms - Create form (with questions)
- GET /api/v1/forms/{id} - Get form detail
- PUT /api/v1/forms/{id} - Update form and questions
- DELETE /api/v1/forms/{id} - Delete form
- PATCH /api/v1/forms/{id}/status - Activate/deactivate form
- GET /api/v1/forms/{id}/qr - Get QR code image (PNG/SVG) pointing to the public form URL

**Frontend Pages:**
- /forms - Forms list
- /forms/new - Form builder
- /forms/:id/edit - Edit form
- /forms/:id/share - Share page (public link, QR code, download QR)

---

### Module 3: Reviews (Responses)

**Description:** Public submission of feedback and owner-side review browsing.

**Models:**
- Response: id, form_id, submitted_at, respondent_name (optional), respondent_email (optional), overall_rating, sentiment_label, sentiment_score
- Answer: id, response_id, question_id, value

**API Endpoints:**
- GET /api/v1/public/forms/{slug} - Fetch public form (no auth)
- POST /api/v1/public/forms/{slug}/responses - Submit feedback (no auth, rate limited)
- GET /api/v1/forms/{id}/responses - List responses (filter by rating, sentiment, date)
- GET /api/v1/responses/{id} - Response detail
- DELETE /api/v1/responses/{id} - Delete response
- GET /api/v1/forms/{id}/responses/export - Export CSV

**Frontend Pages:**
- /f/:slug - Public feedback form (mobile-first, no login)
- /f/:slug/thanks - Thank-you page
- /forms/:id/responses - Reviews list with filters

---

### Module 4: Sentiment Analysis

**Description:** AI sentiment classification of text feedback.

**Models:**
- Uses sentiment_label (positive | neutral | negative), sentiment_score, and optional summary/keywords on Response.

**API Endpoints:**
- POST /api/v1/responses/{id}/analyze - Re-run sentiment analysis
- GET /api/v1/forms/{id}/sentiment/summary - AI summary of themes and keywords

**Behavior:**
- Sentiment runs automatically as a background task after each submission.
- Failures never block submission; response is saved and analysis is retried.

**Frontend Pages:**
- Sentiment badges in the reviews list and response detail
- Theme/keyword summary card on the form analytics page

---

### Module 5: Analytics Dashboard

**Description:** Overview and statistics

**API Endpoints:**
- GET /api/v1/dashboard/overview - Totals, average rating, sentiment split
- GET /api/v1/forms/{id}/analytics - Responses over time, rating distribution, sentiment trend

**Frontend Pages:**
- /dashboard - Main dashboard with widgets (total responses, avg rating, sentiment breakdown, recent reviews)
- /forms/:id/analytics - Per-form charts
- /settings - User settings

---

### Module 6: Admin Panel

**Description:** Admin-only management interface

**API Endpoints:**
- GET /api/v1/admin/users - List all users
- PUT /api/v1/admin/users/{id} - Update user status
- GET /api/v1/admin/stats - Platform statistics

**Frontend Pages:**
- /admin - Admin dashboard (protected, admin only)
- /admin/users - User management

---

## MVP SCOPE

### Must Have (MVP)
- [x] User registration and login (email/password + Google)
- [x] Create and manage feedback forms
- [x] Share forms via public link and QR code
- [x] Collect customer reviews through a public form
- [x] AI sentiment analysis of responses
- [x] Feedback analytics dashboard

### Nice to Have (Post-MVP)
- [ ] Email notifications for new responses
- [ ] Form themes and custom branding/logo
- [ ] Multi-language forms
- [ ] Team workspaces
- [ ] Payments and plans

---

## ACCEPTANCE CRITERIA

### Authentication
- [ ] User can register and login with email/password
- [ ] User can sign in with Google
- [ ] JWT tokens work correctly with refresh
- [ ] Protected routes redirect to login

### Forms
- [ ] User can create a form with multiple question types
- [ ] User can edit, deactivate, and delete forms
- [ ] Each form has a unique public URL
- [ ] QR code resolves to the public form and can be downloaded

### Reviews
- [ ] Customer can submit feedback without an account on mobile
- [ ] Inactive forms reject submissions
- [ ] Owner can filter and export reviews

### Sentiment
- [ ] Each text response is labeled positive/neutral/negative with a score
- [ ] AI failure does not block submission

### Dashboard
- [ ] Dashboard shows totals, average rating, sentiment split, and trends
- [ ] Users only see data for their own forms

### Quality
- [ ] All API endpoints documented in OpenAPI
- [ ] Backend test coverage 80%+
- [ ] Frontend TypeScript strict mode passes
- [ ] Docker builds and runs successfully

---

## SPECIAL REQUIREMENTS

### Security
- [x] Rate limiting on auth endpoints and public submission endpoint
- [x] Input validation on all endpoints
- [x] SQL injection prevention
- [x] XSS prevention (sanitize free-text feedback)
- [x] CSRF protection / OAuth state verification
- [x] Owner-only access checks on forms and responses

### Integrations
- [ ] Email service for notifications (post-MVP)
- [ ] Payments (none)
- [ ] File upload service (none)
- [x] Claude API (sentiment analysis)

---

## AGENTS

> These agents will build your product in parallel:

| Agent | Role | Works On |
|-------|------|----------|
| DATABASE-AGENT | Creates all models and migrations | All database models |
| BACKEND-AGENT | Builds API endpoints and services | All modules' backends |
| FRONTEND-AGENT | Creates UI pages and components | All modules' frontends |
| DEVOPS-AGENT | Sets up Docker, CI/CD, environments | Infrastructure |
| TEST-AGENT | Writes unit and integration tests | All code |
| REVIEW-AGENT | Security and code quality audit | All code |

---

# READY?

```bash
/generate-prp INITIAL.md
```

Then:

```bash
/execute-prp PRPs/feedbackhub-prp.md
```
