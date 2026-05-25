## Why

Authenticated users today re-select their campaign on every visit, even when they
return to the same one repeatedly — an avoidable step now that the server tracks
the last campaign each user entered (`lastCampaignId` on `GET /auth/me`). At the
same time, the hidden-terminal lookup is a blind free-text field: a returning user
who has already discovered hidden archives must retype each name from memory. The
server now exposes the per-campaign list of hidden ids that user has previously
accessed (`visitedHiddenTerminals`), enabling a recall affordance without weakening
the by-hidden-id secrecy model. These two quality-of-life features ride on backend
contract changes documented in `openspec/API-HANDOFF-user-landing-hidden-autocomplete.md`.

## What Changes

- **Last-campaign landing.** On both entry points — boot-time `rehydrate()` and
  interactive login through the shared `makeOnLogin` flow — an authenticated user
  whose `lastCampaignId` resolves against `GET /campaigns` is routed straight into
  that campaign's terminal list, skipping campaign selection. The client only
  *reads* `lastCampaignId`; recording stays server-side.
- **Fallback matrix preserved.** No id, an id missing from the user's `GET /campaigns`
  list, an unauthorized/stale id, an anonymous session, and a first-time user all
  fall back to today's `showCampaignSelect()` behavior. Existing single-campaign
  auto-enter in campaign-select is unaffected.
- **Dual-shape tolerance for the terminals response.** `GET /campaigns/:id/terminals`
  changes from a bare array to `{ terminals, visitedHiddenTerminals }`. The client
  reads terminals from `.terminals ?? <the array>` and visited ids from
  `.visitedHiddenTerminals ?? []`, tolerating BOTH shapes so rollout need not be
  lock-step. **BREAKING (server contract, not client API):** older clients expect a
  bare array — deployment ordering is client-first (see the handoff doc).
- **CRT-styled hidden-terminal autocomplete.** The plain hidden input becomes a
  custom dropdown populated from `visitedHiddenTerminals`: focus shows all visited
  entries, typing filters them, click/keyboard picks fill the input, Escape closes.
  Arbitrary free text is always permitted and still submits through the unchanged
  `GET /campaigns/:id/terminals/by-hidden-id/{value}` path. An empty visited list
  degrades to exactly today's plain input.

## Capabilities

### New Capabilities
- `session-landing`: the last-visited-campaign redirect — the two entry points
  (boot rehydrate, interactive login), resolution of `lastCampaignId` against the
  `GET /campaigns` list into a full campaign object, and the complete fallback
  matrix (no id / missing / unauthorized / anonymous / single-campaign / login-from-
  inside-a-campaign).
- `hidden-terminal-autocomplete`: the campaign-scoped CRT dropdown — its data source
  and dual-shape tolerance, focus/filter behavior, keyboard interaction coexisting
  with `makeNavHandler`, free-text passthrough to `by-hidden-id`, and empty-state
  degradation to the plain input.

### Modified Capabilities
- `campaign-selection`: note that an authenticated user with a resolvable
  `lastCampaignId` may bypass the campaign-selection screen via `session-landing`,
  qualifying the "campaign-selection is the application entry screen" requirement.
- `hidden-terminal-access`: note that `GET /campaigns/:id/terminals` now returns the
  `{ terminals, visitedHiddenTerminals }` wrapper (with bare-array tolerance), and
  that the secret-name input may be backed by an autocomplete; the by-hidden-id
  lookup contract itself is unchanged.

## Impact

- **Code:** `src/main.js` (boot flow, `makeOnLogin`, a new shared landing helper
  routing through `onCampaignSelected`), `src/screens/terminal-list.js` (terminals
  fetch unwrap + the autocomplete dropdown replacing the plain input),
  `src/styles/terminal.css` (CRT dropdown styling next to the existing `#hidden-input`
  rules). `src/api/session.js` is read-only here (`getUser()` already carries the
  `/auth/me` response).
- **APIs (server, see handoff doc):** `GET /auth/me` gains nullable `lastCampaignId`;
  `GET /campaigns/:id/terminals` returns the `{ terminals, visitedHiddenTerminals }`
  wrapper. No new write endpoints. Deployment ordering: ship the tolerant client
  before switching the terminals response shape.
- **Out of scope:** any client-side write of `lastCampaignId` or visited-hidden
  tracking; intra-session persistence of new hidden visits before the next
  `/auth/me` or terminals refresh (the in-memory copy may lag one fetch — accepted);
  changes to the by-hidden-id lookup, campaign-select grouping, or the auth/login UI.
- **Content-creator workflow:** unaffected. Holotape authoring, JSON node/choice
  format, and `meta.hiddenId` semantics are unchanged; this is navigation/UI only.
