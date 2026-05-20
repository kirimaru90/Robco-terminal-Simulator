## Context

The Terminal is a static, no-build, vanilla-JS PWA that talks to the RobCo API. After Phase 1, campaign selection is the entry screen and fetches `GET /campaigns` anonymously, so only active public campaigns are visible. The architecture (`reference/robco-terminal-architecture.md` → *Boot & campaign selection*, *Login flow from campaign selection*; `ARCHITECTURE.md` §9.1) calls for an *optional* real-user login launched from that screen which reveals the player's assigned campaigns in addition to the public ones.

Two constraints frame the design:

- **Static, cross-origin client.** The app is served as plain files; the API lives at a separate origin (`API_BASE_URL` defaults to `http://localhost:3000`). The current `client.js` uses plain `fetch` with no credentials.
- **The referenced Swagger file is absent** from the repo, and the architecture doc explicitly lists "JWT vs session cookies" as an open point. The auth mechanism therefore had to be decided here rather than read off a contract.

There are two unrelated "logins" in this system: the in-narrative **fictional** login (`login-fictional.js`, gates holotape content, Phase 5) and the **real-user** login introduced here. They must not be conflated.

## Goals / Non-Goals

**Goals:**
- Optional real-user login surfaced from campaign selection; anonymous remains the default.
- Reveal assigned campaigns on login; return to public-only on logout — both without a manual reload.
- Survive a page reload while a session is active (rehydrate via `GET /auth/me`).
- Keep `client.js` a thin wrapper; auth state owned by one module (`session.js`).
- Generic, non-leaking error UI in the CRT aesthetic.

**Non-Goals:**
- Admin/backoffice flows (separate app).
- Per-player progress persistence (architecture non-goal).
- Service-worker cache policy for authenticated content (Phase 6).
- Server-side fictional login (Phase 5).
- Token refresh / sliding expiry. A session lives until logout, tab close, or a `401`.

## Decisions

### Decision 1: Bearer token in the login response body, attached as `Authorization: Bearer`
`POST /auth/login` is assumed to return `{ token, user }`. The client sends the token as `Authorization: Bearer <token>` on every request when a session exists.

**Why:** A static cross-origin client is the awkward case for cookies — `Set-Cookie` from `localhost:3000` requires CORS `Access-Control-Allow-Credentials`, a non-wildcard origin, and `SameSite=None; Secure`, plus `credentials: 'include'` on every fetch. A bearer token in the JSON body avoids all of that, is trivial to attach, and makes Phase 6's "never cache authenticated responses" split easy to reason about (presence of the header ⇒ authenticated request).

**Alternatives considered:**
- *httpOnly session cookie* — more XSS-resistant, but the CORS/SameSite friction above and the static-host requirement make it the worse fit. Rejected for this phase; can be revisited if the server standardizes on cookies.

**Contract assumption to confirm against the real server:** field names `token` and `user`, and that `401` is the failure status for bad credentials and for an expired token on `GET /auth/me`. `session.js` isolates these shapes so a contract drift touches one file.

### Decision 2: `sessionStorage` for the credential
The token is persisted in `sessionStorage` under one key (e.g. `robco_session`).

**Why:** It survives reloads within the tab (so `GET /auth/me` rehydration is meaningful) but clears on tab close, bounding the XSS exposure window better than `localStorage`. Matches the architecture's "no client-side persistence of player progress beyond the active session" spirit.

**Alternatives:** in-memory only (a reload would silently log the user out — worse UX, and makes the `/auth/me` rehydration requirement vacuous); `localStorage` (persists across restarts — longest exposure, more than this UX needs).

### Decision 3: `session.js` is the single owner of auth state
A new `src/api/session.js` owns: the token (read/write `sessionStorage`), the in-memory current user, and `isAuthenticated()`. It exposes `login()`, `logout()`, `rehydrate()`, `getToken()`, `getUser()`. `client.js` imports only `getToken()` to attach the header — it does not know about login flows.

**Why:** Keeps `client.js` a transport wrapper and avoids a circular dependency (`session.js` uses `apiPost`/`apiGet`; `client.js` uses only `getToken`, a pure accessor). One module to change if the mechanism changes.

