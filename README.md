# UniResolve - integrated (frontend + backend + AI)

```
 Browser (React, :5173)  --->  Backend (FastAPI, :8000)  --->  AI service (FastAPI, :9000)  --->  Gemini
        frontend/                 backend/  + SQLite/MySQL          ai/                       (falls back to rules)
```

* The **frontend never talks to the AI directly**. It calls `POST /api/v1/ai/analyze` on the backend,
  which calls the AI service, converts the answer to the shape the UI expects and falls back to the
  built-in keyword router if the AI service is down (`engineUsed: "rules-fallback"`).
* Auth is JWT (bearer token). Roles: `student`, `officer` (one department), `admin`.

## Run locally (Windows PowerShell) - three terminals

**1. AI service** (port 9000 - the backend owns 8000)
```powershell
cd ai
py -m venv .venv ; .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
# ai\.env must contain GEMINI_API_KEY (without it the AI service just uses its rule engine)
uvicorn app.main:app --port 9000 --reload
```

**2. Backend** (port 8000, local SQLite by default)
```powershell
cd backend
py -m venv .venv ; .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python scripts/seed_demo.py          # creates the demo logins below (local/dev only)
python -m uvicorn app.main:app --reload --port 8000
```

**3. Frontend** (port 5173)
```powershell
cd frontend
npm install
npm run dev
```
Open http://localhost:5173

## Demo accounts (after `seed_demo.py`)
| Role | Email | Password |
| --- | --- | --- |
| Student | student@uniresolve.edu | student123 |
| Academic officer | academic@uniresolve.edu | academic123 |
| Examination officer | exam@uniresolve.edu | exam123 |
| Welfare officer | welfare@uniresolve.edu | welfare123 |
| Admin | admin@uniresolve.edu | admin123 |

Departments in the database are `ACADEMIC`, `EXAM`, `WELFARE`. (The AI service says `EXAMINATION`;
the backend maps it to `EXAM`.)

## Configuration
| File | Key | Purpose |
| --- | --- | --- |
| `backend/.env` | `DATABASE_URL` | `sqlite:///./uniresolve_dev.db` for local work |
| | `AI_AGENT_URL` | `http://127.0.0.1:9000`; empty = skip the AI service, use rules only |
| | `AI_MODE` | `auto` (Gemini, then rules) / `gemini` / `rules` - sent to the AI service |
| | `CORS_ORIGINS` | add your deployed frontend origin here |
| `frontend/.env` | `VITE_API_URL` | backend base URL incl. `/api/v1` |
| `ai/.env` | `GEMINI_API_KEY`, `GEMINI_MODEL` | Gemini access |

`backend/.env.railway` is your original backend `.env` (Railway MySQL) kept untouched. Do **not** run
`create_all` or `seed_demo.py` against the shared Railway database until its real `schema.sql` has been
compared with `backend/app/models.py` (see `backend/SCHEMA_STATUS.txt`). Never commit any `.env`; the
Railway password and Gemini key were inside the zips you shared, so consider rotating them.

## What was changed to integrate
**Backend**: `services/ai_client.py` (new: call AI, map schema, fallback), `routers/ai.py`, config
(`AI_MODE`, timeout), officer notifications for new requests / clarification replies, default 7-day due
date, `GET /department/officers` (for Assign), real overdue / monthly-trend / status-breakdown numbers in
`/admin/stats`, per-department approved information (`sharedInformationByDept`), `scripts/seed_demo.py`,
`tests/test_ai_client.py`.
**Frontend**: new `services/api.ts` + `services/mappers.ts`; `authService`, `aiService`, `caseService`,
`deptService`, `adminService`, `notificationService` now call the API instead of localStorage mocks;
`AIRouting.tsx` sends exactly the information the student left ticked for each department.
**AI service**: unchanged.

## Verified vs not verified
Verified in a sandbox: AI tests (57 pass), backend tests (6 pass, with the pinned `requirements.txt`),
frontend `tsc -b` + `vite build`, and a scripted end-to-end run over HTTP (login for all 5 roles -> AI
analyse -> submit -> officer acknowledge / internal note / clarify / assign / resolve -> student answers /
confirms -> admin stats, activity, deactivate account) plus the AI-down fallback.
**Not verified**: the UI in a real browser (no browser in the sandbox), the real Gemini call (no internet
to Google from the sandbox - only the AI service's rule engine ran), and anything against the Railway MySQL.

## Known gaps
* **File attachments are not wired in the UI** - the backend `/attachments` endpoint exists, but the
  upload controls (NewConcern, clarification reply) still only set a flag.
* `NewConcern` (quick submit) routes to every department the AI suggests without the review step; the
  guided flow `/new-concern-ai` has the review/consent step.
* The guided flow's 7 canned scenarios are still defined in `frontend/src/data/scenarios.ts`; their
  answers are now turned into one message for the AI.
* `AdminRouting` page is still a static, display-only mock (not backed by the API).
* `frontend/scripts/smoke*.mjs` were written against the old mock services and were not re-run.
* Password reset sends no e-mail (backend placeholder); the "overdue" / "avg resolution days" numbers
  per department are only partly computed.
