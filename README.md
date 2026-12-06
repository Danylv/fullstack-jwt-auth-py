# Fullstack JWT Auth: FastAPI + PostgreSQL + React

Backend: FastAPI, SQLAlchemy 2.0, PostgreSQL, PyJWT, bcrypt.
Frontend: React 18 + TypeScript + Vite + Axios + MobX.

## How it works

| Method | Path | Description |
|---|---|---|
| POST | `/api/registration` | creates a user, sends an activation link, returns `{accessToken, user}` |
| POST | `/api/login` | logs in, returns `{accessToken, user}` |
| POST | `/api/logout` | deletes the refresh token and the cookie |
| GET | `/api/activate/{link}` | activates the account and redirects to the client |
| GET | `/api/refresh` | issues a new access token based on the refresh cookie |
| GET | `/api/users` | list of users, requires `Authorization: Bearer <accessToken>` |
| GET | `/api/users/me` | current user (extra endpoint) |

Errors always use the format `{"message": "...", "errors": [...]}`.

- The refresh token (30 days) is stored in the httpOnly cookie `refreshToken`; only its sha256 hash is stored in the DB.
- The client keeps the access token (30 min) in memory only and sends it in the `Authorization` header.
- On a 401, the axios interceptor calls `GET /api/refresh` and retries the original request.
- After a page reload, `store.checkAuth()` restores the session via the refresh cookie.
- If SMTP is not configured, the activation link is printed to the backend console.


## Running on Windows or Linux (command-line)

### 1. Database

Create the database (pgAdmin or psql):

```sql
CREATE DATABASE jwt_auth;
```

Tables are created automatically when the backend starts.

### 2. Backend

```command-line
cd backend
python -m venv .venv
source venv/bin/acivate
pip install -r requirements.txt
# then edit .env (DB password, secrets)
uvicorn app.main:app --reload
```

API: http://localhost:8000, Swagger: http://localhost:8000/docs

### 3. Frontend

```command-line
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

## Project structure

```
backend/app/
  main.py           application, CORS, table creation
  config.py         settings from .env
  database.py       engine, sessions
  models.py         User, RefreshToken
  schemas.py        Pydantic schemas
  security.py       bcrypt, JWT creation and verification
  deps.py           get_current_user (Bearer token check)
  email_service.py  activation email
  errors.py         error format {message, errors}
  routers/auth.py   registration, login, logout, refresh, activate
  routers/users.py  protected routes
frontend/src/
  index.tsx                Context + MobX Store
  App.tsx                  login screen / authorized user screen
  http/index.ts            axios + interceptors with automatic token refresh
  store/store.ts           MobX: login, registration, logout, checkAuth
  services/                AuthService, UserService
  models/                  IUser, AuthResponse
  components/LoginForm.tsx
  components/ResendActivationButton
```

## For production usage

Enable HTTPS and `COOKIE_SECURE=true`