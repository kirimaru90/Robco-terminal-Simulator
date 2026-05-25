# API Handoff — Logged-user landing + hidden-terminal autocomplete

Backend contract changes required by the client change `user-landing-and-hidden-autocomplete` (see the propose prompt in [PROPOSE-PROMPTS.md](PROPOSE-PROMPTS.md)). Two endpoints change; both are additive in field terms, but one changes a response's top-level shape, so **deployment ordering matters** — see [Deployment ordering](#deployment-ordering).

The client treats the server as authoritative for both pieces of state. It only **reads** these fields; it never writes them. All recording is server-side.

---

## Change 1 — `lastCampaignId` on `GET /auth/me`

### What
Add a nullable `lastCampaignId` field to the `/auth/me` user object, identifying the campaign the authenticated user most recently entered.

### Field
| Field | Type | Nullable | Notes |
|-------|------|----------|-------|
| `lastCampaignId` | string (campaign id) | yes | `null`/omitted when the user has never entered a campaign. |

### When to record (server-side, automatic)
Set `lastCampaignId` to campaign `:id` when the authenticated user **enters that campaign**. The recommended trigger is a successful `GET /campaigns/:id/terminals` (the act of opening a campaign's terminal list). Recording on `GET /terminals/:id/load` instead/also is acceptable, but pick one canonical "entered a campaign" moment and document it — the client does not care which, only that it reflects the last campaign the user actually opened.

Anonymous requests never record anything (there is no user).

### Access-revocation handling
If the stored `lastCampaignId` points to a campaign the user can no longer access (unassigned from a private campaign, campaign deleted/deactivated):
- **Preferred:** the server clears it to `null` (or omits it) so the client doesn't attempt a dead resolution.
- **Acceptable:** the server returns the stale id anyway. The client already falls back to campaign selection when the id is not present in the user's `GET /campaigns` list, so a stale id is non-fatal — but clearing it is cleaner.

### How the client uses it
On page load (`rehydrate()` → `/auth/me`) and after interactive login, if `lastCampaignId` is set, the client fetches `GET /campaigns`, finds the matching campaign, and routes the user straight into that campaign's terminal list — skipping campaign selection. If the id is absent or not found in the list, it shows campaign selection as before. **No new write endpoint is needed.**

### Example
```jsonc
// GET /auth/me
{
  "id": "u_123",
  "username": "vault-overseer",
  // ...existing fields...
  "lastCampaignId": "camp_42"   // or null / omitted
}
```

---

## Change 2 — `visitedHiddenTerminals` on `GET /campaigns/:id/terminals`

### What
This endpoint currently returns a **bare JSON array** of terminals. Change it to an **object wrapper** that carries both the terminals and a campaign-scoped list of hidden-terminal identifiers the authenticated user has previously accessed in this campaign.

### New response shape
```jsonc
// GET /campaigns/:id/terminals
{
  "terminals": [
    { "id": "t_1", "title": "Diagnostic Log", "isPublic": true /* ...existing fields... */ }
    // ...same objects as the current array...
  ],
  "visitedHiddenTerminals": ["alpha-7", "vault-tec-9"]
}
```

| Field | Type | Notes |
|-------|------|-------|
| `terminals` | array | **Exactly** the objects previously returned as the top-level array — unchanged shape per element. |
| `visitedHiddenTerminals` | string[] | Hidden-terminal identifiers the user has successfully accessed in **this campaign**. Empty array for anonymous users or when none visited. |

### Critical: which identifier goes in `visitedHiddenTerminals`
It must be the **lookup value** the user types into the hidden input — i.e. the same `{value}` accepted by `GET /campaigns/:id/terminals/by-hidden-id/{value}` — **not** the internal terminal `id`. The client fills the input with a chosen suggestion and then submits it to `by-hidden-id`, so the suggestion must round-trip through that endpoint unchanged.

### When to record (server-side, automatic)
When an authenticated user makes a **successful** `GET /campaigns/:id/terminals/by-hidden-id/{value}`, add the canonical `value` to that user's visited-hidden set for campaign `:id`. Failed/404 lookups record nothing (and must keep returning their current error so hidden-terminal existence is not leaked). Anonymous users record nothing.

### Scope
`visitedHiddenTerminals` is **per-user, per-campaign**. The list returned for `GET /campaigns/:id/terminals` reflects only the current authenticated user's visits within campaign `:id`.

### How the client uses it
The terminal-list screen reads `visitedHiddenTerminals` to populate a CRT-styled autocomplete dropdown under the hidden-terminal input. Suggestions are convenience only — the user may still type arbitrary free text, which is submitted to `by-hidden-id` exactly as today. An empty list renders the current plain input with no dropdown.

---

## Deployment ordering

Change 1 (`lastCampaignId` on `/auth/me`) is purely additive — older clients ignore unknown fields — so it can ship at any time.

Change 2 alters a response's **top-level shape** (array → object). The updated client tolerates both shapes, but **clients deployed before this change expect a bare array** and will break if the server switches first.

Recommended sequence:
1. **Ship the updated client** (tolerates both array and wrapper).
2. **Then switch** `GET /campaigns/:id/terminals` to the wrapper shape.

If the server must switch first, gate the wrapper behind a request signal (e.g. an `Accept` profile or a query flag the new client sends) so legacy clients keep receiving the array. Coordinate the exact mechanism before implementing.

---

## Summary checklist for the API team

- [ ] `GET /auth/me`: add nullable `lastCampaignId` (campaign id).
- [ ] Auto-record `lastCampaignId` on the canonical "entered a campaign" event (recommended: `GET /campaigns/:id/terminals`). Anonymous: no-op.
- [ ] On access revocation, prefer clearing `lastCampaignId` to `null`.
- [ ] `GET /campaigns/:id/terminals`: change response from bare array to `{ terminals, visitedHiddenTerminals }`; `terminals` element shape unchanged.
- [ ] Populate `visitedHiddenTerminals` (per-user, per-campaign) with the **by-hidden-id lookup values**, not internal terminal ids. Empty array when none / anonymous.
- [ ] Record a visited hidden id only on a **successful** `by-hidden-id` lookup; keep failed lookups indistinguishable (no existence leak).
- [ ] Coordinate deployment ordering (client first, then wrapper shape) or gate the wrapper behind a request signal.
- [ ] Update `reference/Swagger API.html` to reflect both changes.
