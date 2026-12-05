# NovaBank learning project
A React/TypeScript, Express and MongoDB banking demo. Not for real money or sensitive financial data.
## Setup
Windows: run `setup.ps1`, then create server/.env and client/.env from their examples (do not commit secrets). MongoDB must be a replica set (Atlas works) for multi-document transactions. Run `start.ps1` or run npm ci and npm run dev in each directory. API docs: http://localhost:5000/api-docs.
## Features
- Email OTP registration, bcrypt password hashes, JWT, protected dashboard, transaction history and atomic transfers.
- Socket.IO verifies the JWT at connection and joins a server-selected user room. Successful committed transfers notify both users; the dashboard refetches data upon reconnect or event.
- AI support chat and account assistant. LangGraph model/tool loop with read-only tools scoped to authenticated user; MongoDB checkpoint storage (7-day TTL), per-user thread, bounded model history. OpenAI must be configured with an available tool-capable model. Optional Langfuse exports timing/status only, no bank data or prompt content.
- Each transaction has a video-call button. Only a transfer participant gets the shared opaque Jitsi link. Public meet.jit.si is a demo service; its moderator may need to sign in. Anyone with a shared link can potentially join; use a private authenticated Jitsi deployment for sensitive meetings.
## Tests
- Backend: `cd server && npm ci && npm test` (Jest/Supertest; mocks for DB access).
- Frontend: `cd client && npm ci && npm run build`. Start Vite with npm run dev in another terminal, then npm run test:e2e. Cypress tests stub API calls and do not need real accounts.
- Manual integration: create two verified demo users, open separate browser profiles, transfer a small simulated balance, observe both dashboards, check invalid transfer and user isolation, ask the assistant follow-up questions after restarting the server, test a shared video link, check Langfuse for redacted traces.
## Deployment
Backend: `docker build -t novabank-api server`, then `docker run --rm -p 5000:5000 --env-file server/.env novabank-api`. Render blueprint included; configure secret values and frontend origin. Frontend: import repo in Vercel, select client root, Vite preset, set VITE_API_URL to deployed API URL. Set CLIENT_ORIGIN to the exact Vercel URL on Render. Never deploy real account data. Configure Atlas network access appropriately.
## Transfer sequence
Client -> authenticated POST /api/transfers -> MongoDB transaction (debit, credit, two history records) -> commit -> Socket.IO private room event -> dashboard refetch.
## Remaining validation
Figma originals not included in repo; compare design manually. Hosting accounts, SMTP, OpenAI and Langfuse credentials are required for live verification. Jitsi camera/microphone and Cypress browser tests require a suitable environment.
