# CLAUDE.md - FeedbackHub Project Rules

> Project-specific rules for Claude Code. This file is read automatically.

---

## Project Overview

**Project Name:** FeedbackHub
**Description:** Customer feedback SaaS: build feedback forms, share via QR codes, collect reviews, AI sentiment analysis, analytics dashboard.
**Tech Stack:**
- Backend: FastAPI + Python 3.11+
- Frontend: React + Vite + TypeScript
- Database: PostgreSQL + SQLAlchemy
- Auth: JWT + Google OAuth
- UI: Chakra UI + Framer Motion
- AI: Claude API (sentiment analysis)

---

## Project Structure

```
feedbackhub/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models/
│   │   │   ├── user.py
│   │   │   ├── form.py          # Form, Question
│   │   │   └── response.py      # Response, Answer
│   │   ├── schemas/
│   │   ├── routers/
│   │   ├── services/            # qr_service, sentiment_service, analytics_service
│   │   └── auth/
│   ├── alembic/
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── context/
│   │   └── types/
│   └── package.json
├── .claude/
│   └── commands/
├── skills/
├── agents/
└── PRPs/
```

---

## Code Standards

### Python (Backend)
```python
# ALWAYS use type hints
def get_form(db: Session, form_id: int) -> Form:
    pass

# ALWAYS add docstrings for public functions
def create_form(db: Session, data: FormCreate) -> Form:
    """
    Create a new feedback form.

    Args:
        db: Database session
        data: Form creation data

    Returns:
        Created Form object
    """
    pass
```

### TypeScript (Frontend)
```typescript
// ALWAYS define interfaces for props and data
interface FormSummary {
  id: number;
  title: string;
  slug: string;
  isActive: boolean;
}

// NO any types allowed
const fetchForm = async (id: number): Promise<FormSummary> => {
  // ...
};
```

---

## Forbidden Patterns

### Backend
- ❌ Never use `print()` - use `logging` module
- ❌ Never store passwords in plain text
- ❌ Never hardcode secrets - use environment variables
- ❌ Never use `SELECT *` - specify columns
- ❌ Never skip input validation

### Frontend
- ❌ Never use `any` type
- ❌ Never leave console.log in production
- ❌ Never skip error handling in async operations
- ❌ Never use inline styles - use Chakra UI

---

## Module-Specific Rules

### Forms Module
- Every form belongs to a user (`user_id` foreign key)
- Form `slug` is unique, URL-safe, and non-guessable (random suffix)
- Question type must be one of: `rating`, `text`, `multiple_choice`, `yes_no`
- Only the owner (or admin) can edit/delete a form

### Reviews Module
- Public endpoints (`/api/v1/public/*`) require no auth but MUST be rate limited
- Reject submissions to inactive forms
- Sanitize all free-text feedback (XSS) before storing/rendering
- Respondent name/email are optional

### Sentiment Module
- Sentiment label must be one of: `positive`, `neutral`, `negative`
- Run analysis as a background task; never block or fail a submission because of AI errors
- Keep the Claude API key in env vars; never send respondent emails/names to the AI

### QR Codes
- QR codes encode the public URL `{FRONTEND_URL}/f/{slug}`
- Generate server-side (SVG/PNG); do not store images in the DB

### Dashboard / Admin
- Users only see analytics for their own forms
- Admin routes require `is_admin = true`

---

## API Conventions

- All endpoints prefixed with `/api/v1/`
- Use plural nouns for resources: `/forms`, `/responses`
- Return appropriate HTTP status codes:
  - 200: Success
  - 201: Created
  - 400: Bad Request
  - 401: Unauthorized
  - 403: Forbidden
  - 404: Not Found
  - 409: Conflict
  - 429: Too Many Requests

---

## Authentication

### JWT Configuration
- Access token expires: 30 minutes
- Refresh token expires: 7 days
- Algorithm: HS256

### OAuth Providers
- Google OAuth 2.0 enabled
- Always verify state parameter for CSRF protection

---

## Environment Variables

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/feedbackhub

# Auth
SECRET_KEY=your-secret-key-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Google OAuth
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret

# AI (sentiment analysis)
ANTHROPIC_API_KEY=your-anthropic-api-key

# App URLs
FRONTEND_URL=http://localhost:5173

# Frontend
VITE_API_URL=http://localhost:8000
```

---

## Development Commands

```bash
# Backend
cd backend
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload

# Frontend
cd frontend
npm install
npm run dev

# Docker
docker-compose up -d

# Tests
pytest backend/tests -v
cd frontend && npm test

# Linting
ruff check backend/
cd frontend && npm run lint && npm run type-check
```

---

## Commit Message Format

```
feat([module]): add [feature]
fix([module]): fix [bug]
refactor([module]): refactor [component]
test([module]): add tests for [feature]
docs: update [documentation]
```

---

## Skills Reference

| Task | Skill to Read |
|------|---------------|
| Database models | skills/DATABASE.md |
| API + Auth | skills/BACKEND.md |
| React + UI | skills/FRONTEND.md |
| Testing | skills/TESTING.md |
| Deployment | skills/DEPLOYMENT.md |

---

## Agent Coordination

For complex tasks, the ORCHESTRATOR coordinates:
- DATABASE-AGENT → Models + migrations
- BACKEND-AGENT → API development
- FRONTEND-AGENT → UI components
- TEST-AGENT → Testing
- REVIEW-AGENT → Code review
- DEVOPS-AGENT → Deployment

Read agent definitions in `/agents/` folder.
