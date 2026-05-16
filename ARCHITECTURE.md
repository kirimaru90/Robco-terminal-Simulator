# Architecture & Design Specs

This document describes the architecture for evolving the RobCo Terminal Simulator from a static single-page application into a server-backed system supporting campaign-based shared narrative state, content authoring through a backoffice, and managed user access.

This document is implementation-agnostic. It defines components, contracts, and constraints, not specific technologies.

---

## 1. Goals

- Enable a **campaign-based** model: independent worlds, each with their own set of holotapes and shared narrative state.
- Provide a **backoffice** for non-technical content authors to create and manage holotapes without editing raw JSON files.
- Move **fictional credentials** (in-narrative puzzle passwords) off the client so that puzzles remain genuine puzzles.
- Support **shared, persistent narrative state** at two scopes (per-holotape and per-campaign) that can be read and mutated through gameplay.
- Allow holotapes to be **exported and imported** as portable JSON documents that fully describe their content and state schema.
- Allow admins to **reset** state at variable, holotape, or campaign level back to default values declared in the holotape JSON.
- Preserve the **existing terminal aesthetic** — CRT visuals, green phosphor, typewriter effect, audio feedback, keyboard navigation.
- Support **multiple concurrently active campaigns** with multi-multi assignment between real players and campaigns.

---

## 2. Non-Goals

- **Per-player progress tracking.** Each holotape session begins from its current campaign state. There is no concept of "where did this player leave off" — the state belongs to the campaign, not to the player.
- **Cross-campaign state.** Campaigns are isolated worlds. State in one campaign cannot reference or affect state in another.
- **Cross-holotape fictional user reuse.** Fictional users are local to a single holotape. There is no shared cast of characters.
- **Real-time multiplayer synchronization.** When two players concurrently play in the same campaign, state changes are eventually consistent. There is no live cursor sharing, presence, or push-based UI updates.
- **A custom scripting language.** Content authors describe state, conditions, and mutations through structured declarations only.
- **Multiple languages.** UI and content remain in Italian. Internationalization is out of scope.
- **Replacing the existing engine wholesale.** The terminal engine is extended, not rewritten.

---

## 3. System Overview

The system consists of three independent components communicating through a single API surface.

```
                         ┌──────────────────┐
                         │                  │
                         │     Database     │
                         │                  │
                         └────────▲─────────┘
                                  │
                                  │
                         ┌────────┴─────────┐
                         │                  │
                         │   API Server     │
                         │                  │
                         └─▲─────────────▲──┘
                           │             │
              ┌────────────┘             └────────────┐
              │                                       │
     ┌────────┴─────────┐                  ┌──────────┴───────┐
     │                  │                  │                  │
     │    Terminal      │                  │    Backoffice    │
     │     (Player)     │                  │     (Admin)      │
     │                  │                  │                  │
     └──────────────────┘                  └──────────────────┘
```

| Component    | Audience           | Primary Purpose                                          |
|--------------|--------------------|----------------------------------------------------------|
| Terminal     | Player             | Play through holotapes in a CRT terminal aesthetic       |
| Backoffice   | Admin              | Author holotapes, manage campaigns, manage users         |
| API Server   | Both clients       | Single source of truth; enforces auth, state, content    |

---

## 4. Component: Terminal (Player-Facing Client)

### 4.1 Purpose

The terminal is the player-facing interface, preserving the look, sound, and feel of a RobCo terminal. It renders holotape content node by node, executes navigation, captures input, and reports state mutations to the server.

### 4.2 Responsibilities

- Authenticate the real player.
- Present a campaign selection screen when the player belongs to more than one active campaign.
- Fetch holotape content and current campaign state from the API.
- Render nodes with the typewriter/CRT aesthetic, including resolving conditional node variants against current state.
- Capture player interactions: choices, text input from input components, fictional-user authentication.
- Report state mutations (from node entry, choice selection, input submission) to the API.
- Re-fetch state when needed to keep displayed content consistent with the campaign's current state.

### 4.3 Specs

- Renders a single holotape session at a time.
- Each holotape session starts from the campaign's current persisted state — never from a player-specific bookmark.
- Conditional node variants are resolved client-side using the state snapshot fetched from the API.
- Fictional-user logins are validated by the API; fictional credentials are never delivered to the client.
- Player UI text and content remain in Italian.
- Existing engine behaviors (typewriter, sound effects, keyboard navigation, back-history, hidden tape lookup) remain functional.

