# CrystalForge — Handoff / Resume Notes

If a new session or a different machine needs to finish this work, read this
file first, then run the commands in "Verify" and pick up "Remaining tasks".

## What this project is

CrystalForge AI: a FastAPI backend + React/Vite frontend that predicts
electrode voltage for metal-ion battery materials from a fixed dataset
(6,185 rows; Li, Mg, Ca, Zn, Y, Al only — **no sodium records**). Deployed on
Render (Docker, free plan, singapore). Repo: https://github.com/akhilramb/CrystalForge

## Constraints (do not violate)

- Do NOT push to GitHub or deploy. The owner deploys manually on Render.
- Do NOT fabricate sodium training data. Sodium = exploratory extrapolation only.
- Do NOT commit or print secrets (.env, API keys, service role key).
- Keep the existing UI/features; make targeted edits, not rewrites.
- Exclude `.git`, `node_modules`, `__pycache__`, `.venv`, `dist`, `test-results`,
  `.pytest_cache`, `.env` from any ZIP.

## Changes already completed in this branch

- `backend/routes/assistant.py`: Gemini key accepts `GEMINI_API_KEY` or
  `GOOGLE_API_KEY`; default model `gemini-3.1-flash-lite`; retry-on-404 fallback;
  invalid-key -> 503; clear messages.
- `backend/services/auth.py`: Supabase key falls back to `SUPABASE_ANON_KEY`.
- `backend/routes/predictions.py`: `Ion` literal now includes `"Na"`.
- `backend/services/discovery.py`: adds `note`; explains empty sodium results.
- `frontend/src/services/api.ts`: `ions` includes `Na`; `ionLabel` helper.
- `frontend/src/pages/Predict.tsx`: single form mode; Na notice; prefills from
  `?formula`, `?ion`, `?system`, `?sg`; removed catalog tab + advanced params.
- `frontend/src/pages/Discovery.tsx`: Na notice; removed space-group/max-cost
  inputs; renders `result.note`.
- `frontend/src/pages/Materials.tsx`, `MaterialDetails.tsx`: shared ion list;
  removed "Dataset-derived" labels; "Run prediction" passes formula/ion/system/sg.
- `frontend/src/pages/Auth.tsx`: robust OAuth start; `AuthCallback` no longer
  fails early (10s PKCE grace, reads URL/hash provider errors, records login).
- `render.yaml`: declares GEMINI/SUPABASE env vars (`sync: false`).
- `README.md`: OAuth provider callback URL, env aliases, sodium limitation.
- `frontend/e2e/workflows.spec.ts`: fixed strict-mode locator ambiguity.

## Verify everything

```powershell
# Backend
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pytest tests -q          # expect 23 passed, 1 skipped

# Frontend
npm --prefix frontend ci
npm --prefix frontend run build                          # expect tsc + vite OK

# E2E (venv python must be on PATH because config calls bare `python`)
$env:PATH = "$PWD\.venv\Scripts;" + $env:PATH
npx --prefix frontend playwright install chromium
npx --prefix frontend playwright test                    # expect 10 passed
```

## Remaining tasks

1. Produce the deliverable ZIP excluding the paths listed under Constraints.
2. Owner: push to GitHub, then deploy on Render.
3. Owner: set env vars in Render dashboard (see below) and configure Supabase
   + Google/GitHub OAuth (see README). OAuth cannot be verified without the
   owner's real Supabase project and provider credentials.

## Render environment variables (set in dashboard)

| Key | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Research Assistant (alias `GOOGLE_API_KEY`) |
| `GEMINI_MODEL` | optional, default `gemini-3.1-flash-lite` |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | browser auth (alias `SUPABASE_ANON_KEY`) |
| `SUPABASE_SERVICE_ROLE_KEY` | backend-only, account deletion |
| `MP_API_KEY` | Materials Project structures |

## Supabase / OAuth dashboard setup

- Authentication -> URL Configuration: Site URL = deployed origin; Redirect
  URLs include `https://<app>/auth/callback` and `https://<app>/verify-email`.
- Google Cloud OAuth client redirect URI:
  `https://<PROJECT_REF>.supabase.co/auth/v1/callback`.
- GitHub OAuth app callback URL: same Supabase callback URL.
- Enable Email + Google/GitHub providers in Supabase.

## Resume prompt for a fresh opencode session

Open opencode in this folder and paste:
"Read HANDOFF.md, run the Verify commands, then do the Remaining tasks.
Do not push or deploy."
