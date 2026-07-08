# TaskTracker — MERN Stack

A full-stack Task Management application built with **MongoDB · Express · React · Node.js**, featuring JWT authentication, cursor-based pagination, and comprehensive automated tests.

## Live URLs

| | URL |
|---|---|
| **Frontend** | `https://task-tracker-web-application-inters.vercel.app/` ← replace after deploy |
| **Backend API** | ` https://task-tracker-web-application-intershala.onrender.com` ← replace after deploy |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, Vitest |
| Backend | Node.js, Express 4, express-validator, Vitest, Supertest |
| Database | MongoDB Atlas via Mongoose 8 |
| Auth | JWT (jsonwebtoken), bcryptjs |
| Testing | Vitest + Supertest (backend), Vitest + React Testing Library (frontend) |
| Deploy (FE) | Vercel / Netlify |
| Deploy (BE) | Render / Railway / Fly.io |
| CI/CD | GitHub Actions |

---

## Features

### Core
- **CRUD** — create, read, update, delete tasks (user-scoped)
- **JWT Authentication** — register / login / logout with secure token-based auth
- **User scoping** — each user sees only their own tasks
- **Cursor-based pagination** — efficient keyset pagination with `?cursor=` + `?limit=`
- **Form validation** — client-side (mirrors backend rules) + server-side (express-validator)
- **Per-field API errors** — server validation failures surface inline in the form modal

### Filtering & Sorting
- **Status filter** — todo, in-progress, done
- **Priority filter** — low, medium, high
- **Free-text search** — searches title and description
- **Sorting** — by created date, due date, priority, or title (asc / desc)

### UI/UX
- **Status quick-change** — move a task to the next stage from the card footer
- **Grid / List view toggle**
- **Progress bar** — overall completion percentage
- **Toast notifications** — feedback on every action
- **Overdue detection** — cards and dates highlighted when past due
- **Skeleton loading** — placeholder cards while data loads
- **"Load more" pagination** — append next page to task list
- **Responsive design** — collapses gracefully to single column on mobile

### Demo Mode & Auth
- **Demo mode** — if `VITE_API_URL` is unset, frontend falls back to localStorage (no login required)
- **Auth context** — manages user state, token storage, auto-logout on 401
- **Dark theme** — matches existing design with indigo accents

### Testing & CI/CD

- **Backend integration tests** — Auth (register/login/me), Tasks (CRUD, user-isolation, pagination)
- **Frontend component tests** — TaskCard, TaskForm, FilterBar, api client
- **In-memory MongoDB** — test isolation, no external dependencies
- **GitHub Actions** — lint → test → build on push/PR

---

## Test Credentials (for local manual testing)

Backend unit/integration tests create users with the following credentials:

| User | Email | Password |
|---|---|---|
| User 1 | `user1@example.com` | `password123` |
| User 2 | `user2@example.com` | `password123` |
| Admin | `admin@example.com` | `password123` |


Notes:
- These are test-only credentials used by the automated test suite (JWTs are generated during requests).
- For local manual testing, you can use the same values with `POST /api/auth/register` and then `POST /api/auth/login`.

---


## REST API Reference

Base URL: `https://your-backend.onrender.com/api`

### Authentication Endpoints

| Method | Route | Description | Auth |
|---|---|---|---|
| `POST` | `/auth/register` | Register a new user | ✗ |
| `POST` | `/auth/login` | Login (returns JWT) | ✗ |
| `GET` | `/auth/me` | Get current user | ✓ |

### Task Endpoints (All Protected)

| Method | Route | Description |
|---|---|---|
| `GET` | `/tasks` | List tasks — `?status`, `?priority`, `?search`, `?sortBy`, `?sortDir`, `?cursor`, `?limit` |
| `GET` | `/tasks/:id` | Get a single task |
| `POST` | `/tasks` | Create a task |
| `PUT` | `/tasks/:id` | Full update |
| `PATCH` | `/tasks/:id/status` | Update status only |
| `DELETE` | `/tasks/:id` | Delete a task |

#### Pagination
Responses include:
```json
{
  "success": true,
  "data": [ /* tasks */ ],
  "nextCursor": "base64-encoded-cursor-or-null",
  "hasMore": true/false,
  "total": 42
}
```

Use `?cursor=<nextCursor>&limit=20` to fetch the next page. Default limit is 20, max is 100.

#### Authorization
Include JWT token in the `Authorization` header:
```
Authorization: Bearer <token>
```

All responses follow `{ success: boolean, data?: object, message?: string, errors?: [{field, message}] }`.

Validation errors return **HTTP 422**. Unauthorized returns **HTTP 401**.

---

## Local Development

### Prerequisites
- Node.js 18+
- pnpm (`npm i -g pnpm`)
- MongoDB Atlas account (free tier) **or** local MongoDB

### 1 — Backend

```bash
cd backend
cp .env.example .env        # fill in MONGODB_URI, JWT_SECRET
npm install
npm run dev                 # starts on http://localhost:5000
```

