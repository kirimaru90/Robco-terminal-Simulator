## MODIFIED Requirements

### Requirement: Secret-name input on the terminal-list screen
The terminal-list screen (mounted from a selected campaign) SHALL include a text input field and a submit mechanism (Enter key or a button labelled `[ CARICA ]`) positioned below the visible terminal list. The input SHALL be labelled or accompanied by the placeholder text `INSERISCI NOME ARCHIVIO`. The input SHALL be present regardless of whether any hidden terminals exist on the server (its presence does not reveal whether hidden terminals exist).

The terminal-list screen consumes `GET /campaigns/:id/terminals` and SHALL tolerate BOTH the legacy bare-array response and the new object wrapper `{ terminals, visitedHiddenTerminals }` (reading the visible terminals from `response.terminals` when present, otherwise from the response when it is an array). When the wrapper supplies a non-empty `visitedHiddenTerminals` list, the secret-name input MAY be backed by the CRT-styled autocomplete defined in the `hidden-terminal-autocomplete` capability; when that list is absent or empty (including the legacy array shape), the input SHALL render as the plain field described here. The autocomplete is a recall convenience only and SHALL NOT alter the submission contract: the input SHALL always accept arbitrary free text submitted via the unchanged `by-hidden-id` lookup.

#### Scenario: Input rendered on the terminal-list screen
- **WHEN** the terminal-list screen successfully loads the list of visible terminals for a campaign
- **THEN** a text input with placeholder `INSERISCI NOME ARCHIVIO` and a `[ CARICA ]` button SHALL appear below the terminal-selection buttons

#### Scenario: Input present when the visible list is empty
- **WHEN** `GET /campaigns/:id/terminals` returns no visible terminals (an empty bare array, or a wrapper whose `terminals` is empty)
- **THEN** the secret-name input SHALL still be rendered

#### Scenario: Response shape does not change the submission contract
- **WHEN** the response is the new `{ terminals, visitedHiddenTerminals }` wrapper
- **THEN** submitting the input SHALL still issue `GET /campaigns/<campaignId>/terminals/by-hidden-id/<value>` with the trimmed input value, identical to the legacy-array case
