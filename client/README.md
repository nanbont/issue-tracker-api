# Issue Tracker frontend

A React app for our Issue and Task Tracking API. It lives in `client/` and talks to the
backend in the rest of this repository through its REST endpoints. No backend file was changed for it.

## What you can do

- Log in with a seeded account, stay logged in after a reload, and log out.
- Pick a project, filter its issues by status and priority, search titles and descriptions, and page through them.
- Open an issue to read its description, details and comments.
- Create, edit and delete issues. Post comments and delete your own.
- Status, priority and assignee can only be changed by the project manager (or an admin).
  Other members see those fields locked, matching the rules in `src/services/accessPolicy.js`.

## Run it on your computer

You need Node.js 20 or newer, MongoDB running locally, and the backend's `.env` file (copy `.env.example`).

```bash
# Terminal 1: the backend, from the repository root
npm install
npm run seed      # test data: every account's password is Password123
npm run dev       # API on http://localhost:3000

# Terminal 2: the frontend
cd client
npm install
npm run dev       # open http://localhost:5173
```

Log in as `adonai@example.com` (project manager of Website Redesign) or `sanjay@example.com` (a member)
to see the difference in what each role can do.

Vite forwards every request that starts with `/api` to the backend on port 3000 (see `vite.config.js`),
so the frontend just calls `fetch('/api/...')`.

## How it is built

| Part | File(s) | Job |
|---|---|---|
| Entry point | `src/main.jsx` | loads fonts and styles, starts React |
| Routes | `src/App.jsx` | which URL shows which page |
| API helper | `src/api/client.js` | one function per endpoint, sends `Authorization: Bearer <token>` |
| Login state | `src/auth/AuthContext.jsx` | logs in and out, remembers the user |
| Login guard | `src/auth/RequireAuth.jsx` | sends you to `/login` when you are signed out |
| Permissions | `src/auth/permissions.js` | decides which buttons to show (the backend still checks everything) |
| Pages | `src/pages/` | login, issue list, issue detail, create/edit form |
| Small pieces | `src/components/` | top bar, status badge, priority bars, label chip |
| Design | `src/styles/tokens.css`, `DESIGN.md` | colors, fonts, sizes, and the reasons behind them |

## Endpoints used

| Screen | Endpoints |
|---|---|
| Login / logout | `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` |
| Issue list | `GET /api/projects`, `GET /api/projects/:projectId/issues` |
| Issue detail | `GET /api/issues/:id`, `GET /api/projects/:id`, `GET /api/issues/:issueId/comments`, `POST /api/issues/:issueId/comments`, `DELETE /api/comments/:id`, `DELETE /api/issues/:id` |
| Create / edit | `GET /api/projects/:id`, `GET /api/projects/:projectId/labels`, `POST /api/projects/:projectId/issues`, `PATCH /api/issues/:id` |

## Build for production

```bash
cd client
npm run build     # writes the finished site to client/dist/
```
