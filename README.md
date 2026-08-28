[![Open in Visual Studio Code](https://classroom.github.com/assets/open-in-vscode-2e0aaae1b6195c2367325f4f02e2d04e9abb55f0b24a779b69b11b9e10269abc.svg)](https://classroom.github.com/online_ide?assignment_repo_id=24325027&assignment_repo_type=AssignmentRepo)

# News Aggregator API

A secure REST API for creating a personalized news feed with Node.js, Express,
bcrypt, JSON Web Tokens, and the NewsAPI HTTP API. Users can sign up, log in,
manage their interests, and retrieve recent articles matching those interests.

## Features

- Password hashing with the bcrypt-compatible `bcryptjs` implementation
- One-hour JWT access tokens and protected routes
- Validated signup, login, and preference payloads
- Personalized NewsAPI queries using the user's saved interests
- Five-minute in-memory cache to reduce external API usage
- Consistent JSON errors and graceful provider failures
- Automated Airtribe and extended Supertest coverage

User records and cached news are intentionally stored in memory, so they reset
whenever the process restarts.

## Requirements

- Node.js 18 or newer
- npm
- A free [NewsAPI](https://newsapi.org/) key for live articles

## Setup

```bash
git clone https://github.com/airtribe-projects/news-aggregator-api-praveen202105.git
cd news-aggregator-api-praveen202105
npm install
cp .env.example .env
```

Set a long random `JWT_SECRET` and your `NEWS_API_KEY` in `.env`, then start the
server:

```bash
npm start
```

The API listens on `http://localhost:3000` by default.

### Environment variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `PORT` | No | `3000` | HTTP server port |
| `JWT_SECRET` | Production | Development fallback | JWT signature secret |
| `JWT_EXPIRES_IN` | No | `1h` | Access-token lifetime |
| `NEWS_API_KEY` | For live news | None | NewsAPI credential |
| `NEWS_CACHE_TTL_MS` | No | `300000` | News cache lifetime |
| `NEWS_API_TIMEOUT_MS` | No | `5000` | External request timeout |

When `NEWS_API_KEY` is absent, authenticated news requests return an empty feed
and an explanatory message. This keeps local setup and automated tests
deterministic without pretending that live articles were retrieved.

## API endpoints

| Method | Endpoint | Authentication | Description |
| --- | --- | --- | --- |
| `GET` | `/` | No | API welcome response |
| `POST` | `/users/signup` | No | Create an account |
| `POST` | `/users/login` | No | Receive a JWT |
| `GET` | `/users/preferences` | Bearer token | Read saved interests |
| `PUT` | `/users/preferences` | Bearer token | Replace saved interests |
| `GET` | `/news` | Bearer token | Fetch personalized news |

### Sign up

```bash
curl -X POST http://localhost:3000/users/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Clark Kent",
    "email": "clark@superman.com",
    "password": "Krypt()n8",
    "preferences": ["technology", "movies"]
  }'
```

The name, valid email, password of 8–128 characters, and preferences array are
required. Preferences are trimmed, converted to lowercase, and deduplicated.

### Log in

```bash
curl -X POST http://localhost:3000/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "clark@superman.com",
    "password": "Krypt()n8"
  }'
```

Successful login returns:

```json
{
  "token": "<jwt>"
}
```

Use that value on every protected request:

```bash
curl http://localhost:3000/users/preferences \
  -H "Authorization: Bearer <jwt>"
```

### Update preferences

`PUT` replaces the full preference list. An empty array is valid and disables
personalized fetching until interests are added again.

```bash
curl -X PUT http://localhost:3000/users/preferences \
  -H "Authorization: Bearer <jwt>" \
  -H "Content-Type: application/json" \
  -d '{"preferences":["science","sports","technology"]}'
```

### Get personalized news

```bash
curl http://localhost:3000/news \
  -H "Authorization: Bearer <jwt>"
```

The server queries NewsAPI's `/v2/everything` endpoint directly, combines the
saved preferences with `OR`, requests English articles ordered by publication
time, normalizes the response, and caches it by preference set.

## Errors

- `400 Bad Request`: invalid JSON or validation failure
- `401 Unauthorized`: missing, malformed, invalid, or expired token
- `404 Not Found`: unknown route
- `502 Bad Gateway`: external provider failure
- `500 Internal Server Error`: unexpected server failure

Errors use a consistent shape:

```json
{
  "error": "Token is invalid or expired"
}
```

## Tests

```bash
npm test
```

The news-service tests use a mocked HTTP provider and never consume the free
NewsAPI quota.
