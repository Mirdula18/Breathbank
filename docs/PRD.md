# Product Requirements — Breathbank

> **Spend your air wisely.** A daily ledger of the smog each person in your household
> breathes in, and the swaps that cut it.

## 1. Problem

Every winter, cities across India sit under severe smog. Families see an AQI number, but
the number doesn't tell them what to *change*, or whether a change is worth it: "If I move
my son's football from 5 pm to 3 pm, how much difference does that make?" "Is the metro
really better for my lungs than the car, or only for CO₂?" "Should I open the windows
this afternoon or keep them shut?"

Existing tools show **concentrations**. People make decisions about **activities**. The
missing link is *dose*: how much pollution a specific person takes in, given where they
are, for how long, and how hard they are breathing.

## 2. Concept

Breathbank turns the live hourly forecast into two numbers for every choice:

| Footprint | Meaning | Unit |
|---|---|---|
| **Lung footprint** | PM2.5 the person inhales | µg, and "× WHO-day" |
| **Carbon footprint** | CO₂ the choice emits | kg |

The main screen is a **ledger**, not a dashboard: each member's day is broken into
activity blocks, each block "spends" dose, and a set of **swaps** can be switched on to
see the ledger shrink live. A **Home Air Lab** shows what windows and a purifier do to
indoor air, hour by hour.

**WHO-day** = the dose the same person would inhale over the same 24 h of activities if
the air were at the WHO 2021 24-hour PM2.5 guideline (15 µg/m³). "Aarav: 6.2× WHO-day"
is age- and activity-adjusted, easy to grasp, and needs no invented health score.

## 3. Goals and non-goals

**Goals**
- G1: Show any household in India its per-person inhaled dose for today/tomorrow from
  live data, in under 60 seconds from first load.
- G2: Make every recommendation a quantified swap: what to do, why (live numbers),
  dose saved, CO₂ saved, source of the rule.
- G3: Make indoor choices tangible through an interactive Home Air Lab.
- G4: Work fully without a Gemini key; Gemini adds natural-language input and richer,
  bilingual (English/Hindi) explanations.

**Non-goals (v1)**: accounts, push notifications, maps/routing, ground-station ingestion,
indoor sensor integration, a free-form chatbot, medical diagnosis.

## 4. Personas and their key question

| Persona | Key question Breathbank answers with numbers |
|---|---|
| Parent with young children | "Park at 5 pm costs 38 % of Aarav's WHO-day; at 2 pm it costs 14 %." |
| Senior citizen | "Moving Nani's walk from 6:30 am to 1 pm cuts her walk dose by 61 %." |
| Commuter / professional | "Metro instead of car: −2.1 kg CO₂, −18 % commute dose; leave at 9:30 instead of 8:30: −12 %." |
| Student | "Football at 5 pm vs 3 pm: Kabir inhales 140 µg more — that's most of his day's outdoor dose." |
| Mixed household | One ledger, per-member bars, swaps that help several members ranked higher. |

(Numbers above are illustrative of the *format*; real values come from live data.)

## 5. Screens

1. **Start** — location (search / "Use my location" / 8 quick-pick cities) + household:
   load a **sample household**, **build** members and day manually, or **describe your day**
   in plain words (AI, needs key) → editable preview → confirm.
2. **Ledger** (home screen after setup) — header with live AQI (CPCB, estimated), band,
   dominant pollutant, source + timestamps; per-member stacked dose bar vs the WHO-day
   line; household totals (dose, CO₂); outdoor verdicts per member.
3. **Swaps** — ranked cards with a switch each; switching recomputes the ledger and shows
   the delta; trade-off cards (CO₂ down but dose up, or the reverse) are flagged.
4. **Home Air Lab** — inputs: room area, ceiling height, purifier CADR (m³/h or CFM),
   hourly window state (sealed/normal/open) and purifier on/off; output: indoor vs outdoor
   PM2.5 curve (SVG + data table), purifier sizing verdict, air changes per hour.
5. **My day** — summary card: dose before/after, CO₂ before/after, accepted swaps; actions:
   copy text, Web Share, download `.ics` of time-bound swaps, print.
6. **Settings** — Gemini key (BYOK dialog), AI language (English/हिन्दी), model choice,
   clear all local data, about & data sources.

## 6. User stories and acceptance criteria

### US-1 Location (pan-India)
- AC1 Search uses Open-Meteo Geocoding, `countryCode=IN`, debounced 300 ms, ARIA combobox.
- AC2 "Use my location" asks permission only on click; coordinates rounded to 2 dp.
- AC3 Coordinates outside India's bounding box → message + search stays available.
- AC4 Quick-picks: Delhi, Mumbai, Kolkata, Chennai, Bengaluru, Lucknow, Patna, Guwahati.
- AC5 Last location stored locally (can be cleared in Settings).

### US-2 Household and routine
- AC1 1–6 members; each: nickname (≤ 24 chars), age band (10 bands, `docs/MODELS.md §3`),
  sensitivities (asthma, COPD, heart disease, pregnancy, none).
- AC2 Each member's day is a list of activity blocks: kind, start, duration, place
  (home / indoor-other / outdoor / transit), intensity (auto from kind, editable),
  and for transit: mode + distance km. Gaps are filled as "home, sedentary"; 22:00–06:00
  defaults to sleep.
- AC3 Flex window per outdoor block ("can move between __ and __") used by time-shift swaps.
- AC4 Feasible commute modes per member (e.g. metro available?) used by mode swaps.
- AC5 Home: floor area of main room, ceiling height (default 3.0 m), purifier (none / CADR),
  default window habit, building filtration at office/school (yes/no).
