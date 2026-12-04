# Findly API

## Requirements

- Node.js 20 or newer
- MySQL 8.0 or newer

## Database setup

1. Open MySQL Workbench (or the MySQL command-line client) and run `database/schema.sql`. It creates the `findly` database, user/session tables, and the minimal report tables used for live dashboard totals.
2. Copy `.env.example` to `.env` and set your MySQL username/password and a random `JWT_SECRET` of at least 32 characters. Keep `.env` private.
3. Optionally set `ADMIN_REGISTRATION_KEY` to a long, private invitation key. Admin registration is disabled unless this is configured.

Generate a JWT secret from PowerShell with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

The lost item, found item, match, and claim tables only provide real database-backed dashboard totals and recent activity. Their create/manage workflows are intentionally not included.

## Run locally

In one terminal:

```powershell
cd backend
npm install
npm run dev
```

In another terminal:

```powershell
cd frontend
npm run dev
```

The React app is served at `http://localhost:5173`; the API listens on `http://localhost:4000`. Set `VITE_API_URL` in `frontend/.env` if the API is hosted elsewhere. To create an admin account, select Administrator during registration and enter the configured invitation key.
