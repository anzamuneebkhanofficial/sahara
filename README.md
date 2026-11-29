# Sahara Humanitarian Case Platform

## Project purpose

Sahara is a humanitarian case-reporting and coordination platform. People often discover people in distress through social media, including videos and posts on TikTok, Facebook, Instagram, or other websites. Those posts may contain an image, a short video, a social link, or a written request for help.

The platform turns those reports into structured, reviewable humanitarian cases:

1. A volunteer registers, submits a case, and provides its location, story, evidence, supporting media, needs, and private beneficiary details.
2. An administrator reviews the submission and decides whether more information is needed, the case should be rejected, or the case can be verified and published.
3. Verified organizations can discover public cases relevant to their location or capacity, save them for their response team, and coordinate a humanitarian response.
4. Organizations and volunteers remain separate roles. Organization accounts must also pass administrator verification before they are listed publicly or counted as verified.

Sahara is not presented as a direct payment gateway in the current implementation. Organizations coordinate assistance through the platform; real donations, direct organizational contacts, identity checks, and fund transfers must follow approved humanitarian and legal procedures.

## User roles

### Volunteer

A volunteer reports a real-world need. A volunteer can:

- Register and log in.
- Submit cases with text, location, social evidence, images, and videos.
- Add itemized needs and a funding target.
- Provide private beneficiary and representative details.
- Review submitted cases and their administrator feedback.
- Edit or delete their own cases.

### Organization

A verified organization provides humanitarian or welfare support. An organization can:

- Register and wait for administrator approval.
- View active verified and published cases.
- Filter cases by humanitarian category.
- Save cases for internal coordination.
- Update its public organization profile.

Pending organizations are not shown in the public verified directory.

### Administrator

The administrator governs the platform. An administrator can:

- Review and publish cases.
- Request missing information or reject cases.
- Approve, suspend, or revoke organizations.
- Verify or revoke volunteers.
- Review public reports.
- Inspect audit activity.

## Public and private behavior

Public visitors can view:

- Platform totals and platform-wide counts.
- Published and verified case feeds.
- Verified organization profiles.
- Verified volunteer profiles.

Public responses do not expose private beneficiary data, CNIC numbers, private phone numbers, internal notes, identity documents, password hashes, or administrator-only details.

Pending organizations, unverified organizations, suspended organizations, private cases, and unverified volunteer profiles are not treated as public directory records.

## Technology stack

### Frontend

- Next.js 16 App Router
- React 19
- JavaScript and JSX
- Tailwind CSS
- Lucide icons
- Swiper for image and video carousel behavior
- React Hook Form, Yup, and Sonner for forms and feedback

The frontend is separated into public pages and role-specific dashboards. Public routes provide visitor-facing information, while dashboard routes remain inside role-specific navigation.

### Backend

- Node.js
- Express.js
- ES modules
- MySQL2 connection pooling
- JWT access and refresh tokens
- bcrypt password hashing
- Helmet and CORS middleware
- Multer for multipart media uploads
- Cloudinary for uploaded images and videos

The backend is organized into routes, controllers, query modules, middleware, services, and utilities. It verifies MySQL connectivity before listening and refuses to start when the database is unavailable.

### Database

- MySQL 8
- `sahara_db`
- InnoDB storage
- UTF-8 multi-byte text support
- UUID primary keys for application records
- Parameterized MySQL queries
- Foreign keys and cascading where they correctly represent the relationship

## Database design

The schema is in [database/schema.sql](database/schema.sql). Migration changes for existing installations are in [database/migration_02.sql](database/migration_02.sql).

The database separates public case information from private beneficiary information:

| Table | Purpose |
|---|---|
| `users` | Volunteer accounts, verification, account status, and submitted-case counts |
| `organizations` | Organization accounts and administrator verification status |
| `cases` | Public case records, location, review status, and fundraising totals |
| `case_media` | Public images and videos associated with cases |
| `case_private_data` | Beneficiary identity, private contacts, consent, and internal notes |
| `case_private_documents` | Restricted identity and verification documents |
| `case_needs` | Individual item or support costs |
| `case_updates` | Public progress updates for a case |
| `verification_records` | Administrator case-review decisions |
| `reports` | Public fraud or misuse reports |
| `audit_logs` | Authentication, registration, verification, review, and configuration activity |
| `refresh_tokens` | Refresh-token records with expiry and device metadata |

### Case lifecycle

The core case lifecycle is:

```text
DRAFT
  -> PENDING_REVIEW
  -> NEEDS_MORE_INFO
  -> VERIFIED
  -> PUBLISHED
  -> CLOSED

PENDING_REVIEW -> REJECTED
PUBLISHED or VERIFIED -> FLAGGED
```

Published or verified cases are public. Cases that are drafts, pending, returned for more information, rejected, or closed are not returned by public case listings.

### Database optimizations and best practices

The schema uses the following practices:

- **InnoDB:** protects relational integrity and supports transactions and foreign-key checks.
- **UTF-8MB4:** stores names and stories correctly for emoji and multi-language text.
- **UUID application identifiers:** avoids exposing database auto-increment values in public URLs.
- **Unique email constraints:** prevents duplicate volunteer and organization accounts.
- **ENUM status columns:** keeps account and case states controlled and readable.
- **Foreign keys:** links cases to volunteers, media and private records to cases, and reports to cases.
- **Restrictive volunteer deletion:** a volunteer cannot be deleted while an owned case would lose its relationship.
- **Cascade deletion for dependent data:** deleting a case removes related media, needs, updates, private records, reports, and verification records where a foreign key permits it.
- **Separate private case table:** sensitive CNIC and beneficiary contact data is isolated instead of included in public case queries.
- **Indexes on status, category, city, volunteer, published date, and account status:** improves filtering and public-directory queries.
- **One private record per case:** `uq_private_case_id` prevents duplicate beneficiary-private records.
- **Parameterized SQL:** query values are sent as parameters instead of concatenated SQL strings.
- **Connection pooling:** limits and reuses MySQL connections.
- **Connection health check:** prevents the API from listening before database connectivity is confirmed.
- **Decimal money fields:** `DECIMAL(12,2)` is used for funding targets and raised amounts instead of floating-point values.
- **Timestamps:** every principal table has creation and, where appropriate, update timestamps.
- **Audit trail:** registration and verification decisions are recorded with actor role, target, details, IP address, and timestamp.
- **Data separation for public counts:** public statistics use aggregate SQL queries instead of exposing individual account records.

`migration_02.sql` adds `full_address` to existing `cases` tables and expands source-video storage to `TEXT` so one case can retain multiple social-media links. It also adds `Food & Ration` to the supported case categories.

## Backend behavior

The backend uses:

- JWT role payloads for `ADMIN`, `VOLUNTEER`, and `ORGANIZATION`.
- bcrypt password verification.
- Dedicated admin login credentials from environment variables.
- Role middleware that rejects unauthorized resources.
- Transactional registration where organization or volunteer data and its audit event must be committed together.
- Transactional status changes for organization and volunteer verification.
- Duplicate-email and duplicate-record responses.
- Structured JSON errors with `message`, `error.code`, and `X-Request-Id`.
- Request and startup logging with database and stack context.
- Multer upload limits and Cloudinary image/video storage.

If port 5000 is occupied or MySQL is unavailable, the server reports a startup failure instead of remaining partially available.

## API overview

Major public endpoints:

- `GET /health`
- `GET /api/public/stats`
- `GET /api/cases`
- `GET /api/cases/:id`
- `GET /api/organizations`
- `GET /api/volunteers/:id`
- `POST /api/reports`

Major authentication endpoints:

- `POST /api/auth/volunteer/register`
- `POST /api/auth/volunteer/login`
- `POST /api/auth/organization/register`
- `POST /api/auth/organization/login`
- `POST /api/auth/admin/login`
- `GET /api/auth/me`

Protected endpoints are separated by role:

- Volunteers manage their own cases and profile.
- Organizations read verified cases, save cases, and update their organization profile.
- Administrators review cases, organizations, reports, volunteers, and audit logs.

API errors use a consistent shape:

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

## Local setup

### 1. Import the database

Open MySQL Workbench and execute [database/schema.sql](database/schema.sql). This creates `sahara_db` and all application tables.

For an existing database, execute [database/migration_02.sql](database/migration_02.sql). Back up the database before running migrations.

### 2. Configure the backend

Copy the template:

```powershell
Copy-Item backend\.env.example backend\.env
```

Set local values in `backend/.env`:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=sahara_db
```

Set:

- `JWT_SECRET`
- `JWT_REFRESH_SECRET`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD_HASH`
- Cloudinary cloud name, API key, and API secret

Install and start:

```powershell
cd backend
npm install
npm run dev
```

The API runs at `http://localhost:5000`. Check `http://localhost:5000/health`.

### 3. Configure the frontend

Copy the template if needed:

```powershell
Copy-Item frontend\.env.example frontend\.env.local
```

The default frontend API setting is:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Install and start:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

## Repository structure

```text
.
├── frontend/       Public pages and role dashboards
├── backend/        Express API and role logic
├── database/       MySQL schema and migrations
├── README.md       Setup and project documentation
└── .gitignore      Generated files and secret exclusions
```

## Git and secret handling

The repository ignores dependencies, Next.js build output, local environment files, logs, uploads, databases, certificates, editor directories, and generated files.

Never commit:

- `backend/.env`
- `frontend/.env.local`
- MySQL passwords
- JWT secrets
- Cloudinary API credentials
- Administrator password hashes
- Beneficiary records or private uploaded documents
- Database dumps containing real user data

Use `backend/.env.example` and `frontend/.env.example` templates for values that are safe to share.

## GitHub push

```powershell
git add .
git commit -m "Update Sahara platform"
git branch -M main
git remote add origin <your-github-repository-url>
git push -u origin main
```