- AC6 Eight sample households (`docs/TEST_SCENARIOS.md`) load in one click.
- AC7 All data stays in `localStorage` (excluding the key); "Clear my data" wipes it.

### US-3 Describe your day (AI)
- AC1 Textarea ≤ 600 chars; Hindi/English input accepted.
- AC2 Gemini returns a structured routine (`docs/AI_DESIGN.md §4.1`); shown in an
  **editable preview table**; nothing is applied until the user presses "Use this day".
- AC3 Unparsed fragments are listed back to the user ("I couldn't place: …").
- AC4 Without a key the textarea is replaced by a short prompt to add one, plus the
  manual builder.

### US-4 Live air header
- AC1 Shows CPCB AQI (24-h rolling, estimated), band label + icon + colour, dominant
  pollutant, PM2.5 now, and an "indicative hourly index" sparkline for the day.
- AC2 Shows "Source: CAMS global forecast via Open-Meteo", model hour (IST), fetch time,
  and "Model estimate (~45 km grid), not a station reading" with a link to CPCB.
- AC3 Auto-refresh every 30 min while visible; stale banner if data > 90 min old.

### US-5 Ledger
- AC1 Per member: total dose µg, × WHO-day, stacked bar by block (colour + pattern + label),
  biggest-contributor callout.
- AC2 Household: total dose, total CO₂ (kg) from transit blocks.
- AC3 Outdoor verdict per member and outdoor block (go / prefer window HH–HH / move indoors)
  using CPCB band + MoHFW 2024 advisory rules (`docs/MODELS.md §8`).
- AC4 Every bar has an equivalent table (screen readers, print).
- AC5 Day toggle **Today / Tomorrow**; past hours of today use the forecast's past values
  and are shaded "already happened" (swaps only target future hours).

### US-6 Swaps
- AC1 Generated deterministically (`docs/MODELS.md §7`); max 12 shown, ranked by score.
- AC2 Card: title, who it helps, **why** (live numbers), **impact** (Δdose µg and %,
  ΔCO₂ kg), effort tag, basis/source, "How we calculated this" disclosure.
- AC3 Toggling recomputes the ledger in < 50 ms and announces the change politely.
- AC4 Mutually exclusive swaps (same activity) cannot both be on; the UI explains why.
- AC5 With AI on, `why` text comes from Gemini (validated); otherwise from templates.
- AC6 Qualitative swaps (N95 mask, avoid incense, exhaust fan while cooking) are shown in
  a separate "Also worth doing" group, clearly marked "not counted in dose".

### US-7 Home Air Lab
- AC1 Sliders/inputs are native, labelled, keyboard operable; results update live.
- AC2 Curve of indoor vs outdoor PM2.5 for 24 h + table; indoor/outdoor ratio; ACH.
- AC3 Purifier check: rated CADR vs ⅔ × floor area (ft²) rule → pass/short by X.
- AC4 "Apply to my day" writes the schedule into the home settings used by the ledger.
- AC5 An honest "Plants" note: helpful for mood, not measurably for PM2.5.

### US-8 My day summary & export
- AC1 Before/after dose and CO₂; accepted swaps list; data source + timestamp.
- AC2 Copy, Web Share (when supported), `.ics` download for time-bound swaps, print CSS.

### US-9 Settings & BYOK
- AC1 Native `<dialog>`; key input `type=password`, `autocomplete=off`; "Remember for
  this tab" (sessionStorage) checkbox; "Forget key".
- AC2 Key validated with a minimal call; errors never echo the key.
- AC3 AI language English/Hindi; model `gemini-3.5-flash-lite` (default) or
  `gemini-3.8-flash`; both from a config constant.

## 7. Non-functional requirements

| Area | Target |
|---|---|
| Performance | Initial JS ≤ 120 KB gzip; LCP ≤ 2.0 s on 4G mid-range; ledger recompute ≤ 50 ms |
| Reliability | No blank screens; every failure has a message and a next step |
| Security | `SECURITY.md`; CSP without `'unsafe-inline'`; zero secrets in repo |
| Privacy | No accounts, no analytics, no names sent to AI (nicknames only, coords 2 dp) |
| Accessibility | WCAG 2.2 AA; zero axe violations; full keyboard; 320 px reflow |
| Browsers | Last 2 versions of Chrome, Edge, Firefox, Safari; Android Chrome; iOS Safari |

## 8. Requirement traceability (challenge brief → feature)

| Brief requirement | Breathbank feature |
|---|---|
| Live outdoor AQ from free public API | Open-Meteo AQ + weather fetched at runtime |
| No mock / LLM-generated AQI | CPCB AQI computed in `domain/aqi`; AI schemas have no numeric fields |
| Source name + timestamp | Live air header + footer on every screen |
| Low-emission routines | Time-shift, departure-shift, mode-shift, carpool, errand-batching swaps |
| Indoor guidance | Home Air Lab, ventilation & purifier swaps, sealing tips, honest plants note |
| Why + impact for each action | Every swap: why, Δdose, ΔCO₂, basis, calculation disclosure |
| Personalised to household | Members, ages, sensitivities, routines, home, feasible modes |
| Personas | Sample households for parent, senior, commuter, student |
| Pan-India | Geocoding + geolocation + quick-picks across 8 regions |
| Desktop & mobile | Mobile-first responsive; tested at 360 px and 1280 px |
