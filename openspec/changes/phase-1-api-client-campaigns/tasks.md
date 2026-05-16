## 1. API client foundation

- [ ] 1.1 Create `src/api/config.js` exporting `API_BASE_URL` (default `''` → same-origin). Document the override-at-deploy convention in a one-line comment.
- [ ] 1.2 Create `src/api/client.js` with `apiGet(path)`: resolves path against `API_BASE_URL`, sends `Accept: application/json`, no `Authorization` header, no `Content-Type`.
- [ ] 1.3 In `src/api/client.js`, define and export `ApiError` (or equivalent) carrying `{ kind, path, status?, body? }`. Map underlying failures: rejected fetch → `kind:'network'`; non-2xx → `kind:'http'` with `status` and parsed `body` (fallback to text on parse failure); 2xx with unparseable body → `kind:'parse'`.
- [ ] 1.4 Verify in DevTools: a request to a known endpoint succeeds and returns parsed JSON; a request to a non-existent endpoint throws an `ApiError` with `kind:'http'` and `status:404`; an offline page (DevTools throttling: Offline) throws `kind:'network'`.

## 2. Campaign-selection screen

- [ ] 2.1 Create `src/screens/campaign-select.js` exporting `mountCampaignSelect(rootEl, { onCampaignSelected, setKeyHandler })`. CRT aesthetic; reuse existing `.choice-btn` styling.
- [ ] 2.2 Add a dedicated container element for campaign-select in `index.html` (e.g. `<div id="campaign-select-screen">`), parallel to `#boot-screen`, hidden by default.
- [ ] 2.3 In `mountCampaignSelect`, call `apiGet('/campaigns')` on mount.
- [ ] 2.4 Render single-campaign case: when the list has length 1, immediately invoke `onCampaignSelected(campaign)`; do not render the chooser DOM.
- [ ] 2.5 Render multi-campaign case: one `[ ACCEDI: <nome> ]` button per campaign, wired to `onCampaignSelected`. Apply `makeNavHandler` over the buttons; focus the first.
- [ ] 2.6 Render empty-state: text `Nessuna campagna disponibile` + `[ Riprova ]` button that re-mounts the screen.
- [ ] 2.7 Render error-state: CRT-styled `ERRORE DI RETE` message + `[ Riprova ]` button for any `ApiError` kind.
- [ ] 2.8 Verify in browser: with a mocked-or-real API returning 0/1/multiple campaigns, each branch renders as specified and keyboard nav works.

## 3. Rename `boot` screen → `terminal-list` and drive it from the API

- [ ] 3.1 Move `src/screens/boot.js` → `src/screens/terminal-list.js`. Rename the exported function (`mountBoot` → `mountTerminalList`). Update imports across the codebase.
- [ ] 3.2 Change the signature to `mountTerminalList(rootEl, { campaignId, onTerminalSelected, onBack, setKeyHandler })`. Remove the `fetch('dati/manifest.json')` call.
- [ ] 3.3 Replace the manifest fetch with `apiGet('/campaigns/' + encodeURIComponent(campaignId) + '/terminals')`. Render one CRT button per terminal returned, in order, with the same `[ ACCEDI: <nome> ]` label format the current code uses.
- [ ] 3.4 On button activation, call `onTerminalSelected(terminal.id)` (not a file path).
- [ ] 3.5 Add a `[ Indietro ]` (or equivalent) button that calls `onBack()`. Include it in the focusable set for keyboard navigation.
- [ ] 3.6 Preserve the hidden-tape UI (input with `INSERISCI NOME ARCHIVIO` placeholder, `[ CARICA ]` button, `ARCHIVIO NON TROVATO` error). Delete the dependence on `lookupHiddenTape` and the `hiddenTapes` array.
- [ ] 3.7 Wire the hidden-tape submit to call the new terminal loader (task 4.2) with the trimmed input value as the terminal id. Empty input → show error, no request.
- [ ] 3.8 Verify in browser: with the API returning a campaign's terminal list, the visible terminals render as buttons and load on click; back button returns to campaign selection.

