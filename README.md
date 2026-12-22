# Issue and Task Tracking System

REST API for tracking issues in projects, built with **Node.js + Express** and **MongoDB (Mongoose)**.
Web Programming final assignment, variant B.

**Features:** registration / login / logout (JWT), three roles (Member, Project Manager, Administrator),
role- and ownership-based authorization, CRUD for projects, issues, comments and labels, search and filtering,
input validation, Swagger API docs and an automated test suite.

## Architecture in one picture

`Route → middleware (authenticate, requireRole, validate) → Controller → Service → Repository → Mongoose model → MongoDB`

Dependencies are wired in `src/container.js` (dependency injection). Design pattern: **Service layer + Repository**.

## Prerequisites

| Tool | Version | Check |
|---|---|---|
| Node.js | 20 or newer | `node -v` |
| npm | 9+ | `npm -v` |
| Git | any | `git --version` |
| MongoDB | 6+ (local, Docker or MongoDB Atlas) | see below |

Easiest way to run MongoDB locally is Docker:

```bash
docker run -d --name mongo-dev -p 27017:27017 -v mongo-data:/data/db mongo:7 --replSet rs0
sleep 5
docker exec mongo-dev mongosh --quiet --eval "rs.initiate({ _id: 'rs0', members: [{ _id: 0, host: 'localhost:27017' }] })"
docker start mongo-dev      # after a reboot
```

`--replSet` and `rs.initiate` (run once) make it a one-node replica set, which MongoDB needs for **transactions**:
deleting a project, issue, label or user, or removing a member, changes several collections, and either everything is saved or nothing is.
Atlas is already a replica set. On a standalone MongoDB the app still works, but these operations run without a transaction.

With **MongoDB Atlas**: create a free cluster, add a database user, allow your IP and put the connection string in `MONGODB_URI`.

## Installation

```bash
git clone https://github.com/nanbont/issue-tracker-api.git
cd issue-tracker-api
npm install
cp .env.example .env
```

## Environment configuration

Edit `.env` (never commit it, it is in `.gitignore`):

| Variable | Meaning | Example |
|---|---|---|
| `PORT` | HTTP port | `3000` |
| `MONGODB_URI` | Database used by the app | `mongodb://127.0.0.1:27017/issue_tracker` |
| `MONGODB_URI_TEST` | Separate database for tests (**it is wiped!**) | `mongodb://127.0.0.1:27017/issue_tracker_test` |
| `JWT_SECRET` | Long random secret for signing tokens | generate with the command below |
| `JWT_EXPIRES_IN` | Token lifetime | `2h` |
| `BCRYPT_ROUNDS` | Password hashing cost | `12` |

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Database setup, migrations and sample data

MongoDB is schemaless, so there are no SQL migrations. The "schema creation" step creates the collections and
indexes (unique e-mail, unique project key, unique label name per project, ...) declared in `src/models/`:

```bash
npm run db:indexes     # creates collections and indexes (safe to repeat)
npm run seed           # OPTIONAL: wipes the database and inserts demo data
```

Demo accounts created by the seed (password for all: `Password123`):

| E-mail | Role |
|---|---|
| nanbon@example.com | Administrator |
| adonai@example.com | Project Manager (owns project WEB) |
| leila@example.com | Project Manager (owns project MOB) |
| sanjay@example.com, luca@example.com | Members of WEB |
| matteo@example.com | Member of WEB and MOB |
| giuseppe@example.com, leo@example.com | Members of MOB |

## Start

```bash
npm run dev     # development server with auto-restart (nodemon)
npm start       # production style start
```

Open http://localhost:3000 (landing page), http://localhost:3000/api/docs (Swagger UI) or http://localhost:3000/api/health.
The server refuses to start (with a clear message) if MongoDB cannot be reached.

## Tests

```bash
npm test                                   # whole suite
npm test -- tests/unit/accessPolicy.test.js   # one file only
```

Tests need a running MongoDB; they use only the test database (`issue_tracker_test`).

| Folder | Type | What |
|---|---|---|
| `tests/integration/` | Integration (Jest + Supertest, real DB) | auth, users, projects, issues, comments, security, transactions |
| `tests/unit/` | Unit (no DB) | accessPolicy, AuthService with fake repositories |

