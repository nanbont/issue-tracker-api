# Frontend design (day 1)

This folder is the **frontend**: the part of the issue tracker that people see in the browser.
The backend (everything outside `client/`) is not changed at all.

- **React** draws the screens. Each screen is a small JavaScript function that returns HTML-like code (called JSX).
- **Vite** is the tool that runs the frontend while we work on it and bundles it at the end.
- **React Router** decides which screen to show for each URL, like the route files in the backend.

## How to run it

You need two terminals.

```bash
# Terminal 1: the backend, from the repository root (as before)
npm run dev

# Terminal 2: the frontend
cd client
npm install      # only the first time
npm run dev      # then open http://localhost:5173
```

Every screen uses the **real backend**, so MongoDB and the backend must be running
(and `npm run seed` gives you the test accounts, password `Password123`). See `README.md` for the full steps.

## The screens and the API each one will use

| Screen | URL in the browser | Backend endpoints it will call (day 2 and 3) |
|---|---|---|
| Log in | `/login` | `POST /api/auth/login` (get a token), `GET /api/auth/me` |
| Issue list | `/issues` | `GET /api/projects` (project picker), `GET /api/projects/:projectId/issues?status=&priority=&q=&page=` |
| Issue detail | `/issues/:id` | `GET /api/issues/:id`, `GET /api/issues/:issueId/comments`, `POST /api/issues/:issueId/comments`, `DELETE /api/issues/:id` |
| New issue | `/issues/new` | `GET /api/projects/:projectId/labels`, `POST /api/projects/:projectId/issues` |
| Edit issue | `/issues/:id/edit` | `GET /api/issues/:id`, `PATCH /api/issues/:id` |
| Log out (top bar) | | `POST /api/auth/logout` |

The token from login is kept in the browser's `localStorage` and sent on every request as
`Authorization: Bearer <token>`, which is what our `authenticate` middleware reads.
That helper is already written in `src/api/client.js`.

The form fields use the same limits as our Joi validators (title 3 to 150 characters, description up to 5000),
so the browser stops most mistakes before the request is even sent. The backend still checks everything.

## Sketches

```
LOGIN                                   ISSUE LIST
+----------------+---------------+      +--------------------------------------------+
|                |               |      | Issue Tracker  Issues  New issue   AM  Log out |
| Issue Tracker  |  Log in       |      +--------------------------------------------+
| tagline        |  [e-mail    ] |      | Website Redesign (WEB) v                   |
|                |  [password  ] |      | Issues                         [New issue] |
| ▬ Open         |  [  Log in  ] |      | [All|Open|In progress|Resolved|Closed] [Priority v] [Search...] |
| ▬ In progress  |               |      | ▌Login button does nothing...  ▂▄▆█ Critical  MM |
| ▬ Resolved     |               |      | ▌New homepage hero section     ▂▄▆  High      SM |
| ▬ Closed       |               |      | ▌Footer links point to...      ▂▄   Medium    ?  |
+----------------+---------------+      +--------------------------------------------+

ISSUE DETAIL                                     CREATE / EDIT (one shared form)
+-------------------------------------------+   +-------------------------------+
| Back to issues                            |   | New issue                     |
| ▌Website Redesign                         |   | Project   [Website Redesign v]|
| ▌Login button does nothing on Safari      |   | Title     [                 ] |
| ▌[Edit issue] [Delete issue]              |   | Description [               ] |
| +-------------------------+ +-----------+ |   | Status [v] Priority [v] Assignee [v] |
| | Description             | | Status    | |   | Labels  [x] bug [ ] feature   |
| +-------------------------+ | Priority  | |   | [Create issue] [Cancel]       |
| | Comments (2)            | | Assignee  | |   +-------------------------------+
| |  MM  text...            | | Labels    | |
| |  [Add a comment] [Post] | | Dates     | |
| +-------------------------+ +-----------+ |
+-------------------------------------------+
```

Screenshots of the real day 1 screens are in `docs/screens/`.

## Look and feel

The idea: an issue tracker is a board of work in different states, so **status is the thing you should read first**.
Every issue carries a thick colored edge on its left side (blue open, amber in progress, green resolved, grey closed).
You can scan a whole list and see its state without reading a word. Everything else stays quiet.

| Token | Value | Used for |
|---|---|---|
| Navy | `#0f1b2e` | sidebar and login panel |
| Ink | `#172036` | text and headings |
| Paper | `#f4f6fa` | page background |
| Surface | `#ffffff` | panels and list rows |
| Primary blue | `#3355e0` | the main button, active tab, links and keyboard focus |
| Line | `#e1e6ee` | thin borders |

- **Headings:** Bricolage Grotesque. **Body text:** Atkinson Hyperlegible (a font designed to be very easy to read).
- Priority is shown as 1 to 4 bars **plus the word**, so it never depends on color alone. Critical is red.
- All colors and sizes live in `src/styles/tokens.css`, so changing one value changes the whole app.
- Works on phones: below 760px wide, columns stack.

## Files

```
client/
  index.html              the single HTML page; React fills <div id="root">
  vite.config.js          dev server on port 5173, forwards /api to the backend on 3000
  src/main.jsx            starting point: loads fonts and styles, starts React
  src/App.jsx             which URL shows which page
  src/api/client.js       apiRequest() helper that sends the token (used from day 2)
  src/auth/               AuthContext (who is logged in) and RequireAuth (the login guard)
  src/constants.js        status and priority lists, same as the backend
  src/auth/permissions.js which buttons each role sees (same rules as accessPolicy.js)
  src/components/         small reusable pieces: top bar, status badge, priority bars, label chip
  src/pages/              one file per screen
  src/styles/             tokens.css (design values) and app.css (layout)
```

## What comes next

- **Day 2 (done):** real login (with a clear error for a wrong password), staying logged in after a page reload, a guard that
  sends you to login when you are signed out, log out, project picker, issue list with status/priority/search filters and
  pages of 10, issue detail with its comments.
- **Day 3 (done):** create, edit and delete issues, posting and deleting comments, buttons shown only to people
  allowed to use them, the backend's validation messages shown on the form, and `README.md`.
- **Deploy (done):** MongoDB Atlas, backend and frontend on Render.
- **Redesign (done):** a project-tool layout. A dark sidebar lists your projects; each project has Board, List and
  Members tabs. The Board turns the status edge into whole columns (drag a card to change status), avatars get a
  steady color per person, and every issue gets a short key such as WEB-3F2A (project key + end of its id).
  The login page shows a still picture of the board, so people see what the app is before they log in.
  Sign up and a manager-only Members page complete the flow from a new account to working on a project.

## Day 2: how login works (in simple steps)

1. You type e-mail and password; `AuthContext` sends them to `POST /api/auth/login`.
2. The backend answers with `{ user, token }`. We save the token in `localStorage` and keep the user in React state.
3. Every later request sends `Authorization: Bearer <token>` (see `src/api/client.js`).
4. When you reload the page, `AuthContext` finds the saved token and asks `GET /api/auth/me` who you are.
5. `RequireAuth` wraps every page except login: no user means it redirects you to `/login`.
6. Log out calls `POST /api/auth/logout` (the backend revokes the token) and deletes it from `localStorage`.

The list filters live in the URL (`/issues?project=...&status=open&page=2`), so Back and copied links keep them.

## Polish (after feedback)

One confident blue on a deep navy sidebar, quiet grey-blue surfaces, and status colors used only where they carry meaning
(column tops, the status dot, the issue edge). Cards show just title, labels, key and priority; people appear as names, not circles.
