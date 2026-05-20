## 1. Confirm the auth contract

- [ ] 1.1 Hit the live API and confirm `POST /auth/login` with `{ username, password }` returns `{ token, user }` on success and `401` on bad credentials. Note the actual field names if they differ.
- [ ] 1.2 Confirm `GET /auth/me` returns the current user when `Authorization: Bearer <token>` is sent, and `401` when the token is missing/expired.
- [ ] 1.3 Confirm `GET /campaigns` returns public + assigned campaigns when authenticated (same endpoint, no extra query param) and public-only when anonymous. Record any deviation to adjust the spec/design.

## 2. Session module (`src/api/session.js`)

- [ ] 2.1 Create `src/api/session.js` owning the credential: read/write the token in `sessionStorage` under key `robco_session`, hold the current user in memory, expose `getToken()`, `getUser()`, `isAuthenticated()`.
- [ ] 2.2 Implement `login(username, password)`: `POST /auth/login`; on success store token + user and return the user; on `401` throw a typed "invalid credentials" result the caller can distinguish from network/HTTP errors.
- [ ] 2.3 Implement `logout()`: call `POST /auth/logout`, then clear the stored token and in-memory user **even if the request fails** (best-effort server invalidation, guaranteed local clear).
- [ ] 2.4 Implement `rehydrate()`: if a token exists in `sessionStorage`, call `GET /auth/me`; on success hydrate the in-memory user and return it; on `401` remove the token and return null (silent fallback to anonymous).
- [ ] 2.5 Verify in the browser console: `login` then reload then `rehydrate()` keeps the user; `logout()` clears `sessionStorage`.

## 3. Session-aware API client (`src/api/client.js`)

- [ ] 3.1 In `apiGet`/`apiPost`, attach `Authorization: Bearer <token>` to the request headers when `getToken()` returns a token; omit the header entirely when there is none. Import only `getToken` from `session.js` (keep `client.js` free of login logic; avoid a circular import).
- [ ] 3.2 Confirm `ApiError` already exposes `status` so callers can branch on `401`; no swallowing of 401 inside the client.
- [ ] 3.3 Verify anonymous calls still work unchanged (no header) and authenticated calls carry the header (check the Network tab).

## 4. Real-user login screen (`src/screens/login-real.js`)

- [ ] 4.1 Add a dedicated CRT login container to `index.html` (e.g. `#login-real-screen`), separate from the fictional `#login-screen`, with username (text input, not a `<select>`), password, a generic error element, `[ Accedi ]` submit, and a `[ Annulla ]` / back button. Reuse the existing `#login-screen` CSS classes for the CRT aesthetic.
- [ ] 4.2 Create `src/screens/login-real.js` mounting that container: wire submit → `session.login(...)`, Enter-to-submit on the password field, and keyboard navigation across the focusable elements (`makeNavHandler`), matching `login-fictional.js` conventions.
- [ ] 4.3 On success, hide the login screen and invoke the `onSuccess` callback. On invalid credentials, show the inline generic message **"Credenziali non valide"** and stay on the screen; do not indicate which field was wrong. On network/HTTP (non-401) failure, show a generic error too (no field-level detail).
- [ ] 4.4 Wire the back/cancel action to `onCancel`, returning to the campaign list with no session change.

## 5. Campaign-selection auth action (`src/screens/campaign-select.js`)

- [ ] 5.1 Extend `mountCampaignSelect` options to accept auth wiring: `onLogin`, `onLogout`, and a way to read current auth state (`isAuthenticated` / current user) from `session.js`.
- [ ] 5.2 Render a single auth button in the established `choice-btn` aesthetic: `[ Accedi ]` when anonymous, `[ Esci ]` when authenticated. Include it in the `makeNavHandler` focus list and attach the `mouseenter` selection sound, consistent with campaign buttons. Render it in all states (chooser, empty, single — note single-campaign auto-enter still applies before the button would show).
- [ ] 5.3 `[ Accedi ]` → invoke `onLogin` (which shows `login-real`); on successful login, re-issue `GET /campaigns` (now authenticated) and re-render the screen. Apply single-campaign auto-enter if exactly one campaign results.
- [ ] 5.4 `[ Esci ]` → invoke `onLogout` (`session.logout()`), then re-issue `GET /campaigns` anonymously and re-render so assigned campaigns disappear and `[ Accedi ]` returns.

## 6. Boot wiring & rehydration (`src/main.js`)

- [ ] 6.1 On `DOMContentLoaded`, before the first `showCampaignSelect()`, call `session.rehydrate()` and await it so the first campaign fetch runs in the correct (authenticated or anonymous) mode.
- [ ] 6.2 Mount `login-real` (like `mountLoginFictional`) and pass `onLogin`/`onLogout` callbacks plus session state into `mountCampaignSelect`. Show/hide the `#login-real-screen` and `#campaign-select-screen` appropriately when toggling into the login sub-screen.
- [ ] 6.3 Ensure logout from anywhere it can be triggered returns to the anonymous campaign-select view and clears any in-progress state via the existing `store.clear()` path if a campaign was open.

## 7. Verification against specs

- [ ] 7.1 Anonymous load shows only public campaigns; no `Authorization` header on `GET /campaigns` (Network tab).
- [ ] 7.2 `[ Accedi ]` → valid login → assigned campaigns appear alongside public ones without a manual reload; subsequent requests carry the bearer header.
- [ ] 7.3 Reload while logged in: `GET /auth/me` rehydrates and the authenticated list is shown; tampering/expiring the token falls back to anonymous silently (no error shown).
- [ ] 7.4 Bad credentials show "Credenziali non valide" inline, remain on the login screen, leak no field detail, and create no session.
- [ ] 7.5 `[ Esci ]` clears the session, re-renders the anonymous (public-only) view, and `sessionStorage` no longer holds the token.
- [ ] 7.6 Update `guida terminale.md` if it references the campaign-selection flow, to mention the optional `[ Accedi ]` / `[ Esci ]` actions.
