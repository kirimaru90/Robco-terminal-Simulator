# CRT Phosphor Wave Effect — Implementation Guide

A vertical phosphor brightness-wave animation for existing CRT terminal components, with a live controls panel. The effect layers entirely on top of existing markup without modifying it.

---

## Default Parameter Values

| Parameter | Value |
|---|---|
| Min brightness | `0.20` |
| Max brightness | `0.80` |
| Min wave width | `0.5` |
| Max wave width | `2.5` |
| Wave count | `5` |
| Speed | `0.6` |
| Vignette strength | `1.0` |

---

## Step 1 — Container setup

The terminal container needs `position: relative` and `overflow: hidden`. Inject three absolutely-positioned overlay divs as direct children via JS (not hardcoded in HTML), all with `pointer-events: none` and stacked z-indices above the content:

```css
/* Scanlines */
.crt-scanlines {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    0deg,
    transparent, transparent 2px,
    rgba(0,0,0,0.15) 2px, rgba(0,0,0,0.15) 4px
  );
  pointer-events: none;
  z-index: 2;
}

/* Vignette */
.crt-vignette {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 3;
  /* background set dynamically — see Step 4 */
}

/* Flicker */
.crt-flicker {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 4;
  animation: crt-greentint 0.1s steps(1) infinite;
}

@keyframes crt-greentint {
  0%, 91%, 94%, 97%, 100% { background: transparent; }
  92% { background: rgba(20, 80, 20, 0.04); }
  95% { background: rgba(20, 80, 20, 0.06); }
  98% { background: rgba(20, 80, 20, 0.03); }
}
```

All text content inside the terminal needs `position: relative` and a z-index above the overlays (`z-index: 5`).

---

## Step 2 — Prepare text rows

Walk every line of text inside the terminal. Wrap each **line** (not each character) in a `div.crt-line` block element if not already one. Add a `data-row` index attribute to each, counting from `0`.

> Do not wrap individual characters — the wave is applied per row for performance and visual correctness.

```js
const rows = [];
terminal.querySelectorAll('.crt-line').forEach((el, i) => {
  el.dataset.row = i;
  rows.push(el);
});
const totalRows = rows.length;
```

---

## Step 3 — Wave engine

Spawn `N` wave objects (N = wave count param), each with randomized properties within the configured ranges:

```js
function spawnWaves(params) {
  const { count, speedMin, speedMax, widthMin, widthMax, totalRows } = params;
  return Array.from({ length: count }, () => ({
    row:   rand(0, totalRows),
    speed: rand(speedMin, speedMax) * (Math.random() < 0.5 ? 1 : -1),
    width: rand(widthMin, widthMax),
  }));
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}
```

**Per-frame update** — run inside `requestAnimationFrame`. For every row element at index `ri`:

```js
function gaussian(dist, width) {
  return Math.exp(-(dist * dist) / (2 * width * width));
}

function tick(t, rows, waves, params) {
  const { totalRows, brightnessMin, brightnessMax } = params;

  for (let ri = 0; ri < rows.length; ri++) {
    const el = rows[ri];
    if (!el) continue;

    let maxG = 0;
    for (const wave of waves) {
      const pos  = ((wave.row + t * wave.speed) % totalRows + totalRows) % totalRows;
      const dist = Math.min(Math.abs(ri - pos), totalRows - Math.abs(ri - pos));
      const g    = gaussian(dist, wave.width);
      if (g > maxG) maxG = g;
    }

    const brightness = brightnessMin + (brightnessMax - brightnessMin) * maxG;
    const opacity    = 0.42 + 0.58 * maxG;
    const glow       = maxG > 0.4
      ? `0 0 ${(maxG * 6).toFixed(1)}px rgba(R,G,B,${(maxG * 0.4).toFixed(2)})`
      : 'none';

    el.style.opacity    = opacity.toFixed(3);
    el.style.filter     = `brightness(${brightness.toFixed(3)})`;
    el.style.textShadow = glow;
  }
}
```

