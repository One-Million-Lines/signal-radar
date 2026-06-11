# Security Policy

## Supported scope

Security updates are handled on a best-effort basis for the current public branch.

## Reporting a vulnerability

Please do **not** disclose sensitive issues in a public issue.

Use the maintainer contact route listed in `public.md` and include the affected code path, impact, and reproduction steps.

## Security notes

- Keep root and backend `.env` files private.
- Rotate any Mongo, Reddit, JWT, or LLM credentials if they were ever exposed.
- Review `backend/setup_database.py` before using the seeded user outside local development.
- Preview routes are UI demos and should not be treated as access control.