**Environment variables** (backend/.env):
```
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/tasktracker
JWT_SECRET=your-super-secret-key-change-in-production
JWT_EXPIRES_IN=7d
PORT=5000
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

### 2 — Frontend

```bash
# from project root
cp .env.example .env        # set VITE_API_URL=http://localhost:5000/api
pnpm install
pnpm dev                    # starts on http://localhost:5173
```

**Environment variables** (.env):
```
VITE_API_URL=http://localhost:5000/api
```

Leave `VITE_API_URL` unset to run in **demo mode** (localStorage-backed, no login required).

---

## Testing

### Backend Tests

```bash
cd backend
npm test                    # run tests (vitest)
npm run test:ui            # open vitest UI
npm run test:coverage      # generate coverage report
```

Tests spin up an in-memory MongoDB instance via `mongodb-memory-server`. No external database required.

**Coverage:**
- `tests/auth.test.js` — Register, login, token validation, email conflicts
- `tests/tasks.test.js` — CRUD, user-scoping (user A can't access user B's tasks), pagination correctness

### Frontend Tests

```bash
pnpm test                  # run tests (vitest)
pnpm test:ui              # open vitest UI
pnpm test:coverage        # generate coverage report
```

**Coverage:**
- `src/tests/api.test.ts` — Token injection, 401 handling, demo vs API mode
- `src/tests/TaskCard.test.tsx` — Rendering, status change, overdue highlighting
- `src/tests/TaskForm.test.tsx` — Form submission, validation errors, API error display
- `src/tests/FilterBar.test.tsx` — Filter selection, search input, sort toggle

### CI/CD (GitHub Actions)

On every push to `main` or `develop`, and on PRs:
1. **Backend tests** — vitest + supertest
2. **Frontend tests** — vitest + React Testing Library
3. **Build** — frontend build succeeds
4. Coverage reports uploaded to Codecov

Workflow file: `.github/workflows/ci.yml`

---

## Deploy — Backend (Render)

1. Push the repo to GitHub.
2. Create a new **Web Service** on [render.com](https://render.com).
3. Set **Root directory** → `backend`, **Build command** → `npm install`, **Start command** → `npm start`.
4. Add environment variables:

| Key | Value |
|---|---|
| `MONGODB_URI` | Your Atlas connection string |
| `JWT_SECRET` | A strong random string (e.g., `openssl rand -base64 32`) |
| `JWT_EXPIRES_IN` | `7d` (or your preferred duration) |
| `FRONTEND_URL` | Your Vercel frontend URL |
| `NODE_ENV` | `production` |

5. Copy the generated service URL — you'll need it for the frontend below.

## Deploy — Frontend (Vercel)

1. Import the repo into [vercel.com](https://vercel.com).
2. Set **Root directory** → `.` (project root).
3. Add environment variable:

| Key | Value |
|---|---|
| `VITE_API_URL` | `https://your-backend.onrender.com/api` |

4. Deploy. The yellow demo-mode banner will disappear once `VITE_API_URL` is set.

---

## Architecture

### Authentication Flow

1. **Register:** User submits name, email, password → backend hashes with bcrypt, stores in DB, returns JWT
2. **Login:** User submits email, password → backend verifies with bcrypt, returns JWT on success
3. **Request:** Frontend attaches `Authorization: Bearer <jwt>` to every API request
4. **Verify:** Backend middleware decodes JWT, attaches `req.user = { id }`, or returns 401
5. **Logout:** Frontend clears token from localStorage; subsequent requests fail with 401
6. **Auto-refresh:** 401 response triggers logout + redirect to login screen

### Pagination Strategy

- **Keyset (cursor) pagination** — no offset, stable across inserts
- **Base64-encoded cursor** — opaque to client, contains `{ sortFieldValue, _id }`
- **Tiebreaker** — ObjectId ensures consistent ordering when multiple tasks have same sort field
- **Efficient queries** — MongoDB index on `{ user, sortField }`

### User Scoping

Every task route filters by `{ user: req.user.id }` before operating. User A cannot:
- View user B's tasks
- Edit user B's tasks
- Delete user B's tasks

---

## Known Limitations

- **No real-time sync** — changes by other clients won't auto-update
- **No offline queue** — changes while offline are lost (not queued for sync)
- **Single-device sessions** — logging in elsewhere doesn't log out previous session
- **No email verification** — any email can be used to register
- **No password reset** — users must know their password to log in

---

## Next Steps

- [ ] Real-time updates with WebSocket / Socket.io
- [ ] Offline-first queue + background sync
- [ ] Email verification on registration
- [ ] Password reset flow
- [ ] User profile + settings page
- [ ] Shared tasks / team collaboration
- [ ] Task tags and categories
- [ ] Recurring tasks / reminders
- [ ] Analytics dashboard

---

## Contributing

1. Create a feature branch (`git checkout -b feature/my-feature`)
2. Commit changes (`git commit -am 'Add my feature'`)
3. Push to branch (`git push origin feature/my-feature`)
4. Open a Pull Request (tests must pass on GitHub Actions)

---

## License

MIT