Replace `R,G,B` with the terminal's phosphor color triplet (e.g. `77,255,145` for green, `255,176,0` for amber).

**Full rAF loop with cleanup:**

```js
let rafHandle;

function startLoop(rows, waves, params) {
  function frame() {
    tick(performance.now() / 1000, rows, waves, params);
    rafHandle = requestAnimationFrame(frame);
  }
  rafHandle = requestAnimationFrame(frame);
}

function destroy() {
  cancelAnimationFrame(rafHandle);
}
```

---

## Step 4 — Vignette

Set the vignette overlay's background dynamically so the strength slider can update it without touching CSS:

```js
function setVignette(strength) {
  vignetteEl.style.background =
    `radial-gradient(ellipse at center, transparent 48%, rgba(0,0,0,${strength.toFixed(2)}) 100%)`;
}

// Initialize
setVignette(1.0);
```

---

## Step 5 — Controls panel

Render a panel outside the terminal with the following sliders. On any slider change, respawn all wave objects with the new parameter ranges. The vignette slider updates `setVignette()` directly without respawning.

| Label | ID | Min | Max | Step | Default |
|---|---|---|---|---|---|
| Min brightness | `s-bmin` | 0.1 | 0.8 | 0.01 | **0.20** |
| Max brightness | `s-bmax` | 0.5 | 2.0 | 0.01 | **0.80** |
| Min wave width | `s-wmin` | 0.5 | 6.0 | 0.1 | **0.5** |
| Max wave width | `s-wmax` | 2.0 | 20.0 | 0.5 | **2.5** |
| Wave count | `s-wcount` | 1 | 8 | 1 | **5** |
| Speed | `s-speed` | 0.2 | 3.0 | 0.1 | **0.6** |
| Vignette strength | `s-vignette` | 0.0 | 1.0 | 0.01 | **1.0** |

```js
const sliders = [
  ['s-bmin',    'brightnessMin'],
  ['s-bmax',    'brightnessMax'],
  ['s-wmin',    'widthMin'],
  ['s-wmax',    'widthMax'],
  ['s-wcount',  'count'],
  ['s-speed',   'speed'],
];

sliders.forEach(([id, key]) => {
  document.getElementById(id).addEventListener('input', function () {
    params[key] = parseFloat(this.value);
    waves = spawnWaves(params);
  });
});

document.getElementById('s-vignette').addEventListener('input', function () {
  setVignette(parseFloat(this.value));
});
```

---

## Step 6 — Phosphor color

Accept the phosphor color as a parameter — do not hardcode green. Expose it as a CSS custom property or a JS config value:

```js
const PHOSPHOR = {
  green: '77,255,145',
  amber: '255,176,0',
  white: '220,220,200',
  blue:  '100,180,255',
};
```

Use the chosen triplet everywhere: `text-shadow` glow and the flicker `rgba` tint in `@keyframes crt-greentint`.

---

## Step 7 — Font toggle (optional)

If the terminal supports font switching, toggle a class on the container element and keep font stacks as CSS classes:

```css
.font-sharetech { font-family: 'Share Tech Mono', 'Courier New', monospace; }
.font-fixedsys  { font-family: 'Fixedsys Excelsior', 'Courier New', monospace; }
```

> **Note:** Fixedsys is a Windows system bitmap font and is not available on Google Fonts. For reliable cross-platform rendering use [Fixedsys Excelsior](https://github.com/kika/fixedsys) as a self-hosted webfont (TTF available on GitHub), or fall back to Share Tech Mono.

---

## Constraints

- No external dependencies — vanilla JS and CSS only
- Do not modify existing terminal font, layout, or color rules
- The rAF loop must cancel cleanly on unmount — always expose a `destroy()` method that calls `cancelAnimationFrame(rafHandle)`
- Sliders respawn waves with fresh randomized values within the updated range — they do not adjust a global multiplier on existing waves
- All overlay divs must be injected via JS so the function is portable across any terminal component
