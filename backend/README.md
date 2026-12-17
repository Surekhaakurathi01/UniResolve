# UniResolve Backend (FastAPI)

This backend is a rebuilt implementation based on the uploaded UniResolve frontend source and the database handover spreadsheet.

## Stack
- FastAPI
- SQLAlchemy ORM
- PyMySQL for Railway MySQL
- SQLite for local development
- JWT access-token authentication
- Pydantic validation

## Important database compatibility limitation
The handover spreadsheet lists the 14 Railway table names but does **not** contain their column definitions, indexes, foreign keys, enum definitions, or exact SQL types. Therefore, the SQLAlchemy models in this package are a proposed implementation based on the frontend domain and the table names, **not a verified exact match for the already-created Railway schema**.

`Base.metadata.create_all()` creates missing tables but does not modify existing tables. Do not point this build at the shared Railway database until the actual schema.sql has been compared and a migration plan approved. It is safe to run locally with the included SQLite default.

The 14 domain tables implemented are:
users, departments, student_cases, case_concerns, department_requests, department_rules, request_concerns, request_consents, request_updates, notifications, attachments, audit_logs, ai_conversations, refresh_tokens.

## Setup on Windows PowerShell

```powershell
cd path\to\UniResolve-Backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `.env`:
- Keep SQLite for local testing.
- Set a strong random `SECRET_KEY`.
- For Railway, set `DATABASE_URL` privately to:
  `mysql+pymysql://onebridge_app:URL_ENCODED_PASSWORD@HOST:PORT/railway?charset=utf8mb4`
- Rotate any password previously exposed in a spreadsheet or chat.
- Never commit `.env`.

Run:
```powershell
python -m uvicorn app.main:app --reload
```
Open http://127.0.0.1:8000/docs

## Roles
- `student`: public self-registration only.
- `officer`: provisioned by an administrator; must be assigned to a department.
- `admin`: provisioned securely by an administrator/operator.

Public registration never accepts a role field, preventing privilege escalation. Create privileged accounts from a trusted local terminal after the API has initialized the database:

```powershell
python scripts/create_account.py --name "Platform Admin" --email admin@yourdomain.edu --password "Use-A-Long-Unique-Password" --role admin
python scripts/create_account.py --name "Department Officer" --email officer@yourdomain.edu --password "Use-A-Long-Unique-Password" --role officer --department-code ACADEMIC
```

Do not use the example passwords above as real credentials.

## API overview
All application endpoints use `/api/v1`.

### Authentication
- `POST /auth/register` JSON `{ "fullName":"Test Student", "email":"student@example.com", "password":"at-least-8-chars" }`
- `POST /auth/login` JSON `{ "email":"student@example.com", "password":"..." }`
- `GET /auth/me` Bearer token
- `POST /auth/logout` Bearer token (client discards access token)
- `POST /auth/forgot-password` placeholder; email delivery is not configured.

### AI analysis
- `POST /ai/analyze` Bearer student token; `{ "scenarioId":"general", "answers":{}, "originalConcern":"..." }`
- Calls the UniResolve AI service (`AI_AGENT_URL`, `POST /analyze`), maps its response to the frontend `AIAnalysisResult` shape (department `EXAMINATION` -> `EXAM`, confidence 0-1 -> 0-100) and falls back to the built-in keyword router (`engineUsed: "rules-fallback"`) if the AI service is unset, unreachable or returns an error.

### Student cases
- `POST /cases` body `{ "analysis": <result from /ai/analyze>, "approvedDeptCodes":["ACADEMIC"] }`
- `GET /cases`
- `GET /cases/{case_number}`
- `POST /cases/{case_number}/requests/{request_id}/clarification-answer`
- `POST /cases/{case_number}/requests/{request_id}/confirm-resolution` body `{ "confirmed": true }`

### Department officer
- `GET /department/requests`
- `GET /department/requests/{request_id}`
- `PATCH /department/requests/{request_id}/status` body `{ "status":"IN_PROGRESS", "remark":"..." }`
- `POST /department/requests/{request_id}/clarifications` body `{ "question":"Please provide..." }`
- `POST /department/requests/{request_id}/remarks` body `{ "remark":"...", "isInternal":false }`
- `POST /department/requests/{request_id}/assign` body `{ "officerId": 123 }`

### Attachments
- `POST /attachments` multipart form with `file` and either `caseNumber` or `requestId` (PDF/JPEG/PNG, max 10 MB)
- `GET /attachments/{id}` (access-controlled download)

Files are stored locally by default. For Railway deployments use a persistent volume or object storage; ephemeral container storage is not durable.

### Notifications
- `GET /notifications`
- `GET /notifications/unread-count`
- `PATCH /notifications/{id}/read`
- `POST /notifications/read-all`

### Admin
- `GET /admin/stats`
- `GET /admin/accounts`
- `PATCH /admin/accounts/{user_id}/status` body `{ "status":"inactive" }`
- `GET /admin/activity`

### Department directory
- `GET /departments`

## Frontend integration
The frontend in `../frontend` now calls this API (see `src/services/`). Demo accounts for local use: `python scripts/seed_demo.py`.

The API uses camelCase response fields to align with the TypeScript interfaces. Send the access token as:
`Authorization: Bearer <access_token>`

## Known remaining integrations
- File uploads are implemented with local disk storage and access checks. For a deployed Railway environment, configure persistent storage or object storage before relying on uploaded files.
- Email verification and password-reset email delivery need SMTP/provider configuration.
- Officer/admin provisioning is intentionally not public and needs an admin bootstrap workflow.
- Refresh-token rotation is not exposed yet; `refresh_tokens` table is reserved for that integration.
- Admin analytics endpoint provides basic counts; frontend may need field mapping for its richer chart DTOs.
- Existing Railway database compatibility is unverified until `schema.sql` is received.
