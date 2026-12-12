# Early Warning System

A demo-ready advisor dashboard with a React/Vite client and an Express API. Student data lives in server memory and resets to the original demo state whenever the dashboard is loaded or the API restarts; no database setup is needed. The demo state is shared across visitors, so reloading the dashboard resets changes for everyone.

## Requirements

- Node.js 18 or newer
- npm

## Run locally

From the project root:

```powershell
npm.cmd install
npm.cmd install --prefix client
npm.cmd install --prefix server
npm.cmd run dev
```

Open the Vite URL printed in the terminal (normally http://localhost:5173). The API runs at http://localhost:4000. To run either part separately, use `npm.cmd run dev:client` or `npm.cmd run dev:server`.

For production, run `npm.cmd run build`, then `npm.cmd start` to start the API. The client build is in `client/dist`; serve it with a static host or preview it with `npm.cmd --prefix client run preview`.

## Optional AI drafting

Without an API key, `POST /api/outreach/draft` uses a local, signal-aware three-line template. To use OpenAI Chat Completions instead, set `OPENAI_API_KEY` in `server/.env`; `OPENAI_MODEL` is optional and defaults to `gpt-4o-mini`. The API does not require either variable to start.

## Demo flow

1. Select a student in the priority queue to inspect their cross-department signal timeline.
2. Generate or edit a check-in, then send it to set a five-day follow-up.
3. Use **Simulate Student Load Check** and choose **Running on empty** to flag Riya S. in real time.

## API

- `GET /api/students/flagged` — current priority queue
- `POST /api/signals/pulse` — submit a student's one-tap load check
- `POST /api/outreach/draft` — generate a tailored check-in
- `POST /api/outreach/send` — log a sent check-in and set a five-day reminder
