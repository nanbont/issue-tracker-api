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

On day 1 the screens use **fake sample data** (`src/data/sampleData.js`), so the backend does not even need to be running yet.
The fake data has exactly the same field names as our Mongoose models, so on day 2 we only swap where the data comes from.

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
| Ink | `#1c2541` | top bar, text, borders of buttons |
| Paper | `#eef2f6` | page background |
| Surface | `#ffffff` | panels and list rows |
| Marker | `#f5c518` | the main button on each screen and the keyboard focus ring (like a highlighter) |
| Line | `#c9d2de` | thin borders |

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
  src/data/sampleData.js  fake data for day 1
  src/components/         small reusable pieces: top bar, status badge, priority bars, label chip
  src/pages/              one file per screen
  src/styles/             tokens.css (design values) and app.css (layout)
```

## What comes next

- **Day 2:** real login, project picker, issue list with filters and paging, issue detail, all from the API.
- **Day 3:** create, edit and delete issues, comments, log out, error and empty messages, README.
