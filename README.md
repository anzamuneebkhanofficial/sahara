# Sahara Humanitarian Case Platform

Sahara is a three-role humanitarian platform:

- **Volunteers** submit evidence-based cases and manage their own submissions.
- **Organizations** review verified active cases, save relevant cases for coordination, edit their public profile, and receive administrative approval.
- **Administrators** review cases and organizations, verify users and organizations, resolve reports, and inspect audit activity.

Public visitors can search public cases and verified organizations without logging in.

## Project structure

```text
.
├── frontend/       Next.js website and role dashboards
├── backend/        Express API and authentication
├── database/       MySQL schema and migrations
├── README.md
└── .gitignore
```

## Technology

- Frontend: Next.js 16, React, Tailwind CSS, Swiper
- Backend: Node.js, Express, MySQL2
- Database: MySQL 8
- Authentication: JWT and bcrypt
- Media: Cloudinary

## Setup

### 1. Create the database

Open MySQL Workbench, open `database/schema.sql`, and execute it. Then open `database/migration_02.sql` and execute it for existing databases.

The schema creates the `sahara_db` database and its application tables.

### 2. Configure the backend

Copy `backend/.env.example` to `backend/.env`, then set local values:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=sahara_db
```

Also set a strong `JWT_SECRET`, `JWT_REFRESH_SECRET`, administrator credentials, and Cloudinary credentials.

Install and start the backend:

```powershell
cd backend
npm install
npm run dev
```

The API runs at `http://localhost:5000`. `/health` confirms API availability.

### 3. Configure the frontend

Copy `frontend/.env.example` to `frontend/.env.local` if needed. The default API URL is:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Install and start the frontend:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

## Main workflows

### Volunteers

1. Register or log in.
2. Report a case with text, location, media, needs, and beneficiary information.
3. Track case status from the volunteer dashboard.
4. Edit or delete owned cases.

### Organizations

1. Register and wait for administrator verification.
2. Review active verified cases.
3. Filter cases by category.
4. Save cases for the organization response team.
5. Update organization contact and public profile information.

### Administrators

1. Log in through `/auth/admin/login`.
2. Review pending cases and reports.
3. Approve, publish, request information for, or reject cases.
4. Approve, suspend, or revoke organization and volunteer verification.
5. Inspect audit activity.

## Public and protected data

- Public statistics, public case feeds, and verified organization listings require no login.
- Pending organizations and unverified volunteers are excluded from public listings.
- Beneficiary CNIC, private phone numbers, case documents, and internal notes are restricted to administrators.
- Public API responses omit private organization and volunteer contact fields.

## API behavior

The backend logs server failures with a request ID and returns a structured JSON error:

```json
{
  "success": false,
  "message": "Human-readable explanation",
  "error": {
    "code": "ERROR_CODE",
    "requestId": "request-identifier"
  }
}
```

The backend refuses to start if MySQL is unavailable.

## Git setup

Environment files, dependencies, build output, uploads, logs, and editor files are ignored. Never commit `.env`, `.env.local`, database credentials, Cloudinary secrets, JWT secrets, or administrator password hashes.

```powershell
git init
git add .
git status
git commit -m "Initial Sahara platform"
git branch -M main
git remote add origin <your-github-repository-url>
git push -u origin main
```
