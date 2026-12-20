# Issue Tracker

An issue and task tracking system, built for the Web Programming final assignment (Variant B).
Teams create projects, report issues inside them, label and comment on them, and a project
manager assigns the work and moves it through `open`, `in_progress`, `resolved` and `closed`.

The core of the project is a REST API written in **Node.js + Express** with **MongoDB** (Mongoose).
On the `frontend` branch there is also a **React** client in `client/` that uses the same API.

- Live app: https://issue-tracker-api-1-248b.onrender.com
- Live API: https://issue-tracker-api-8025.onrender.com/api/health
- API docs (Swagger UI): https://issue-tracker-api-8025.onrender.com/api/docs

> Both run on Render's free plan, which puts the service to sleep when nobody uses it.
> The first request after a while can take up to a minute. After that it is fast.

![Board view](client/docs/screens/board.png)

## Contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Prerequisites](#prerequisites)
4. [Installation](#installation)
5. [Environment configuration](#environment-configuration)
6. [Database setup, indexes and sample data](#database-setup-indexes-and-sample-data)
7. [Running the application](#running-the-application)
8. [Running the tests](#running-the-tests)
9. [User roles and permissions](#user-roles-and-permissions)
10. [Example usage](#example-usage)
11. [API reference](#api-reference)
12. [Architecture](#architecture)
13. [Data model](#data-model)
14. [Security](#security)
15. [Frontend](#frontend)
16. [Project structure](#project-structure)
17. [Git workflow](#git-workflow)
18. [Deployment](#deployment)
19. [Troubleshooting](#troubleshooting)
20. [Authors and license](#authors-and-license)

## Features

- Registration, login and logout with JSON Web Tokens. Logout really invalidates the token.
- Three roles: **Member**, **Project Manager** and **Administrator**, plus ownership rules
  (the manager who owns a project, the reporter of an issue, the author of a comment).
- Full CRUD for projects, issues, comments and labels, and user management for administrators.
- Filtering issues by status, priority, label (name or id) and assignee (`me`, `unassigned` or a user id),
  free-text search in title and description, sorting and pagination.
- Input validation with Joi on every request. Errors come back as JSON with the right status code
  and a list of the fields that are wrong.
- Data stored in MongoDB, with references between collections and one embedded sub-document (attachments).
- 62 automated tests (Jest + Supertest) against a real test database.
- OpenAPI 3 documentation served with Swagger UI.
- A React frontend with a board you can drag cards on, a filterable list, issue pages and a members page.

## Tech stack

| Part | Used |
|---|---|
| Runtime | Node.js 20+ |
| Web framework | Express 4 |
| Database | MongoDB 7, Mongoose 8 (ODM) |
| Validation | Joi |
| Auth | jsonwebtoken (JWT), bcryptjs |
| Security middleware | helmet, cors, express-mongo-sanitize, express-rate-limit |
| Docs | OpenAPI 3 (`src/docs/openapi.yaml`), swagger-ui-express |
| Tests | Jest, Supertest |
| Frontend | React 19, React Router 7, Vite |
| Hosting | Render (API and static site), MongoDB Atlas |

## Prerequisites

- **Node.js 20 or newer** and npm (`node -v` to check). The frontend tooling (Vite) needs 20.19+.
- **Git**
- **MongoDB 7**, in one of these forms:
  - installed locally and listening on `mongodb://127.0.0.1:27017`, or
  - in Docker: `docker run -d --name mongo-dev -p 27017:27017 mongo:7`, or
  - a free MongoDB Atlas cluster (use its connection string as `MONGODB_URI`).

We developed on Windows with WSL (Ubuntu). On WSL the Docker option was the least trouble.

## Installation

```bash
git clone https://github.com/nanbont/issue-tracker-api.git
cd issue-tracker-api
git checkout frontend          # only needed for the React client; the API is the same on main
npm install
cp .env.example .env
```

Then open `.env` and set a real `JWT_SECRET` (see the next section).

## Environment configuration

All settings come from environment variables, read once in `src/config/env.js`.
`.env` is in `.gitignore`, so secrets never end up in the repository. `.env.example` is the template.

| Variable | Example | Meaning |
|---|---|---|
| `NODE_ENV` | `development` | `development`, `test` or `production` |
| `PORT` | `3000` | Port the API listens on |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/issue_tracker` | Main database |
| `MONGODB_URI_TEST` | `mongodb://127.0.0.1:27017/issue_tracker_test` | Used only by the tests. It is wiped between tests |
| `JWT_SECRET` | long random string | Signs the tokens. **Required**: the server refuses to start without it |
| `JWT_EXPIRES_IN` | `2h` | How long a token is valid |
| `BCRYPT_ROUNDS` | `12` | Cost factor for password hashing |

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Database setup, indexes and sample data

MongoDB creates databases and collections on first use, so there is no SQL-style migration step.
The schema lives in the Mongoose models in `src/models/`. Two scripts prepare the database:

```bash
npm run db:indexes   # creates every collection and syncs its indexes (our "migration")
npm run seed         # deletes old data and loads the sample data below
```

`db:indexes` matters for the unique rules (one e-mail per user, one key per project,
one label name per project), because those are enforced by MongoDB indexes.
The seed script refuses to run when `NODE_ENV=production`.

**Sample data** (every account has the password `Password123`):

| E-mail | Role | Notes |
|---|---|---|
| `nanbon@example.com` | Administrator | sees and manages everything |
| `adonai@example.com` | Project Manager | owns **Website Redesign** (key `WEB`) |
| `leila@example.com` | Project Manager | owns **Mobile App** (key `MOB`) |
| `sanjay@example.com` | Member | in WEB |
| `matteo@example.com` | Member | in WEB and MOB |
| `luca@example.com` | Member | in WEB |
| `giuseppe@example.com`, `leo@example.com` | Member | in MOB |

The seed also creates 4 labels, 8 issues across every status and priority, 4 comments and one
attachment, so each feature can be shown right away.

## Running the application

```bash
npm run dev      # with nodemon, restarts on file changes
# or
npm start        # plain node, as in production
```

The console prints `MongoDB connected` and `API listening on http://localhost:3000`.

| URL | What it is |
|---|---|
| http://localhost:3000/ | Static landing page (`public/index.html`) |
| http://localhost:3000/api/health | Health check |
| http://localhost:3000/api/docs | Swagger UI |
| http://localhost:3000/api/openapi.json | The OpenAPI document as JSON |

To start the React client as well, see [Frontend](#frontend).

## Running the tests

The tests need MongoDB running (they use `MONGODB_URI_TEST`, never the main database).

```bash
npm test
```

Result on the current code:

```
Test Suites: 8 passed, 8 total
Tests:       62 passed, 62 total
```

| What the assignment asks for | Where it is tested |
|---|---|
| Valid creation | `issues.test.js` "a member reports an issue (201)", `projects.test.js`, `comments.test.js` |
| Invalid input | "rejects invalid input (400)" in issues, projects, auth and comments |
| Retrieval | "retrieves one issue and the issue list of a project", "retrieves a single project" |
| Update | "manager assigns an issue, changes priority and status (200)", "the owner updates a project" |
| Deletion | "the reporter deletes own issue (204)", "delete cascades to issues, comments and labels" |
| Authentication | `auth.test.js`: register, login, wrong password, `/me` without a token, logout |
| Forbidden operation | "a member cannot create a project (403)", "a member cannot list users (403)" and more |

There are also unit tests (`tests/unit/`) for the access rules and for `AuthService` with fake
repositories, and a security suite (`security.test.js`) for injection, XSS, mass assignment,
tampered tokens and password storage.

## User roles and permissions

Everyone who signs up is a **member**. Only an administrator can promote someone.

| Action | Member | Project Manager | Administrator |
|---|---|---|---|
| Register, log in, log out | yes | yes | yes |
| See projects | only the ones they are in | only the ones they are in | all |
| Create a project | no | yes (becomes the owner) | yes |
| Edit or delete a project, manage members and labels | no | only projects they own | yes |
| Report an issue, comment | in their projects | in their projects | yes |
| Edit or delete an issue | only issues they reported | issues in projects they own | yes |
| Set status, priority or assignee | no | in projects they own | yes |
| Edit a comment | own only | own only | own only |
| Delete a comment | own only | own, or any in projects they own | yes |
| List users, change roles, delete users | no | list only | yes |

Two details worth knowing:

- A user who is not in a project gets **404**, not 403, so they cannot even find out the project exists.
- The rules live in one file, `src/services/accessPolicy.js`, and the services call it.

## Example usage

With the server running and the sample data loaded:

```bash
# 1. Log in and keep the token
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"adonai@example.com","password":"Password123"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0)).token")

# 2. My projects
curl -s http://localhost:3000/api/projects -H "Authorization: Bearer $TOKEN"

# 3. Open critical issues in one project (use an _id from step 2)
curl -s "http://localhost:3000/api/projects/<projectId>/issues?status=open&priority=critical" \
  -H "Authorization: Bearer $TOKEN"

# 4. Report an issue
curl -s -X POST http://localhost:3000/api/projects/<projectId>/issues \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"title":"Footer links are broken","description":"All three links give 404"}'

# 5. Assign it and start work (project manager only)
curl -s -X PATCH http://localhost:3000/api/issues/<issueId> \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"assignee":"<userId>","status":"in_progress","priority":"high"}'

# 6. Log out (the same token now gets 401)
curl -s -X POST http://localhost:3000/api/auth/logout -H "Authorization: Bearer $TOKEN"
```

An invalid request shows the error format:

```http
POST /api/projects/<projectId>/issues
{"title":"ab","priority":"urgent"}

400 Bad Request
{
  "status": "error",
  "message": "Validation failed",
  "details": [
    { "field": "title", "message": "'title' length must be at least 3 characters long" },
    { "field": "priority", "message": "'priority' must be one of [low, medium, high, critical]" }
  ]
}
```

Swagger UI at `/api/docs` does the same thing from the browser: press **Authorize** and paste the token.

There is also a scripted demonstration, about 25 requests with success and error cases, that runs
against the server while it is up:

```bash
npm run seed
node scripts/demo.js
```

## API reference

Every endpoint starts with `/api`. All of them except register, login and the public ones need
`Authorization: Bearer <token>`. The full description with request bodies is in
[`src/docs/openapi.yaml`](src/docs/openapi.yaml) and at `/api/docs`.

**Responses.** Success: `{ "data": ..., "meta": { "page", "limit", "total", "pages" } }` (`meta` on lists only).
Error: `{ "status": "error", "message": "...", "details": [...] }`. Login and register return `{ "user", "token" }`.

**Status codes.** 200 OK, 201 Created, 204 No Content (delete), 400 invalid input, 401 not logged in,
403 not allowed, 404 not found or not visible, 409 duplicate, 413 body too large, 429 too many login attempts.

### Auth

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/auth/register` | anyone | Create an account (always `member`) |
| POST | `/auth/login` | anyone | Get a token |
| POST | `/auth/logout` | logged in | Revoke the current token |
| GET | `/auth/me` | logged in | The current user |

### Projects, members and labels

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `/projects` | logged in | My projects (admin: all), `?q=` search, pages |
| POST | `/projects` | PM, admin | Create a project |
| GET | `/projects/:id` | project member | One project with owner and members |
| PATCH | `/projects/:id` | owner PM, admin | Rename or change the description |
| DELETE | `/projects/:id` | owner PM, admin | Delete, together with its issues, comments and labels |
| POST | `/projects/:id/members` | owner PM, admin | Add a member `{ "userId" }` |
| DELETE | `/projects/:id/members/:userId` | owner PM, admin | Remove a member (their issues become unassigned) |
| GET | `/projects/:projectId/labels` | project member | Labels of a project |
| POST | `/projects/:projectId/labels` | owner PM, admin | Create a label |
| PATCH | `/labels/:id` | owner PM, admin | Edit a label |
| DELETE | `/labels/:id` | owner PM, admin | Delete a label (removed from issues too) |

### Issues

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `/projects/:projectId/issues` | project member | Issues of one project, with filters |
| POST | `/projects/:projectId/issues` | project member | Report an issue |
| GET | `/issues` | logged in | Search across all my projects, with filters |
| GET | `/issues/:id` | project member | One issue (reporter, assignee, labels filled in) |
| PATCH / PUT | `/issues/:id` | reporter, owner PM, admin | Update (status, priority, assignee: manager only) |
| DELETE | `/issues/:id` | reporter, owner PM, admin | Delete, together with its comments |
| POST | `/issues/:id/attachments` | reporter, owner PM, admin | Add attachment metadata |
| DELETE | `/issues/:id/attachments/:attachmentId` | reporter, owner PM, admin | Remove an attachment |

Filters for both issue lists: `status`, `priority`, `label` (name or id), `assignee` (`me`, `unassigned` or an id),
`q` (text search), `sort` (`createdAt`, `-createdAt`, `updatedAt`, `-updatedAt`), `page`, `limit` (max 100).
`GET /issues` also accepts `project`.

### Comments

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `/issues/:issueId/comments` | project member | Comments, oldest first |
| POST | `/issues/:issueId/comments` | project member | Add a comment |
| PATCH | `/comments/:id` | author | Edit own comment |
| DELETE | `/comments/:id` | author, owner PM, admin | Delete a comment |

### Users (administration)

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `/users` | PM, admin | List users, `?role=` and `?q=` |
| GET | `/users/:id` | PM, admin | One user |
| PATCH | `/users/:id` | admin | Change name or role |
| DELETE | `/users/:id` | admin | Delete a user (not yourself, not the last admin, not a project owner) |

### Public

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Landing page |
| GET | `/api/health` | Health check |
| GET | `/api/docs` | Swagger UI |
| GET | `/api/openapi.json` | OpenAPI document |

## Architecture

The API is split into layers. Each layer only talks to the one below it.

```mermaid
flowchart TB
    C[Client<br/>React app, Swagger, curl] -->|HTTP + JSON| M
    subgraph Express app
      M[Global middleware<br/>helmet, cors, json, sanitize] --> R[Router<br/>src/routes]
      R --> A[authenticate / requireRole]
      A --> V[validate - Joi]
      V --> CT[Controller]
      CT --> S[Service<br/>business rules + accessPolicy]
      S --> RP[Repository]
    end
    RP --> MO[Mongoose model] --> DB[(MongoDB)]
    S -. throws AppError .-> E[errorHandler]
    E -->|JSON error| C
    CT -->|JSON data| C
```

A step-by-step version for one request (a member reporting an issue) is in
[`docs/diagrams/request-flow.mmd`](docs/diagrams/request-flow.mmd).

| Layer | Folder | Job |
|---|---|---|
| Routes | `src/routes/` | Map a method and URL to a chain of middleware and one controller method |
| Middleware | `src/middleware/` | Check the token and role, validate input, turn errors into JSON |
| Controllers | `src/controllers/` | Read the request, call one service method, send the response. No rules here |
| Services | `src/services/` | All business rules and permission checks |
| Repositories | `src/repositories/` | The only code that runs database queries |
| Models | `src/models/` | Mongoose schemas: fields, types, constraints, indexes |

This is close to MVC, where the "view" is the JSON response (and, on the `frontend` branch, the React app).

**Design patterns**

- **Repository**: `UserRepository`, `ProjectRepository`, `IssueRepository` and the others hide Mongoose
  behind plain methods like `findById` or `list`. Services never write a query.
- **Service Layer**: `IssueService`, `ProjectService` and the others hold every rule, so the same rule
  applies no matter which route calls it.
- **Dependency injection**: `src/container.js` creates every repository, service and controller once and
  passes each one what it needs through its constructor. That is why the unit tests can hand
  `AuthService` fake repositories and run without a database.
- **Factory functions**: the routes and the auth middleware are built by functions that receive the container.

## Data model

```mermaid
erDiagram
    USER ||--o{ PROJECT : owns
    USER }o--o{ PROJECT : "member of"
    PROJECT ||--o{ ISSUE : contains
    PROJECT ||--o{ LABEL : defines
    USER ||--o{ ISSUE : reports
    USER |o--o{ ISSUE : "assigned to"
    ISSUE }o--o{ LABEL : "tagged with"
    ISSUE ||--o{ COMMENT : has
    USER ||--o{ COMMENT : writes
    ISSUE ||--o{ ATTACHMENT : embeds
```

The diagram source with all fields is in [`docs/diagrams/er.mmd`](docs/diagrams/er.mmd).

| Collection | Key fields and constraints |
|---|---|
| `users` | `name` (2-80), `email` (unique, lowercase), `passwordHash` (bcrypt, never returned), `role` |
| `projects` | `name`, `key` (unique, e.g. `WEB`), `description`, `owner` -> User, `members` -> [User] |
| `issues` | `title` (3-150), `description`, `status`, `priority`, `project` -> Project, `reporter` -> User, `assignee` -> User or null, `labels` -> [Label], `attachments` (embedded) |
| `comments` | `issue` -> Issue, `author` -> User, `body` (1-2000) |
| `labels` | `name` (unique per project), `color` (hex), `project` -> Project |
| `revokedtokens` | `jti` (unique), `expiresAt`: tokens that were logged out |

Every document has `_id`, `createdAt` and `updatedAt`. There is also a compound index
`{ project, status, priority }` on issues, because that is how the board and the filters query them.

**Embedding or referencing?** We reference when the other document has its own life: a user exists
across many projects, a project can have thousands of issues, comments keep growing and are read
page by page, and labels are shared by many issues. Copying them into one another would mean updating
the same data in many places, and an issue with all its comments inside could grow past MongoDB's
16 MB document limit. We embed **attachments** inside the issue, because they are small, only exist
together with that issue, are always shown with it and should be deleted with it.

## Security

| Risk | What we do | Where |
|---|---|---|
| Stolen passwords | bcrypt with cost 12, hash never returned (`select: false` and `toJSON`) | `AuthService`, `models/User.js` |
| Guessing which e-mails exist | Same 401 message for wrong password and unknown e-mail, and a bcrypt compare even when the user does not exist | `AuthService.login` |
| Brute force | 30 attempts per 15 minutes on register and login | `routes/authRoutes.js` |
| NoSQL injection | `express-mongo-sanitize` removes `$` and `.` keys, Joi only accepts the expected types, search text is regex-escaped | `app.js`, `validators/`, services |
| Stored XSS | HTML tags are stripped from all free text before saving | `validators/common.js` |
| Mass assignment | Joi drops unknown fields, and `reporter`, `owner`, `author` and `role` are set by the server | `middleware/validate.js`, services |
| Broken access control | Every service checks roles and ownership through one policy file; outsiders get 404 | `services/accessPolicy.js` |
| Tokens that should be dead | Logout stores the token id (`jti`) as revoked; tokens of deleted users stop working | `AuthService.authenticate` |
| Secrets in Git | Settings only in `.env`, which is ignored; the server refuses to start without `JWT_SECRET` | `.gitignore`, `config/env.js` |
| Big or broken requests | 100 kB body limit, malformed JSON gives 400 instead of a crash | `app.js`, `errorHandler.js` |
| Missing headers | `helmet` sets the usual security headers | `app.js` |

CSRF does not apply in the usual way here: the token is sent in the `Authorization` header, not in a cookie,
so another site cannot make the browser send it.

**Static files.** `public/` is served by `express.static`, which only serves files inside that folder.
Issues can carry attachment **metadata** (file name, URL, type, size up to 10 MB) as an embedded list.
Real file uploads were optional in the assignment and are not implemented, so nothing a user sends is ever
written to the server's disk.

## Frontend

The `client/` folder is a React single-page app. It only uses the public API above, so the backend did not need
any change for it. More detail is in [`client/README.md`](client/README.md) and the design notes in
[`client/DESIGN.md`](client/DESIGN.md).

Run it next to the API:

```bash
# terminal 1, repository root
npm run dev

# terminal 2
cd client
npm install
npm run dev      # http://localhost:5173
```

Vite forwards every `/api` request to `http://localhost:3000`, so there is no CORS setup to do locally.
Log in as `adonai@example.com` and then as `sanjay@example.com` to see how the screens change with the role.

| Screen | What it does |
|---|---|
| Login / Sign up | Creates an account or logs in; the token is kept in `localStorage` |
| Board | One column per status. The project manager drags cards to change the status |
| List | Table with status, priority, assignee and text filters, sorting and pages |
| Issue page | Description, details, activity and comments. Managers change the status from here |
| Create / edit issue | Fields a member is not allowed to set are shown locked |
| Members | Everyone sees the team; the owner adds or removes people |
| New project | For project managers and administrators |

The buttons a user sees come from `client/src/auth/permissions.js`, which mirrors `accessPolicy.js`.
This is only for a cleaner screen: the API still checks every request on its own.

| List | Issue | Members |
|---|---|---|
| ![List](client/docs/screens/list.png) | ![Issue](client/docs/screens/detail.png) | ![Members](client/docs/screens/members.png) |

## Project structure

```
issue-tracker-api/
├── src/
│   ├── server.js            starts everything: connect to MongoDB, then listen
│   ├── app.js               builds the Express app and its middleware
│   ├── container.js         creates and wires repositories, services, controllers
│   ├── config/              env.js (settings), db.js (MongoDB connection)
│   ├── routes/              one file per resource, mounted under /api
│   ├── middleware/          auth.js, validate.js, errorHandler.js
│   ├── controllers/         thin HTTP handlers
│   ├── services/            business rules and accessPolicy.js
│   ├── repositories/        database access
│   ├── models/              Mongoose schemas and constants
│   ├── validators/          Joi schemas
│   ├── utils/               AppError, asyncHandler, pagination
│   └── docs/openapi.yaml    API documentation
├── scripts/
│   ├── seed.js              sample data
│   ├── sync-indexes.js      creates collections and indexes
│   └── demo.js              scripted demo requests
├── tests/
│   ├── integration/         API tests with Supertest
│   └── unit/                accessPolicy and AuthService
├── public/index.html        static landing page
├── docs/diagrams/           ER and request-flow diagrams (Mermaid)
├── client/                  React frontend (frontend branch)
├── .env.example
└── package.json
```

## Git workflow

- `main` holds the backend that was handed in.
- Features were built on their own branches and merged: `feature/static-page` (landing page),
  `feature/api-docs` (Swagger) and `feature/demo-script` (scripted demo).
- `frontend` holds the React client and the deployment settings. It stays separate from `main`
  until the frontend is approved as part of the assignment.
- Commits are small and describe one change each. `.env`, `node_modules/`, `coverage/` and `client/dist/`
  are ignored.

## Deployment

The live version uses three free services:

1. **MongoDB Atlas**: a free cluster. Its connection string is the `MONGODB_URI`. The sample data was loaded
   by running `npm run seed` on a laptop with that URI.
2. **Render web service** for the API: build `npm install`, start `npm start`, branch `frontend`,
   with `MONGODB_URI`, `JWT_SECRET` and `NODE_ENV=production` set in Render's environment settings.
3. **Render static site** for the React app: root directory `client`, build `npm install && npm run build`,
   publish directory `dist`, a rewrite from `/*` to `/index.html`, and `VITE_API_URL` set to the API's address
   (no `/api` and no slash at the end). Vite reads that value at build time, so after changing it you need
   **Clear build cache & deploy**.

## Troubleshooting

- `connect ECONNREFUSED 127.0.0.1:27017`: MongoDB is not running (`docker start mongo-dev`) or `MONGODB_URI` is wrong.
- `Missing required environment variable JWT_SECRET`: you did not create `.env`.
- `EADDRINUSE :3000`: another server is already running on port 3000. Stop it with Ctrl + C.
- Atlas: check the IP allow-list and that the password in the URI is URL-encoded.

## Authors and license

- Adonay Samson Gebrewold ([@Donnie2444](https://github.com/Donnie2444))
- Nanbon Tadele Alemu ([@nanbont](https://github.com/nanbont))

Web Programming course, final assignment, 2026.

Released under the [MIT License](LICENSE).
