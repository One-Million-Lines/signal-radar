# SignalRadar

## Project Name

SignalRadar (`signal-radar`)

## What it does

SignalRadar is a full-stack app for discovering high-intent Reddit conversations about a product. Users can sign in, define projects, manage search signals, run collection jobs, and review scored opportunities with suggested positioning angles.

## Why it exists

The project turns product positioning and audience knowledge into a repeatable conversation discovery workflow, instead of manually searching communities one thread at a time.

## Features

- Email + password sign-in flow with challenge-based login and JWT auth
- Project CRUD for product descriptions, target users, problems, and subreddits
- Manual signal management plus AI-generated signal suggestions
- Background runs that fetch Reddit posts and comments
- LLM-assisted relevance classification and suggested angles
- Opportunity scoring, filtering, grouping, and status updates
- Run history with saved stats and error states
- Preview-only frontend routes for non-authenticated UI demos
- MongoDB-backed persistence and index/bootstrap script

## How it works

1. The frontend talks to the backend using `VITE_API_BASE`.
2. A signed-in user creates a project and defines product context plus target subreddits.
3. The project uses manual or AI-generated signals as search phrases.
4. A run fetches matching Reddit posts and comments through PRAW.
5. Each item is classified for relevance and intent, scored from 0 to 10, and stored as an opportunity.
6. The feed lets users review and mark opportunities as relevant, ignored, saved, or replied.

Important runtime behavior:

- manual signal management works without an LLM key
- AI signal generation needs `OPENAI_APIKEY`
- Reddit collection runs need valid `REDDIT_CLIENT_ID` and `REDDIT_CLIENT_SECRET`

## Tech stack

- React 19 + TypeScript + Vite
- Tailwind CSS + shadcn/ui
- TanStack Query
- FastAPI
- PyMongo
- PRAW
- LiteLLM
- `python-jose` + `bcrypt`

## Project structure

```text
signal-radar/
├── src/
│   ├── components/      # authenticated UI and preview UI
│   ├── contexts/        # auth and theme state
│   ├── pages/           # dashboard, project detail, feed, login
│   ├── services/        # API client
│   └── types/           # frontend domain types
├── backend/
│   ├── api_*.py         # FastAPI route modules
│   ├── tools/reddit/    # Reddit fetcher
│   ├── signal_logic.py  # scoring and run execution
│   ├── setup_database.py
│   └── _ops/pip/        # backend requirements
└── .env.example         # combined frontend/backend reference config
```

## Getting started

### Frontend

```bash
npm ci --include=dev
npm run dev
```

The Vite dev server runs on `http://localhost:5312`.

### Backend

```bash
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/_ops/pip/requirements.txt
cp .env.example .env
cd backend
../backend/.venv/bin/python setup_database.py
../backend/.venv/bin/python main.py
```

The backend defaults to `http://localhost:5212`.

`setup_database.py` creates indexes and seeds an initial admin user. Review that file and change the seed credentials before using the project outside local development.

## Configuration

The backend code reads a project-root `.env` file. The included `.env.example` covers the frontend API base plus the backend settings required by the current code.

Important variables:

- `VITE_API_BASE` — frontend API base URL
- `json_MONGO_CONN1` — Mongo connection details
- `JWT_SECRET` — JWT signing secret
- `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`, `REDDIT_USER_AGENT` — Reddit API access
- `OPENAI_APIKEY` — required for AI signal generation
- `PERMANENT_STORAGE`, `PERMANENT_DB` — persistence mode and database name

## Usage

1. Sign in.
2. Create a project with product details and target subreddits.
3. Add signals manually or generate them with AI.
4. Start a run.
5. Review opportunities in the feed and update their status.
6. Use preview routes if you only want to inspect the demo UI.

## Development

Frontend scripts:

- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run preview`

Backend notes:

- entrypoint: `backend/main.py`
- setup script: `backend/setup_database.py`
- no committed automated backend test suite was found in this project

## Roadmap

- Add automated backend tests
- Improve auth hardening and user management
- Expand source connectors beyond Reddit
- Add richer review workflows around saved opportunities

## Contributing

Contributions are welcome. See `CONTRIBUTING.md`.

## License

MIT. See `LICENSE`.