## 4. Terminal loader via API

- [ ] 4.1 In `src/main.js`, replace `fetch('dati/' + filename)` with `apiGet('/terminals/' + encodeURIComponent(terminalId) + '/load')`. Rename `handleTapeSelected(filename)` → `handleTerminalSelected(terminalId)` (or equivalent). Update all call sites.
- [ ] 4.2 Pass `handleTerminalSelected` to both `mountTerminalList` (as `onTerminalSelected`) and to the hidden-tape submit handler inside terminal-list.
- [ ] 4.3 In `handleTerminalSelected`, preserve the existing `ESTRAZIONE DATI IN CORSO`, sound, 1500 ms artificial delay, and `data.start` / `data.login` handling. The control flow on success is unchanged.
- [ ] 4.4 Update the success path so it no longer assumes `data.login.users[].password` is present. If `data.login` exists but no `password` field is found for the typed user, the existing login screen rejects the attempt (no special-case code needed; document this behavior in a one-line comment if non-obvious).
- [ ] 4.5 Hidden-tape error mapping: when the terminal load called from the hidden-tape input fails, the terminal-list screen displays `ARCHIVIO NON TROVATO` for any error (404, other HTTP, network, parse) so authorization-related failures do not leak existence. (The visible-button path keeps its existing `ERRORE LETTURA` message.)
- [ ] 4.6 Verify in browser: clicking a visible terminal loads it; typing a hidden id loads it; typing a bogus id shows `ARCHIVIO NON TROVATO`; the visible-button error path still shows `ERRORE LETTURA` on a forced failure.

## 5. Boot wiring in `main.js`

- [ ] 5.1 In `main.js`, remove the `showBoot()` function and replace it with `showCampaignSelect()` that hides terminal/login/terminal-list and shows the new `#campaign-select-screen`.
- [ ] 5.2 Implement `onCampaignSelected(campaign)` → hides `#campaign-select-screen`, shows `#boot-screen` (now hosting terminal-list), mounts `mountTerminalList` with the campaign id and an `onBack` that calls `showCampaignSelect()`.
- [ ] 5.3 Replace the on-load `showBoot()` call and the `onDisconnect` callback so both route to `showCampaignSelect()`.
- [ ] 5.4 Verify the full flow in browser: load → campaign-select (single auto-enters; multi shows chooser; zero shows empty state). Choosing a campaign reaches the terminal-list. Disconnecting from a terminal returns to campaign-select.

## 6. Service worker and offline reference cleanup (this phase only)

- [ ] 6.1 In `sw.js`, remove `dati/manifest.json` and any `dati/*.json` entries from the pre-cache list. Bump the cache version constant so existing clients drop the stale cache.
- [ ] 6.2 Do not add cache-on-fetch behavior for the new `/campaigns` or `/terminals` endpoints (Phase 6 owns the cache split).
- [ ] 6.3 Verify in browser: hard-reload registers the new SW; Network panel confirms no requests to `dati/manifest.json` or `dati/*.json` are issued at runtime.

## 7. Regression check against existing engine specs

- [ ] 7.1 Walk through the visible-button → terminal flow and confirm typewriter cadence, sounds, keyboard navigation, choice rendering, back history, and terminal-exit behave identically to before (per the existing specs `typing-animation-flow`, `fast-replay-typing`, `terminal-sound-effects`, `keyboard-navigation`, `scroll-and-shortcuts`, `terminal-exit`, `file-error-back-navigation`).
- [ ] 7.2 Walk through the in-JS fictional login for a terminal whose payload still contains credentials; confirm `login-access-control` scenarios still pass.
- [ ] 7.3 Run with `dati/` renamed away on disk (or with the dev server returning 404 for `dati/*`); confirm every currently-existing holotape is reachable and playable via the API.
- [ ] 7.4 Run the scenarios in this change's `specs/api-client/spec.md`, `specs/campaign-selection/spec.md`, and `specs/hidden-terminal-access/spec.md` manually in the browser; record any deviations and fix before archiving.