### 4.4 Constraints

- Must remain installable as a PWA. Offline behavior may degrade gracefully (no auth, no state mutations), but the cached shell must load.
- Must not embed fictional-user credentials or state-condition outcomes that reveal solutions in plain client payloads.
- Must remain backwards-compatible with the existing holotape JSON shape for holotapes that do not declare state.
- Must remain a static-deployable client (served as plain files), even though it now talks to a server.
- No client-side persistence of player progress beyond the active session.

---

## 5. Component: Backoffice (Admin Interface)

### 5.1 Purpose

The backoffice is the admin's tool for authoring holotapes, managing campaigns, controlling user access, and inspecting or editing campaign state.

### 5.2 Responsibilities

- Authenticate the admin.
- Provide a campaign switcher: select which campaign's data is currently being viewed and edited (UI session state, not a global flag).
- Manage campaigns: create, rename, activate/deactivate, delete.
- Manage holotapes inside a campaign: create, edit, delete, duplicate.
- Provide an editor for holotape structure: nodes, choices, fictional users, state declarations, conditional variants, mutations, input components.
- Import holotapes from JSON, registering their declared state variables in the campaign.
- Export holotapes as JSON, including the full state declaration block.
- Inspect campaign state: view all local state per holotape and all global state per campaign with current values and default values.
- Edit individual state values manually.
- Reset state: per variable, per holotape (all locals), per campaign (all globals), or full campaign reset.
- Manage real users: create admins and players, assign players to one or more campaigns, edit role and assignments.

### 5.3 Specs

- The admin sees all campaigns regardless of active/inactive status.
- The current campaign context is a session-local concept; switching it changes which holotapes, state, and assignments are shown but does not modify any persisted data.
- Holotape import accepts a JSON document conforming to the holotape schema (see §8). Conflicting global variable declarations (same key already present in the campaign) preserve the existing campaign value.
- State editing operates only on the campaign currently selected in the admin's session.
- A reset operation always resolves "default value" by reading the state declaration in the holotape's stored JSON.
- All admin write operations require admin authentication.

### 5.4 Constraints

- Must not be exposed to non-admin users. Authorization is enforced server-side; the client surface is incidental.
- Visual style is flexible: it does not need to match the terminal aesthetic. Function over theme.
- Holotape editing must always produce JSON that the terminal engine can render without manual fixup.
- Schema validation is performed server-side; the backoffice surfaces validation errors but cannot bypass them.

---

## 6. Component: API Server

### 6.1 Purpose

The API server is the single source of truth. It enforces authentication, authorization, state semantics, and content integrity. All persistent data is mediated through it.

### 6.2 Responsibilities

- Authenticate real users (admins and players) and issue session credentials.
- Authorize each request: admins can perform backoffice operations; players can only read content they are assigned to and submit state mutations within their active campaigns.
- Serve holotape content to authorized clients, omitting fictional credentials and any other server-only fields.
- Validate fictional-user login attempts against stored holotape content. Never disclose fictional credentials.
- Read and mutate campaign state (local and global) atomically with respect to a single mutation request.
- Validate state mutations against the holotape's declared variable types and (for enums) allowed values.
- Validate holotape JSON on import: schema, internal references (node targets exist), state declarations are well-formed, mutations reference declared variables.
- Expose state reset operations at variable, holotape, campaign-global, and full-campaign scope.
- Resolve player campaign membership on login and return the list of active campaigns available to that player.

### 6.3 Specs

- A single mutation request can describe multiple variable changes; the server applies them as one unit per request.
- The server applies state changes regardless of client-side condition evaluation. The client is not trusted to gate which mutations are emitted; the server validates mutation payloads against the holotape declaration.
- The server is the only system component that reads fictional-user credentials from holotape content. Content delivered to the terminal client has these fields stripped.
- Inactive campaigns are inaccessible to players (read or write) but remain accessible to admins through the backoffice.
- All state read operations return the current value plus the declared default value for each variable.

### 6.4 Constraints

- Must not deliver fictional credentials or other server-only content fields to any client.
- Must validate every holotape import; rejection is preferable to silent acceptance of malformed content.
- Must reject mutation payloads referencing undeclared variables or values outside the declared type.
- Must enforce that admins cannot accidentally affect production campaign state — destructive operations (delete, reset) require explicit confirmation in the request payload.
- Must remain stateless at the request level: any server instance can serve any request, provided it has access to the database.

