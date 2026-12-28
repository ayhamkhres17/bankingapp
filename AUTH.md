# NovaBank authentication · review 02

The client and API must be updated together. Existing localStorage tokens are no longer accepted. Sign in again after switching branches. The transfer and history changes from review/01-solid-transfers are included.

## Local setup

Use Node 24 and the existing NovaBank environment. Keep the same hostname on both sides, for example CLIENT_ORIGIN=http://localhost:5173 in server/.env and VITE_API_URL=http://localhost:5000 in client/.env. Set a strong random JWT_SECRET shared by API instances. Run npm ci then npm run dev in each directory. Use separate test accounts.

MongoDB is the default session store. No Redis setup is needed. For Upstash Redis, set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN in server/.env or your server secret manager and restart the API. Never put these values in Vite or Git. Use the same store and configuration on every instance. An unreachable store blocks access. Switching stores requires signing in again. Revoke or purge old sessions before switching back.

Production uses Secure cookies and requires HTTPS. Prefer the same site for the API and UI. For genuinely cross-site deployments set COOKIE_CROSS_SITE=true and COOKIE_SECURE=true and allow the exact UI origin in CLIENT_ORIGIN. Browsers may block third-party cookies. Use same-site domains if that happens. For Swagger writes include the trusted API origin in CLIENT_ORIGIN. Never allow arbitrary origins.

## Follow a login through the code

1. In server/src/controllers/auth.controller.ts login and email verification call startSession. The response contains user data. Set-Cookie carries both JWTs.
2. In server/src/utils/jwt.ts the access cookie nb_access lasts up to ten minutes. The nb_refresh cookie is scoped to /api/auth so it is available for logout as well as renewal. The two JWTs have distinct audiences.
3. In server/src/repositories/sessions.ts each login gets a session ID, current refresh identifier and an absolute seven-day lifetime. The store contains no raw JWT. Every protected request checks the session so logout applies immediately to subsequent requests. This is stateful authentication.
4. In client/src/api/api.ts Axios sends credentials and X-NovaBank on requests. Only ACCESS_REQUIRED from middleware triggers one retry. Concurrent requests share a promise. Web Locks serialize rotations between supported tabs. A signed, previously consumed refresh token revokes the login. Simultaneous renewals without lock coordination can therefore require a fresh login.
5. In server/src/routes/auth.routes.ts POST /api/auth/logout revokes just this session and clears both cookies. Socket.IO disconnects local clients for this session. Outgoing notifications also check the store. A multi-server deployment still needs a Socket.IO adapter for cross-server delivery.

## Checks

Run npm test in server and node --test test/auth.test.mjs in client. The tests simulate storage. Cypress UI tests use stubbed endpoints.

For browser verification against a test database, use the Network and Application panels. Sign in and check that both cookies are HttpOnly and no bearer token is in localStorage. Delete only nb_access, reload the dashboard and check for one successful POST /api/auth/refresh with two new cookies. Sign out, reload /dashboard and confirm redirection to login. Repeat with a separate Redis test instance. Do not share cookie values.

All API writes require X-NovaBank: 1 and any Origin supplied must be trusted. POST /api/auth/refresh and /logout return 204 on success. GET /api/auth/session returns 204 or 401 in normal operation. Use a cookie jar for non-browser clients.
