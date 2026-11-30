# LinkedIn post — draft (edit numbers and links before posting)

---

Every winter, my feed fills with AQI screenshots. 400. 450. "Severe." And then… what?
Should my nephew skip football? Is the metro actually better for my lungs, or only for CO₂?

For **#PromptWars Virtual Challenge 6** I built **Breathbank** — a ledger of the smog each
person in a household breathes in, worked out from the live forecast, with swaps that show
exactly what each change is worth.

🫁 **Two footprints for every choice**: inhaled PM2.5 dose (per person, age- and
activity-adjusted using EPA inhalation rates) and CO₂ (India-specific emission factors).
📏 **WHO-day**: "6.2× WHO-day" — compared with breathing the same day at the WHO guideline.
🏠 **Home Air Lab**: an hour-by-hour indoor PM2.5 model — windows, purifier, room size.
🇮🇳 Pan-India, live Open-Meteo/CAMS data, CPCB AQI computed in the app.

**AI tools and who did what**
• **Claude Code** built the app from a set of spec files (PRD, formulas, architecture,
  security, testing) — prompt-driven development, phase by phase with quality gates.
• **Gemini** (`gemini-3.5-flash-lite`) runs inside the app for two narrow jobs: turning
  "describe your day" into a draft routine, and explaining swaps in English or Hindi.
• **By hand**: the concept, every formula and constant checked against its source
  (CPCB, EPA, WHO, MoHFW, India GHG Program), the guardrails, and accessibility review.

**Architecture**: React + Vite, frontend-only on Cloudflare Pages. "Code computes, AI
words": every number comes from a live API or a tested pure function; a guard rejects any
number Gemini wasn't given. No key? The app still works fully.

**Prompt evolution**: v1 → v{N}: {one-line lesson, e.g. "stopped the model converting
µg to mg by removing units from the context and adding them in the template"}.

**Quality**: strict CSP (no unsafe-inline, Trusted Types), bring-your-own-key held in
memory, {N} tests incl. property and mutation tests, axe-clean WCAG 2.2 AA.

🔗 App: {LIVE_URL}
💻 Code: {REPO_URL}
🎥 Demo: {VIDEO_URL}

#PromptWars #GenAI #Gemini #ClaudeCode #AirQuality #CleanAir #BuildInPublic #India
@Hack2skill @Google for Developers