---

## 7. Domain Model

### 7.1 Entities

```
Campaign ─────┬─── 1..N ──── Holotape ─── 1..N ──── Node
              │                  │
              │                  └── declares ── State Variables (local)
              │
              ├─── 0..N ──── State Variables (global)
              │
              └─── M..N ──── RealUser (Player)

RealUser
  ├── role: admin
  └── role: player
       └── assigned to 0..N campaigns

FictionalUser
  └── belongs to exactly 1 Holotape (embedded in its content)
```

### 7.2 Real User

Real users exist in two roles:

- **Admin**: full access to the backoffice. Not associated with any campaign for play purposes.
- **Player**: can access the terminal. Assigned to zero or more campaigns. Sees only active campaigns they're assigned to.

A player belonging to multiple active campaigns is presented with a campaign selection screen on login.

### 7.3 Fictional User

A fictional user is part of a holotape's narrative content, not a separate entity:

- Has an in-universe username and password.
- Used to gate access to a specific holotape or a specific node within it.
- The password is a narrative puzzle, but it must never leave the server until the player has solved it.
- Multiple real players can independently solve the same fictional-user puzzle.

### 7.4 Campaign

A campaign is a self-contained world:

- Has a name.
- Has an `active` flag: when inactive, players lose access; admins retain access via the backoffice.
- Owns a set of holotapes (each holotape belongs to exactly one campaign).
- Owns a global state namespace shared by all holotapes in it.
- Has a many-to-many relationship with players.

### 7.5 Holotape

A holotape is a single playable unit:

- Belongs to exactly one campaign.
- Imported as a copy: editing or re-importing into another campaign produces an independent entity.
- Declares its local state variables.
- May declare global state variables that, on import, are registered against the campaign if not already present.
- Composed of nodes connected by choices and optionally by input-driven branches.
- Optionally has a root fictional-user login required to enter.

### 7.6 State

Two scopes:

- **Local state**: scoped to a single holotape instance within a campaign. Reset operations at the holotape level affect only this scope.
- **Global state**: scoped to a campaign. Any holotape in the campaign can read or write to it.

State variable types: `boolean`, `number`, `enum`, `string`.

Every state variable has a declared default. Reset operations always restore declared defaults. Defaults are sourced from the holotape's stored JSON, which is the durable source of truth for the schema.

---

## 8. Content Model

### 8.1 Holotape JSON Document

A holotape JSON document declares:

- **Metadata**: title, optional id, optional human-facing labels.
- **Root login** (optional): a fictional-user login required to enter the holotape.
- **State declarations**: under `state.local` and `state.global`. Each variable specifies name, type, and default value. Enums specify allowed values.
- **Nodes**: keyed by id. Each node has text, optional `on_enter` mutations, optional `variants` (conditional content), `choices`, and optional `components` (e.g. input components).

The terminal engine treats the holotape JSON as a renderable graph. The API treats it as a validatable document.

### 8.2 Nodes and Variants

A node has a default text and choices. It may also declare `variants`: an ordered list of conditional alternatives. The first variant whose condition evaluates true is rendered. A `default: true` variant acts as the fallback.

A node may carry an `on_enter` block: a list of state mutations applied when the node becomes the current node.

### 8.3 Choices

A choice has a label, a target node id, and an optional `set` block describing state mutations applied when the choice is selected.

### 8.4 Input Components

A node may include an `input` component: a text field whose submitted value is written into a declared state variable. The component declares branches: an ordered list of conditions evaluated against the submitted value, each pointing to a target node.

### 8.5 Mutations

A mutation is one of:

- `set`: assign a value to a state variable.
- `increment` / `decrement`: change a numeric variable by a fixed amount.
- `toggle`: flip a boolean variable.

Mutations always reference a state variable by scope-qualified name (`local.x` or `global.y`).

### 8.6 Conditions

Conditions are expressed as structured JSON, not as expression strings. The grammar supports:

- Leaf comparison: variable name, operator, value. Operators include `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`.
- Composite: `and` (list), `or` (list), `not` (single nested condition).
- Conditions may be arbitrarily nested.

This shape is generated by the backoffice's visual condition builder and validated by the API on import.

