# EnggBot

EnggBot brings the React frontend and FastAPI backend together in one repository. It includes ATS resume analysis, job search, an AI chatbot, an AI mock interviewer, and account sign-in.

## Project layout

- `frontend/` — React, Vite, and Tailwind application
- `backend/` — FastAPI services, including authentication and AI integrations
- `render.yaml` — starter Render Blueprint for the frontend and API

## Run locally

1. Copy `backend/.env.example` to `backend/.env` and add your Gemini and RapidAPI keys.
2. In a terminal, install and run the API:

   ```powershell
   cd backend
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   uvicorn app.main:app --reload
   ```

3. In a second terminal, install and run the website:

   ```powershell
   cd frontend
   npm ci
   npm run dev
   ```

The frontend uses `http://127.0.0.1:8000` by default. Set `VITE_API_URL` in `frontend/.env` when the API uses a different address.

## Deploy on Render

The included Blueprint describes a free static site and a free Python web service. Import this repository in Render and deploy the Blueprint. Free web services can sleep while idle, so the first request may take about a minute.

Set these variables in the Render dashboard; never commit their real values:

- API service: `GEMINI_API_KEY`, `RAPID_API_KEY`, `DATABASE_URL`, and `CORS_ORIGINS`
- Frontend static site: `VITE_API_URL` set to the deployed API URL, including `https://`

For persistent accounts, set `DATABASE_URL` to a PostgreSQL database that supports your chosen retention needs. Without it, the API uses local SQLite, which is suitable for development but is lost when a free Render service restarts or redeploys. Render's free Postgres database currently expires after 30 days; use an external PostgreSQL provider with a suitable free plan for longer-lived account data. The Gemini and RapidAPI keys are needed for their respective AI and job search integrations.

After deployment, check the API at `/` and use the static site URL for the website.

## Configuration

Environment variable names and blank examples are in `backend/.env.example` and `frontend/.env.example`. Local secrets, SQLite databases, uploaded résumés, build output, and installed dependencies are excluded from Git.
