## 1. State store

- [ ] 1.1 Create `src/state/store.js` with a module-private `{ local, global }` object plus `seed(envelope)`, `clear()`, `getLocal(name)`, `getGlobal(name)`, `getSnapshot()`, and `async refresh(terminalId, campaignId)` exports.
- [ ] 1.2 Implement `seed(envelope)` to replace the contents from `envelope.localState` / `envelope.globalState`, defaulting to empty objects when either field is missing or `null`.
- [ ] 1.3 Implement `getSnapshot()` to return a fresh shallow-cloned `{ local: { ...store.local }, global: { ...store.global } }` so callers can't accidentally mutate the live store.
- [ ] 1.4 Implement `getLocal(name)` / `getGlobal(name)` as synchronous accessors that return the current value or `undefined` (no throw on unknown variables).
- [ ] 1.5 Implement `clear()` to reset both scopes to empty objects, for use on terminal exit and campaign-select navigation.
- [ ] 1.6 Implement `async refresh(terminalId, campaignId)` to re-issue `GET /terminals/:terminalId/load` (or the dedicated state endpoint if the API exposes one) and replace store contents from the response's `localState` / `globalState`; on rejection, leave the store untouched and rethrow.
- [ ] 1.7 Verify the store has zero references to `localStorage`, `sessionStorage`, `indexedDB`, or `document.cookie`.

## 2. Condition evaluator

- [ ] 2.1 Create `src/state/conditions.js` exporting `evaluate(condition, snapshot)`. Module-level only; no I/O, no imports from `src/state/store.js`.
- [ ] 2.2 Implement leaf operator dispatch (`eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`), reading `condition.var` as `scope.name` (split on first `.`).
- [ ] 2.3 Implement combinators (`and: []` → all-true with empty-list = true; `or: []` → any-true with empty-list = false; `not: c` → invert).
- [ ] 2.4 Handle undeclared variables: read as `undefined`; `eq` against non-`undefined` returns false; `neq` returns true; numeric ops and `in` return false; never throw.
- [ ] 2.5 Support arbitrary nesting (combinators may contain combinators and leaves in any depth).

## 3. Node resolver and dispatchers

- [ ] 3.1 Create `src/engine/node-resolver.js` exporting `resolveNode(node, snapshot)`, `dispatchOnEnter(node, terminalId, campaignId)`, and `dispatchChoiceSet(choice, terminalId, campaignId)`.
- [ ] 3.2 Implement `resolveNode`: iterate `node.variants` in order, pick the first whose `condition` evaluates true; if none match, pick the entry with `default: true`; if no default, return the node's top-level `text` / `choices` verbatim. Never mutate the input node.
- [ ] 3.3 Implement the variant view merge: variant fields override node fields one-level deep (`text`, `choices`); fields absent on the variant fall back to the node.
- [ ] 3.4 Implement `dispatchOnEnter`: split `node.on_enter ?? []` by scope (`local.*` vs `global.*`), issue at most one `apiPost` per scope, await both with `Promise.allSettled`, surface rejections to the caller.
- [ ] 3.5 Implement `dispatchChoiceSet`: same scope-splitting and request shape, sourced from `choice.set ?? []`.
- [ ] 3.6 Reject client-side any mutation whose `var` is neither `local.*` nor `global.*`: throw an engine error before issuing any request.
- [ ] 3.7 Provide a small `handleMutationError(error, terminalId, campaignId)` helper used by both dispatchers: on `kind: 'http'` with status in `[400, 500)` → call `store.refresh(...)` and return a sentinel indicating "re-render required"; on `network` or 5xx → return a sentinel indicating "inline non-blocking error" (no refresh).

## 4. apiPost extension to the client wrapper

- [ ] 4.1 Add `apiPost(path, body)` to `src/api/client.js`, sharing the base-URL resolution and `ApiError` shape with `apiGet`.
- [ ] 4.2 Send `Accept: application/json` and `Content-Type: application/json`; serialize `body` with `JSON.stringify`.
- [ ] 4.3 Verify the existing `apiGet` behavior is unchanged (no regression in `api-client` spec scenarios).
- [ ] 4.4 Verify no `Authorization` header is attached (anonymous mode invariant from Phase 1 preserved).

## 5. Engine wiring (terminal screen)

- [ ] 5.1 In `src/main.js#playTerminalData`, call `store.seed({ localState: rawData.localState, globalState: rawData.globalState })` immediately after success-path validation, before `terminal.loadTapeData(nodes)`.
- [ ] 5.2 In `src/main.js`, call `store.clear()` from `showCampaignSelect` and `showTerminalList` so navigating out of a terminal leaves no state behind.
- [ ] 5.3 Pass `terminalId` and `campaignId` into `mountTerminal` (or into the mutation dispatchers) so the resolver knows where to POST mutations.
- [ ] 5.4 Rewire `src/screens/terminal.js#loadNode`: read the node, call `resolveNode(node, store.getSnapshot())` to get the view, render the view via the existing `renderNode` path, then (without awaiting render) call `dispatchOnEnter(node, terminalId, campaignId)`.
- [ ] 5.5 Rewire `showChoices` so that selecting a choice with a `set` block first calls `dispatchChoiceSet(choice, terminalId, campaignId)` and then navigates to the target node. The target node's `on_enter` is dispatched by `loadNode` as part of the normal entry flow.
- [ ] 5.6 On any dispatch returning the "re-render required" sentinel from `handleMutationError`, abort current typing and re-call `loadNode(currentNodeId)` so the node re-resolves against the refreshed snapshot.
- [ ] 5.7 On any dispatch returning the "inline non-blocking error" sentinel, render a small CRT-styled status message above the choices (placement consistent with existing inline errors); dismiss it on the next user action.

## 6. Backward-compat verification

- [ ] 6.1 Confirm every current holotape served by the API plays identically: nodes without `variants` resolve to base text/choices; nodes without `on_enter` and choices without `set` produce zero state POSTs; an empty `state` block seeds empty scopes.
- [ ] 6.2 Confirm `apiGet`-only flows (campaign-select, terminal-list, terminal load) issue identical traffic to Phase 1 for stateless holotapes.
- [ ] 6.3 Verify a reload mid-session leaves the store empty until the next terminal load.

## 7. Fixture holotape exercising state

- [ ] 7.1 Author a fixture holotape (in `dati/` or a developer-only path) that declares at least one `local` variable and one `global` variable.
- [ ] 7.2 Include a node with `variants` keyed off the local variable (matching, non-matching, and a `default: true` variant).
- [ ] 7.3 Include a node with `on_enter` mutations (one `local.*`, one `global.*`).
- [ ] 7.4 Include a choice with a `set` block mixing `local.*` and `global.*` mutations.
- [ ] 7.5 Walk through the fixture in the browser; verify variant resolution, mutation traffic in DevTools (two POSTs to the correct endpoints, preserving order within each scope), and re-render after a deliberately-rejected mutation (force a 422 from the dev API).

## 8. Spec compliance and documentation

- [ ] 8.1 Verify the three new spec files (`state-store`, `conditional-variants`, `state-mutations`) are valid by running `openspec validate phase-2-state-engine --strict`.
- [ ] 8.2 Update `openspec/REWORK.md` Phase 2 checklist boxes as each step lands.
- [ ] 8.3 Update `guida terminale.md` (or equivalent authoring docs) to describe `state.local` / `state.global` declarations, `variants`, `on_enter`, and `choice.set` — content-creator workflow note required by project rules.