---

## 9. Key Flows

### 9.1 Player Login

1. Player submits real credentials to the API.
2. API authenticates and returns the list of active campaigns the player is assigned to.
3. Terminal client:
   - If zero campaigns available, shows a "no campaigns available" message.
   - If one campaign, enters it directly.
   - If multiple, shows the campaign selection screen.

### 9.2 Starting a Holotape

1. Player selects a holotape from the boot screen of the chosen campaign.
2. Terminal requests the holotape content and the current campaign state from the API.
3. API returns holotape content with fictional credentials stripped, plus the relevant state snapshot.
4. Terminal renders the start node, resolving any variants against the state snapshot.

### 9.3 Fictional-User Login

1. Player encounters a fictional-user login prompt (root or node-level).
2. Player submits a username and a guessed password.
3. Terminal sends the attempt to the API.
4. API checks against the stored holotape content. On success, the server returns the gated content (or a token authorizing access for the remainder of the session). On failure, an error.

### 9.4 State Mutation

1. Player performs an action with associated mutations: enters a node, picks a choice, submits an input.
2. Terminal sends a mutation request to the API specifying the mutations.
3. API validates each mutation against the holotape's declared state schema and applies them atomically.
4. Subsequent reads (by this terminal session or any other player's session in the same campaign) observe the new values.

### 9.5 Backoffice Authoring

1. Admin authenticates.
2. Admin selects a campaign as their working context.
3. Admin manages campaigns, holotapes, users, and state within that context.
4. Changes are persisted directly through API write operations.

### 9.6 Import and Export

- **Export**: the backoffice requests the canonical JSON for a holotape from the API. The export contains everything needed to reconstruct the holotape in another campaign, including state declarations.
- **Import**: the backoffice submits a holotape JSON. The API validates the document. On success, local state variables are registered against the new holotape instance; global state variables are registered against the campaign only if they don't already exist (existing values are preserved).

### 9.7 State Reset

- **Variable reset**: a single variable returns to its declared default.
- **Holotape reset**: all local variables for that holotape return to defaults.
- **Campaign-global reset**: all global variables in the campaign return to defaults.
- **Full campaign reset**: holotape-level reset for each holotape plus campaign-global reset.

In all cases the source of defaults is the holotape JSON stored by the API.

---

## 10. Cross-Cutting Constraints

- **Italian language**: All UI, content, and labels remain in Italian. Admin and player interfaces alike.
- **Aesthetic preservation**: Terminal visuals, sounds, and interactions must remain faithful to the current Fallout RobCo aesthetic. Behavioral changes are acceptable; visual regressions are not.
- **Backward-compatible content**: Existing holotape JSON files (without state declarations) must continue to play when imported. Absent state declarations imply an empty state schema.
- **Security boundaries**: Fictional credentials, full state condition payloads, and any server-only flags must never appear in client-bound responses.
- **Atomic mutations**: A mutation request either fully applies or has no effect.
- **No silent failures**: Validation failures (import, mutation, login) must return clear errors. Silent acceptance of malformed input is forbidden.

---

## 11. Nice to Have

These are explicitly out of scope for the initial design but worth considering for later iterations.

- **Visual node graph editor** in the backoffice: a Twine-style canvas showing nodes as boxes with edges drawn between them.
- **Terminal-themed backoffice**: present the authoring tool in the same CRT aesthetic.
- **Holotape preview** inside the backoffice: render a holotape in an embedded terminal view without leaving the editor.
- **State snapshots**: capture the current campaign state as a named snapshot and restore it later.
- **Holotape templates**: pre-built skeletons for common holotape patterns (single-node log, branching narrative, password puzzle).
- **Audio/sound asset management**: upload and reference per-holotape sound effects via the backoffice instead of static files.
- **Player analytics**: which nodes are visited, which fictional puzzles are solved, where players abandon a holotape.
- **Soft delete and history**: keep deleted holotapes recoverable; track edit history.
- **Inline media support**: images, embedded audio clips inside node content.
- **Cross-holotape state references**: explicit, declared references from one holotape to global variables declared by another, with import-time validation.
- **Concurrent admin editing**: optimistic locking for holotape edits when multiple admins might collaborate.
- **Real-time state updates**: terminal sessions reactively reflect campaign state changes triggered by other players, without requiring node re-entry.
