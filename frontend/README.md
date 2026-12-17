# OneBridge

UniResolve is a React + TypeScript frontend for student concerns, department request
workflows, and platform administration. It talks to the UniResolve FastAPI backend
(`VITE_API_URL`, default `http://127.0.0.1:8000/api/v1`); the backend calls the AI service.

## Requirements

- Node.js 18 or newer
- npm

## Run locally

```powershell
npm install
npm run dev
```

Create a production build with `npm run build`, or serve the generated build with
`npm run preview`.

## Demo accounts

Created by `python scripts/seed_demo.py` in the backend. Use the demo buttons on the sign-in page, or:

| Workspace | Email | Password |
| --- | --- | --- |
| Student | `student@uniresolve.edu` | `student123` |
| Academic Department | `academic@uniresolve.edu` | `academic123` |
| Examination Cell | `exam@uniresolve.edu` | `exam123` |
| Student Welfare Department | `welfare@uniresolve.edu` | `welfare123` |
| Administrator | `admin@uniresolve.edu` | `admin123` |

## API layer

All server access goes through `src/services/` (`api.ts` = fetch wrapper + bearer token,
`mappers.ts` = backend JSON -> `src/types.ts`). Authorization is enforced by the backend;
client-side route guards are navigation aids only. Only the in-progress AI conversation
draft and the remembered e-mail are kept in browser storage. `src/data/aiMockResults.ts`,
`mockData.ts` and `deptMockData.ts` are no longer used by the services.
