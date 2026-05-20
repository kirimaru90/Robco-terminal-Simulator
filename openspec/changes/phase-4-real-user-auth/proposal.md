## Why

Today the Terminal is fully anonymous: it lists only public campaigns from `GET /campaigns` and has no way to identify a player. The architecture grants players access to *assigned* campaigns in addition to public ones, but that content is invisible without a real-user session. Phase 4 adds an optional login from the campaign selection screen so a player can reveal their assigned campaigns, while keeping the anonymous, public-only experience as the default — no upfront login wall.

## What Changes

- **Add a real-user session lifecycle.** A new `src/api/session.js` holds a bearer token returned by `POST /auth/login`, persisted in `sessionStorage` so a reload can rehydrate it via `GET /auth/me`. Logout calls `POST /auth/logout` and clears the token.
- **The API client becomes session-aware.** `src/api/client.js` attaches `Authorization: Bearer <token>` to every request when a session is present, and surfaces `401` so callers can treat an expired credential as "logged out."
- **Add a CRT-styled real-user login screen** (`src/screens/login-real.js`), presented inline on / as a sub-screen of campaign selection. Distinct from the existing in-narrative *fictional* login.
- **Campaign selection gains an auth action.** `[ Accedi ]` when anonymous; `[ Esci ]` when authenticated. Successful login refreshes the campaign list (public + assigned) in place. Failed login shows an inline CRT error and stays on the selection screen. `[ Esci ]` returns to the anonymous (public-only) view.
- **App boot rehydrates a session.** On load, if a stored credential exists, `GET /auth/me` confirms it before showing the authenticated campaign list; an invalid/expired credential is cleared silently and the anonymous view is shown.
- Error UI never reveals which field was wrong — a single "credenziali non valide" message.

## Capabilities

### New Capabilities
- `real-user-auth`: the real-user login/logout flow initiated from the campaign selection screen — session lifecycle (login, rehydrate, logout), bearer-credential attachment on API requests, the inline CRT login/error UI, and the campaign-list refresh that reveals assigned campaigns on login and hides them on logout.

### Modified Capabilities
- `campaign-selection`: **REMOVE** the phase-gating requirement "No real-user login affordance in this phase," which explicitly forbade the `[ Accedi ]` button until "a later phase." Phase 4 is that phase. The actual login/logout behavior lives entirely in the new `real-user-auth` spec; this delta only retires the placeholder so the spec set stays internally consistent.

> Note: `login-access-control` is **not** touched here — it is updated in Phase 5 for the server-side *fictional*-login change, which is unrelated to real-user auth.

## Impact

- **New files**: `src/api/session.js`, `src/screens/login-real.js`. New login DOM/markup and CRT styles (reuse the fictional-login `#login-screen` aesthetic in `src/styles/terminal.css`).
- **Modified files**: `src/api/client.js` (attach credential, expose 401), `src/screens/campaign-select.js` (Accedi/Esci actions, refresh-on-auth, inline error), `src/main.js` (rehydrate on boot, wire login/logout into the campaign-select mount).
- **API contract used**: `POST /auth/login` (`{ username, password }` → `{ token, user }`), `POST /auth/logout`, `GET /auth/me` (→ current user). `GET /campaigns` already returns public + assigned based on the presented credential — no change to that endpoint, only to what the client sends.
- **Out of scope** (unchanged here): admin/backoffice flows, per-player progress persistence, and the service-worker cache policy for authenticated content (Phase 6).
- **Content-creator workflow**: no impact. Holotape JSON authoring is untouched; campaign visibility is governed server-side by assignment, not by content.