## User roles

| Role | Can do |
|---|---|
| **Member** | register/login, see projects they belong to, report issues, comment, edit/delete own issues and comments, filter issues |
| **Project Manager** | everything a member can, plus create projects, manage members and labels of **own** projects, assign issues, change status and priority, moderate comments |
| **Administrator** | manage all users (roles, delete) and all projects |

Self-registration always creates a Member; only an administrator can promote users.

## Example usage

```bash
# login as Sanjay and keep the token
TOKEN=$(curl -s -X POST localhost:3000/api/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"sanjay@example.com","password":"Password123"}' | node -pe "JSON.parse(require('fs').readFileSync(0)).token")

curl -s localhost:3000/api/projects -H "Authorization: Bearer $TOKEN"
curl -s "localhost:3000/api/issues?status=open&label=bug&assignee=me" -H "Authorization: Bearer $TOKEN"
```

Scripted demonstration (about 25 requests with success and error cases) while the server runs:

```bash
npm run seed
node scripts/demo.js
```

## Main endpoints

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/register`, `/login`, `/logout` · GET `/api/auth/me` | |
| GET/POST | `/api/projects` | list mine / create (manager, admin) |
| GET/PATCH/DELETE | `/api/projects/:id` | owner manager or admin to change |
| POST/DELETE | `/api/projects/:id/members[/:userId]` | team management |
| GET/POST | `/api/projects/:projectId/labels` · PATCH/DELETE `/api/labels/:id` | |
| GET | `/api/issues` | filters: `status, priority, label, assignee, project, q, sort, page, limit` |
| GET/POST | `/api/projects/:projectId/issues` | relationship endpoint |
| GET/PATCH/PUT/DELETE | `/api/issues/:id` | `PATCH` changes only the fields sent, `PUT` replaces the whole issue |
| POST/DELETE | `/api/issues/:id/attachments[/:attachmentId]` | attachment metadata only |
| GET/POST | `/api/issues/:issueId/comments` · PATCH/DELETE `/api/comments/:id` | |
| GET/PATCH/DELETE | `/api/users[/:id]` | admin (list/get also project manager) |

Full reference with schemas and status codes: `/api/docs` (source: `src/docs/openapi.yaml`).

## Project structure

```
src/
  app.js, server.js, container.js     app factory, entry point, dependency injection
  config/        env.js, db.js        environment + MongoDB connection
  models/        Mongoose schemas
  repositories/  all database queries
  services/      business rules and authorization (accessPolicy.js)
  controllers/   HTTP to service translation
  routes/        URL -> middleware -> controller
  middleware/    auth, validate, errorHandler
  validators/    Joi schemas
  docs/          openapi.yaml
scripts/         seed.js, sync-indexes.js, demo.js
tests/           unit/ and integration/ (Jest + Supertest)
public/          static landing page (express.static)
```

## Static files and attachments

`public/` is served by `express.static` without authentication, so only harmless files go there.
Issue attachments are stored as **metadata only** (filename, url, mimeType, size) embedded in the issue document; real file upload is an extension.

## Security summary

bcrypt password hashes · JWT with revocation on logout · Joi validation with unknown fields stripped ·
`express-mongo-sanitize` + typed validation against NoSQL injection · HTML tags stripped from free text, normal `<` and `>` kept (XSS) ·
Helmet headers · rate limiting on login/register · secrets only in `.env` (git-ignored) · access control checked in the service layer.

## Git workflow

Small, meaningful commits on `main`; new features on their own branch (`feature/static-page`, `feature/api-docs`, `feature/demo-script`), merged into `main` when finished and tested.

## Troubleshooting

* `connect ECONNREFUSED 127.0.0.1:27017`: MongoDB is not running (`docker start mongo-dev`) or `MONGODB_URI` is wrong.
* `Missing required environment variable JWT_SECRET`: you did not create `.env`.
* `EADDRINUSE :3000`: another server is already running on port 3000; stop it with Ctrl + C.
* Atlas: check the IP allow-list and that the password in the URI is URL-encoded.

## Authors

| Name | GitHub |
|---|---|
| Nanbon | [nanbont](https://github.com/nanbont) |
| Adonai | [donnie2444](https://github.com/donnie2444) |