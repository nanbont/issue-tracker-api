# Issue Tracker API

A REST API for tracking issues and tasks in team projects, built with Node.js, Express and MongoDB.

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933)
![Express](https://img.shields.io/badge/Express-4-000000)
![MongoDB](https://img.shields.io/badge/MongoDB-7-47A248)
![Jest](https://img.shields.io/badge/tested%20with-Jest-C21325)

Teams create projects, report issues, assign them, discuss them in comments and follow them from `open` to `closed`. What each person can see and change depends on their role and on the projects they belong to.

**[Try the API online](https://issue-tracker-api-8025.onrender.com/api/docs)** · **[Read the implementation manual (PDF)](docs/Implementation-Manual.pdf)**

## Features

- **Accounts:** registration, login and logout with JSON Web Tokens (JWT)
- **Access control:** three roles, combined with project membership and ownership checks
- **Issue tracking:** projects, issues, comments, labels and attachment metadata
- **Search:** filter issues by status, priority, label, assignee, project or text, with sorting and pagination
- **Data safety:** deletes that touch several collections run in one MongoDB transaction
- **Documentation:** interactive API reference with Swagger UI
- **Tests:** unit tests, and integration tests against a real database

## Contents

[Architecture](#architecture) · [Data model](#data-model) · [Getting started](#getting-started) · [Tests](#tests) · [User roles](#user-roles) · [Example usage](#example-usage) · [API documentation](#api-documentation) · [API overview](#api-overview) · [Security](#security) · [Project structure](#project-structure) · [Git workflow](#git-workflow) · [Troubleshooting](#troubleshooting) · [Authors](#authors) · [License](#license)

## Architecture

Each layer has one job and only talks to the next one.

```mermaid
flowchart LR
    Client --> Routes --> Middleware --> Controllers --> Services --> Repositories --> MongoDB[(MongoDB)]
```

- **Routes and middleware** match the URL, check the login token and validate the input.
- **Controllers** turn HTTP requests into service calls and results into responses.
- **Services** apply the business rules and permissions.
- **Repositories** run all database queries through the Mongoose models.

The main design pattern is **Service Layer + Repository**: business rules stay separate from database code. `src/container.js` connects the parts through dependency injection, so unit tests can replace a repository with a fake one.

## Data model

```mermaid
erDiagram
    USER ||--o{ PROJECT : owns
    USER }o--o{ PROJECT : "is member of"
    PROJECT ||--o{ ISSUE : contains
    PROJECT ||--o{ LABEL : defines
    USER ||--o{ ISSUE : reports
    USER |o--o{ ISSUE : "is assigned to"
    ISSUE }o--o{ LABEL : "is tagged with"
    ISSUE ||--o{ COMMENT : has
    USER ||--o{ COMMENT : writes
    ISSUE ||--o{ ATTACHMENT : embeds
```

- **Referenced:** users, projects, issues, comments and labels have their own collections, because they are shared, queried separately or can grow without a limit.
- **Embedded:** attachment metadata is stored inside its issue, because it is small, limited to 20 entries and always read with it.

The diagram with all fields is in [`docs/diagrams/er.mmd`](docs/diagrams/er.mmd).

## Getting started

### Prerequisites

| Tool | Version |
|---|---|
| [Node.js](https://nodejs.org) (includes npm) | 20.19 or newer |
| [Git](https://git-scm.com) | any recent version |
| [Docker](https://www.docker.com), or a [MongoDB Atlas](https://www.mongodb.com/atlas) cluster | any recent version |

The commands below are for a Linux, macOS or WSL terminal.

### 1. Install

```bash
git clone https://github.com/nanbont/issue-tracker-api.git
cd issue-tracker-api
npm install
```

### 2. Configure the environment

```bash
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

The second command prints a random secret. Copy it into `.env` as the value of `JWT_SECRET`. The other defaults work for local development.

| Variable | Purpose | Default |
|---|---|---|
| `NODE_ENV` | Application mode | `development` |
| `PORT` | HTTP port | `3000` |
| `MONGODB_URI` | Application database | `mongodb://127.0.0.1:27017/issue_tracker` |
| `MONGODB_URI_TEST` | Test database, **erased by every test run** | `mongodb://127.0.0.1:27017/issue_tracker_test` |
| `JWT_SECRET` | Key that signs the login tokens. In production it must be random and have at least 32 characters | required |
| `JWT_EXPIRES_IN` | Token lifetime | `2h` |
| `BCRYPT_ROUNDS` | Password hashing cost | `12` |
| `CORS_ORIGIN` | Websites that may call the API from a browser, separated by commas | empty, which allows all |
| `TRUST_PROXY` | Number of proxies in front of the API, so that the login limit counts each visitor separately | `0` |

`.env` is ignored by Git and must never be committed.

### 3. Start MongoDB

Run this once:

```bash
docker run -d --name mongo-dev -p 27017:27017 -v mongo-data:/data/db mongo:7 --replSet rs0
sleep 5
docker exec mongo-dev mongosh --quiet --eval "rs.initiate({ _id: 'rs0', members: [{ _id: 0, host: 'localhost:27017' }] })"
```

After a reboot, `docker start mongo-dev` is enough.

This creates a replica set with one node, which MongoDB needs for transactions. Atlas clusters are already replica sets: put your connection string in `MONGODB_URI` and skip this step. On a standalone MongoDB the API still works, but without transactions.

### 4. Prepare the database

```bash
npm run db:indexes
npm run seed
```

- `db:indexes` creates the collections and indexes from the Mongoose schemas. It takes the place of migrations and is safe to repeat.
- `seed` loads sample data and is optional. **It first erases all data in the database set in `MONGODB_URI`.**

Every sample account uses the password `Password123`:

| Email | Role | Projects |
|---|---|---|
| `nanbon@example.com` | Administrator | all |
| `adonai@example.com` | Project Manager | owns WEB |
| `leila@example.com` | Project Manager | owns MOB |
| `sanjay@example.com`, `luca@example.com` | Member | WEB |
| `matteo@example.com` | Member | WEB and MOB |
| `giuseppe@example.com`, `leo@example.com` | Member | MOB |

### 5. Start the server

```bash
npm run dev
```

This restarts the server when the code changes. Use `npm start` to run it without automatic restarts.

| Address | Content |
|---|---|
| http://localhost:3000 | Landing page |
| http://localhost:3000/api/docs | Interactive API documentation |
| http://localhost:3000/api/health | Health check |

## Tests

```bash
npm test
npm test -- tests/integration/issues.test.js
```

The first command runs the whole suite and the second runs one file. MongoDB must be running. `npm run lint` checks the code style with ESLint.

| Folder | What it covers |
|---|---|
| `tests/integration/` | HTTP requests against a real database: authentication, users, projects, issues, comments, security and transactions |
| `tests/unit/` | Access rules, authentication service, HTML cleaning and search escaping, without a database |

## User roles

| Role | Permissions |
|---|---|
| **Member** | View their projects, report issues, comment, and edit or delete their own issues and comments |
| **Project Manager** | Also create projects and look up users. In the projects they own: manage members and labels, assign issues, change status and priority, and delete any issue or comment |
| **Administrator** | Manage all users and all projects |

New accounts are always Members. Only an administrator can change a role.

- **Projects always have a manager:** a user who owns projects cannot be deleted or changed to Member. Transfer the project first with `PATCH /projects/:id` and the new `owner`.
- **Deleting a user** removes their name, email and password and closes the account. Their issues and comments stay and show "Deleted user".

## Example usage

With the server running and the sample data loaded, log in as a member and keep the token:

```bash
TOKEN=$(curl -s -X POST localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"sanjay@example.com","password":"Password123"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0)).token")
```

Find open bugs:

```bash
curl -s "localhost:3000/api/issues?status=open&label=bug" -H "Authorization: Bearer $TOKEN"
```

Report an issue in the first project:

```bash
PROJECT=$(curl -s localhost:3000/api/projects -H "Authorization: Bearer $TOKEN" \
  | node -pe "JSON.parse(require('fs').readFileSync(0)).data[0]._id")

curl -s -X POST "localhost:3000/api/projects/$PROJECT/issues" \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"title":"Search page is slow","description":"Takes 8 seconds to load"}'
```

Members cannot create projects, so this request is refused:

```bash
curl -s -X POST localhost:3000/api/projects \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"New project","key":"NEW"}'
```

```json
{"status":"error","message":"This action requires one of the roles: project_manager, admin"}
```

For a longer tour with successful and refused requests, run `node scripts/demo.js`.

## API documentation

The API is documented with OpenAPI and can be tried in the browser with Swagger UI.

**[Open the live Swagger UI](https://issue-tracker-api-8025.onrender.com/api/docs)** (the free server sleeps when unused, so the first visit can take about a minute)

1. Open `POST /auth/login`, click **Try it out** and send a sample account:

   ```json
   { "email": "sanjay@example.com", "password": "Password123" }
   ```

2. Copy the `token` from the response, click **Authorize** at the top of the page and paste it.
3. Try any other request, for example `GET /issues`.

When the project runs locally, the same page is at http://localhost:3000/api/docs.

![Swagger UI with the list of endpoints](docs/images/swagger-overview.png)

Searching for open bugs that contain the word "login":

![GET /issues with the filters filled in](docs/images/swagger-request.jpg)

The response with the matching issue:

![Response with status 200 and the matching issue](docs/images/swagger-response.jpg)

## API overview

All paths start with `/api`. Every endpoint in this table except register and login needs the header `Authorization: Bearer <token>`.

| Resource | Method | Path |
|---|---|---|
| Auth | `POST` | `/auth/register`, `/auth/login`, `/auth/logout` |
| | `GET` | `/auth/me` |
| Projects | `GET` `POST` | `/projects` |
| | `GET` `PATCH` `DELETE` | `/projects/:id` |
| Members | `POST` | `/projects/:id/members` |
| | `DELETE` | `/projects/:id/members/:userId` |
| Labels | `GET` `POST` | `/projects/:projectId/labels` |
| | `PATCH` `DELETE` | `/labels/:id` |
| Issues | `GET` | `/issues` |
| | `GET` `POST` | `/projects/:projectId/issues` |
| | `GET` `PUT` `PATCH` `DELETE` | `/issues/:id` |
| Attachments | `POST` | `/issues/:id/attachments` |
| | `DELETE` | `/issues/:id/attachments/:attachmentId` |
| Comments | `GET` `POST` | `/issues/:issueId/comments` |
| | `PATCH` `DELETE` | `/comments/:id` |
| Users | `GET` | `/users` |
| | `GET` `PATCH` `DELETE` | `/users/:id` |

- **Issue filters:** `status`, `priority`, `label`, `assignee` (a user id, `me` or `unassigned`), `project`, `q`, `sort`, `page` and `limit`.
- **`PATCH` or `PUT`:** `PATCH` changes only the fields you send. `PUT` replaces the editable fields, and those left out return to their defaults. If the user may not set status, priority and assignee, `PUT` leaves those three unchanged.
- **Errors:** all errors use the same JSON format with a clear message, and validation errors also list the invalid fields. The main status codes are 400, 401, 403, 404, 409 and 429.

The full reference is in [Swagger UI](#api-documentation), generated from [`src/docs/openapi.yaml`](src/docs/openapi.yaml).

## Security

| Risk | Protection |
|---|---|
| Stolen passwords | Only bcrypt hashes are stored, and they are never returned by the API |
| Password guessing | Login and registration are rate limited |
| Reuse of a token after logout | Logout revokes the token on the server |
| Broken access control | Role, membership and ownership are checked on the server |
| NoSQL injection | Joi validates input, and MongoDB operators are removed from requests |
| Cross-site scripting (XSS) | HTML tags are removed from text, and Helmet sets secure headers |
| Unsafe file uploads | The API accepts no files, only metadata such as name and URL |
| Leaked secrets | Secrets are read from `.env`, which Git ignores. In production the API refuses to start with the example secret |

## Project structure

```text
src/
├── config/         environment and database connection
├── controllers/    HTTP requests and responses
├── docs/           OpenAPI specification
├── middleware/     authentication, validation, error handling
├── models/         Mongoose schemas
├── repositories/   database queries
├── routes/         endpoints
├── services/       business rules and permissions
├── utils/          shared helpers, including transactions
├── validators/     Joi schemas
├── app.js          Express application
├── container.js    dependency injection
└── server.js       entry point
docs/               manual, data model diagram and screenshots
public/             static landing page
scripts/            indexes, sample data and demo
tests/              unit and integration tests
```

## Git workflow

`main` always holds the working version. Larger changes are made on their own branch, named by type (`feature/`, `fix/` or `refactor/`), tested, and then merged into `main`, usually through a pull request. Commits are small and describe one change each.

## Troubleshooting

| Message | Solution |
|---|---|
| `connect ECONNREFUSED 127.0.0.1:27017` | MongoDB is not running. Run `docker start mongo-dev` |
| `Missing required environment variable JWT_SECRET` | Create `.env` as shown in step 2 |
| `JWT_SECRET must be a random value` | The example or a short secret is used in production. Create one as shown in step 2 |
| `EADDRINUSE` | Port 3000 is in use. Stop the other program or change `PORT` |
| Cannot connect to Atlas | Allow your IP address in Atlas and URL-encode the password in the connection string |

## Authors

- **Nanbon Tadele Alemu**: [nanbont](https://github.com/nanbont)
- **Adonay Samson Gebrewold**: [Donnie2444](https://github.com/Donnie2444)

Created as the final project for the Web Programming course.

## License

Released under the [MIT License](LICENSE).