### Decision 4: `client.js` exposes `401` rather than swallowing it
`apiGet`/`apiPost` already throw `ApiError('http', ..., { status })`. Callers (rehydrate, login, campaign refresh) inspect `status === 401` to distinguish "expired/invalid credential" from other failures. No global interceptor/redirect is added.

**Why:** The app has a handful of call sites and an explicit screen flow; a global 401→logout interceptor would be heavier than needed and could fight the campaign-select state machine. Local handling keeps control flow visible.

### Decision 5: Campaign-select owns the auth UI; `main.js` wires the dependencies
`campaign-select.js` already mounts the screen and gets `{ onCampaignSelected, setKeyHandler }`. Phase 4 extends its mount options with auth callbacks (`onLogin`, `onLogout`, current auth state) and renders the `[ Accedi ]`/`[ Esci ]` button alongside the chooser. The real-user login UI lives in `login-real.js` and is shown/hidden by campaign-select (inline sub-screen). `main.js` performs boot rehydration and passes session-aware callbacks down.

**Why:** Login is conceptually part of the campaign-selection experience (the architecture frames it as "login flow *from* campaign selection"). Keeping the refresh-on-auth logic next to the list rendering avoids threading state through `main.js`.

### Decision 6: Reuse the existing CRT login styling
`login-real.js` reuses the `#login-screen` CRT styles already in `terminal.css` (username/password fields, error block, submit/back buttons) rather than introducing a parallel stylesheet, but with its own DOM container so it never collides with the fictional-login screen.

**Why:** Aesthetic preservation is a hard constraint; the fictional login already nails the look. Distinct container keeps the two logins independent.

## Risks / Trade-offs

- **[Bearer token in `sessionStorage` is XSS-readable]** → The app renders holotape text via `marked.js`; a content-injection bug could exfiltrate the token. Mitigation: `sessionStorage` (not `localStorage`) bounds the window to the tab session; logout and tab-close both clear it; no long-lived refresh token is stored. Revisit httpOnly cookies if/when the server supports the CORS setup.
- **[Assumed `{ token, user }` / `401` contract may not match the real server]** → All shape/status assumptions are isolated in `session.js`; a mismatch is a one-file fix. The tasks include a verification step against the live endpoint before wiring the UI.
- **[A 401 mid-session (token expires while playing) is only handled at campaign-select call sites]** → In-terminal API calls that 401 will surface as ordinary `ApiError`s and not auto-logout in this phase. Acceptable: sessions are short-lived per tab, and Phase 6/later can add a global handler. Documented as an open question.
- **[Two logins in the UI could confuse]** → Distinct container, distinct labels (`[ Accedi ]` for real-user vs the in-narrative fictional prompt), distinct module. The risk is naming drift; mitigated by keeping `login-real.js` / `login-fictional.js` clearly separated.
- **[CORS misconfiguration]** → If the API origin doesn't allow the `Authorization` header (preflight), authenticated requests fail. Out of the client's control; surfaced as a clear network/HTTP error. Noted for server-side coordination.

## Migration Plan

No data migration. Purely additive on the client:
1. Add `session.js` (no behavior change until used).
2. Make `client.js` attach the header when a token exists (no-op while no one logs in).
3. Add `login-real.js` and the campaign-select auth action.
4. Wire boot rehydration in `main.js`.

**Rollback:** revert the campaign-select auth action and the `main.js` rehydration; `session.js` and the `client.js` header become inert (no token is ever set), restoring the anonymous-only behavior. No server or storage cleanup required beyond users clearing `sessionStorage` (cleared automatically on tab close).

## Open Questions

- **Exact `/auth/*` contract.** Confirm `POST /auth/login` returns `{ token, user }`, the `GET /auth/me` user shape, and that `401` is used for both bad credentials and expired tokens. Adjust `session.js` if the live server differs.
- **Mid-session 401 policy.** Should an authenticated API call that 401s anywhere in the app force a logout and bounce to anonymous campaign selection? Deferred; current scope handles 401 only at the campaign-select/rehydrate boundaries.
- **Does `GET /campaigns` need an explicit "include assigned" flag, or is it purely credential-driven?** Architecture says credential-driven (same endpoint, more results when authenticated); confirm no query param is required.
