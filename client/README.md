# Issue Tracker frontend

A React app for our Issue and Task Tracking API. It lives in `client/` and talks to the
backend in the rest of this repository through its REST endpoints. No backend file was changed for it.

## What you can do

- Sign up (every new account is a member), log in, stay logged in after a reload, and log out.
- See your projects in the sidebar. Project managers and admins can create projects.
- **Board:** one column per status. The project manager can drag a card to another column to change its status.
- **List:** a table of all issues with status, priority, assignee and search filters, sorting and pages.
- **Members:** everyone sees the team; the project manager can add anyone who signed up, or remove people.
- Open an issue to read its description, details and activity. Managers can change its status right there.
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
| Projects list | `src/auth/ProjectsContext.jsx` | the projects in the sidebar, reloaded after changes |
| Pages | `src/pages/` | login, sign up, board, list, members, new project, issue detail, create/edit form |
| Small pieces | `src/components/` | sidebar shell, filters, avatar, status badge, priority bars, label chip, issue key |
| Design | `src/styles/tokens.css`, `DESIGN.md` | colors, fonts, sizes, and the reasons behind them |

## Endpoints used

| Screen | Endpoints |
|---|---|
| Login / sign up / logout | `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`, `POST /api/auth/logout` |
| Sidebar, new project | `GET /api/projects`, `POST /api/projects` |
| Board and List | `GET /api/projects/:id`, `GET /api/projects/:projectId/issues`, `PATCH /api/issues/:id` (drag) |
| Members | `GET /api/users`, `POST /api/projects/:id/members`, `DELETE /api/projects/:id/members/:userId` |
| Issue detail | `GET /api/issues/:id`, `GET /api/projects/:id`, `GET /api/issues/:issueId/comments`, `POST /api/issues/:issueId/comments`, `DELETE /api/comments/:id`, `DELETE /api/issues/:id` |
| Create / edit | `GET /api/projects/:id`, `GET /api/projects/:projectId/labels`, `POST /api/projects/:projectId/issues`, `PATCH /api/issues/:id` |

## Online version

The site is hosted on Render from the `frontend` branch. The static site has `VITE_API_URL` set to the backend's
address (read at build time, see `.env.example`) and a rewrite rule `/*` to `/index.html`.

## Build for production

```bash
cd client
npm run build     # writes the finished site to client/dist/
```
