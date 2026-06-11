# Contributing

Thanks for your interest in SignalRadar.

## Local setup

Frontend:

```bash
npm install
npm run dev
```

Backend:

```bash
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/_ops/pip/requirements.txt
cp .env.example .env
cd backend
../backend/.venv/bin/python setup_database.py
../backend/.venv/bin/python main.py
```

## Validation

Before opening a PR, please run:

```bash
npm run build
npm run lint
```

If you change backend behavior, include manual test notes because no committed backend test suite is currently available.

## Guidelines

- Keep README and `.env.example` aligned with real config.
- Do not commit `.env`, `.env.production`, Mongo credentials, API keys, or seeded local secrets.
- Document any changes to auth, scoring logic, or Reddit fetch behavior.
- If you change the seed/bootstrap flow, update `setup_database.py` notes in the README.

## Pull requests

Please include:

- what changed
- why it changed
- how you tested it
- screenshots for visible UI updates

## Coordination

See `public.md` for the public collaboration note.
