# Accessibility & UI — Breathbank

Target: **WCAG 2.2 AA**, zero axe violations, fully usable by keyboard and screen reader,
reflows at 320 CSS px, works at 200 % zoom.

## 1. Page structure

- One `<h1>` per view; headings in order; landmarks `header`, `nav`, `main`, `footer`.
- Skip link "Skip to ledger" as the first focusable element.
- `<html lang="en">`; any Hindi output wrapped in `<span lang="hi">`/`<p lang="hi">`.
- Document title updates per view: "Ledger — Breathbank".
- On view change, focus moves to the view's `<h1>` (tabindex -1).

## 2. Design tokens (`src/styles/index.css`)

Text and surfaces (contrast measured):

| Token | Light | Dark | Contrast |
|---|---|---|---|
| `--bg` | #FFFFFF | #111418 | — |
| `--text` | #1A1D21 | #E8EAED | 16.9:1 / 15.3:1 |
| `--text-muted` | #4A5260 | #A9B0BB | 7.9:1 / 8.5:1 |
| `--accent` (links, focus) | #0B6E99 | #6CC4EA | 5.7:1 / 9.4:1 |

AQI band badges (text on badge background ≥ 4.5:1):

| Band | Background | Text | Ratio | Icon |
|---|---|---|---|---|
| Good | #1E7B34 | #FFFFFF | 5.3:1 | ● leaf |
| Satisfactory | #9ACD5A | #14210A | 9.0:1 | ◐ |
| Moderate | #F2D13A | #2A2200 | 10.5:1 | ▲ |
| Poor | #F08A24 | #2A1400 | 7.0:1 | ◆ |
| Very Poor | #C62828 | #FFFFFF | 5.6:1 | ✕ |
| Severe | #7A1630 | #FFFFFF | 10.6:1 | ⬢ |

Light badges are below 3:1 against the page, so **every badge has a 1 px border in its
text colour** (meets 1.4.11 non-text contrast) and always shows the **band name in text**
plus a distinct icon shape. Colour is never the only signal (1.4.1).

Stacked dose bars use band-independent **patterns** (solid, diagonal, dots, cross-hatch)
per place (home, indoor-other, outdoor, transit) plus inline labels for segments ≥ 12 %.

## 3. Components

| Component | Requirements |
|---|---|
| Location search | ARIA 1.2 combobox: `role=combobox`, `aria-expanded`, `aria-controls`, `aria-activedescendant`; ↑/↓/Enter/Escape; options are real `role=option` with click and key support (no lint suppression needed) |
| Swap switch | `<button role="switch" aria-checked>` with visible label = swap title; change announced in a polite live region: "Moved Kabir's football to 3 pm. Kabir's dose −140 µg (−22 %)." |
| Exclusive swaps | disabled switch has `aria-describedby` → reason text |
| Dialog (BYOK, settings) | native `<dialog>` with `showModal()`; labelled by its heading; focus returns to trigger; Escape closes |
| Disclosure ("How we calculated this") | `<details><summary>` |
| Charts (bars, lines) | `<figure>` with `<figcaption>`; SVG `role="img"` + `aria-label` summary; adjacent **"Show as table"** toggle with a real `<table>` (caption, `scope` on headers) |
| Home Lab inputs | native `<input type=range>` paired with a number input; `aria-valuetext` with units ("4.0 air changes per hour") |
| Forms | visible `<label>` for every field; errors via `aria-describedby` + `aria-invalid`; error summary at top on submit with links to fields |
| Loading | skeletons with `aria-busy="true"` on the region; status text in live region |
| Toasts | `role="status"`; never the only place an error appears |

## 4. Interaction

- Every action reachable by keyboard; logical tab order; no keyboard traps.
- Visible focus ring: 2 px `--accent` outline + 2 px offset (≥ 3:1 against neighbours).
- Target size ≥ 24 × 24 CSS px (2.5.8); primary buttons 44 px tall.
- No hover-only content; tooltips avoided in favour of inline text.
- `prefers-reduced-motion`: bar/line transitions disabled.
- `prefers-color-scheme` honoured; manual theme toggle in settings.
- No time limits; AI rate-limit messages tell users when they can retry.

## 5. Content

- Plain language (aim ≤ grade 8); units always written out on first use
  ("µg — micrograms").
- Numbers formatted with `Intl.NumberFormat('en-IN')`; times "5 pm" in English, "शाम 5 बजे"
  in Hindi template output.
- Abbreviations (AQI, CPCB, CADR, ACH) have an `<abbr title>` on first use per view.

## 6. Testing

- Component: `vitest-axe` `expect(await axe(container)).toHaveNoViolations()` in every
  component test.
- E2E: `@axe-core/playwright` on every screen in light/dark, 360 px and 1280 px.
- Manual before each submission (log below): NVDA + Firefox, VoiceOver + Safari (iOS),
  keyboard-only full journey, 200 % zoom, 320 px reflow, Windows high-contrast mode.

| Date | Check | Result | Notes |
|---|---|---|---|
| | NVDA + Firefox | | |
| | VoiceOver iOS | | |
| | Keyboard-only | | |
| | 200 % zoom / 320 px | | |
