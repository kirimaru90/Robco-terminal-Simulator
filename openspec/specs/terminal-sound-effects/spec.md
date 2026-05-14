### Requirement: Sound helpers with graceful fallback
The engine SHALL expose two internal factory functions. `createSound(path)` returns a zero-argument play function for one-shot sounds. `createLoopSound(path)` returns an object with `start()` and `stop()` methods for continuous looping sounds. In both cases, if the audio file at `path` is unavailable, if the browser prevents playback, or if any media-element API call throws synchronously, the returned function(s) SHALL do nothing and SHALL NOT throw or log any error.

#### Scenario: One-shot sound file present — play is called
- **WHEN** `createSound(path)` is called with a valid, accessible file path
- **AND** the returned play function is invoked
- **THEN** the audio clip SHALL begin playback from the start

#### Scenario: One-shot sound file absent — play is called
- **WHEN** `createSound(path)` is called with a path that resolves to a missing file
- **AND** the returned play function is invoked
- **THEN** no error SHALL be thrown
- **THEN** no unhandled promise rejection SHALL propagate to the console

#### Scenario: Loop sound start and stop
- **WHEN** `createLoopSound(path)` is called with a valid file path
- **AND** `start()` is called on the returned object
- **THEN** the audio clip SHALL loop continuously
- **WHEN** `stop()` is subsequently called
- **THEN** playback SHALL cease and the position SHALL reset to the beginning

#### Scenario: Browser autoplay policy blocks playback
- **WHEN** the browser's autoplay policy rejects an `Audio.play()` promise
- **THEN** the rejection SHALL be silently caught
- **THEN** the engine SHALL continue normally with no visible or console-level error

---

### Requirement: Startup sound on boot screen initialisation
The engine SHALL play the startup sound once at the beginning of `initBoot()`. The sound SHALL be loaded from `suoni/init.mp3`. If the file is absent or playback is blocked, `initBoot()` SHALL continue normally with no error.

#### Scenario: Startup sound plays on page load
- **WHEN** the page loads and `window.onload` fires `initBoot()`
- **THEN** the startup sound SHALL play once at the start of `initBoot()`
- **THEN** the boot screen UI SHALL render normally regardless of whether the sound played

#### Scenario: Startup sound plays on return to boot screen
- **WHEN** `initBoot()` is called again (e.g., via a "[ Torna al menu ]" button)
- **THEN** the startup sound SHALL play again

#### Scenario: Startup sound file absent
- **WHEN** `suoni/init.mp3` does not exist
- **THEN** `initBoot()` SHALL complete normally with no error or console warning

---

### Requirement: Data-terminal sound on file selection
The engine SHALL play the data-terminal sound once at the start of `loadServerFile()`, before the fetch begins, while the "ESTRAZIONE DATI IN CORSO…" loading indicator is visible. The data-terminal sound SHALL be loaded from `suoni/data_terminal.mp3`. `startSystem()` SHALL no longer play the data-terminal sound.

#### Scenario: Data-terminal sound plays when a file is selected
- **WHEN** the user selects a terminal file from the boot menu
- **AND** `loadServerFile` is invoked
- **THEN** the data-terminal sound SHALL play once immediately, before the fetch
- **THEN** the loading indicator "ESTRAZIONE DATI IN CORSO…" SHALL be visible while the sound plays

#### Scenario: Data-terminal sound does not play in startSystem
- **WHEN** `startSystem()` is called after a successful file load
- **THEN** `dataTerminalSound()` SHALL NOT be called inside `startSystem`

#### Scenario: Data-terminal sound file absent
- **WHEN** `suoni/data_terminal.mp3` does not exist
- **THEN** `loadServerFile()` SHALL complete normally with no error or console warning

---

### Requirement: Typing sound loop scoped to renderNode
The typing sound loop SHALL start at the entry of `renderNode()` and stop when the `typeWriterHTML` callback fires (before `showChoices`). The typing sound SHALL NOT be started in `startSystem()` or in button click handlers. The typing sound SHALL only play when `renderNode` is invoked directly, ensuring it is always tied to visible text being typed.

#### Scenario: Typing sound starts when a node begins rendering
- **WHEN** `renderNode(nodeId, node)` is called
- **THEN** `typingSound.start()` SHALL be called at the entry of `renderNode`
- **THEN** the typing animation SHALL begin for that node's text

#### Scenario: Typing sound stops when typing completes
- **WHEN** `typeWriterHTML` finishes rendering the node text
- **THEN** `typingSound.stop()` SHALL be called before `showChoices` renders the buttons

#### Scenario: Typing sound does not start in startSystem
- **WHEN** `startSystem()` is called
- **THEN** `typingSound.start()` SHALL NOT be called inside `startSystem`

#### Scenario: Typing sound does not start on button click
- **WHEN** the user clicks a `.choice-btn`
- **THEN** the click handler SHALL NOT call `typingSound.start()`
- **THEN** the typing sound SHALL only start once `renderNode` is subsequently invoked

---

### Requirement: Typing sound suppressed during login screens
The typing sound SHALL NOT play while a login screen is displayed. When a node requires authentication and the user is not yet logged in, `loadNode` shows the login view without invoking `renderNode`, so the typing sound loop SHALL remain silent. After the correct password is submitted and `renderNode` is called, the typing sound SHALL start normally.

#### Scenario: Typing sound silent when login is required and user is not authenticated
- **WHEN** `loadNode` is called for a node with a `login` block
- **AND** the user is not already logged in
- **THEN** the login screen SHALL be displayed
- **THEN** `typingSound.start()` SHALL NOT be called

#### Scenario: Typing sound starts after successful login
- **WHEN** the user submits the correct password on the login screen
- **AND** `renderNode` is subsequently called for the protected node
- **THEN** `typingSound.start()` SHALL be called at the entry of `renderNode`
- **THEN** the typing animation SHALL play normally

#### Scenario: Typing sound silent when root login is required at system start
- **WHEN** `loadServerFile` finds a top-level `login` block in the terminal data
- **AND** the user is not already logged in
- **THEN** the login screen SHALL be displayed before `startSystem` is called
- **THEN** `typingSound.start()` SHALL NOT be called until `renderNode` is invoked after login success

---

### Requirement: Hover sound on choice buttons
Every `.choice-btn` element created during `showChoices` SHALL have a `mouseenter` listener that plays the hover sound.

#### Scenario: Hover sound on button mouseenter
- **WHEN** the user moves the pointer over a `.choice-btn`
- **THEN** the hover sound SHALL play

#### Scenario: Hover sound file absent
- **WHEN** `suoni/hover.mp3` does not exist
- **THEN** hovering over `.choice-btn` elements SHALL produce no error
