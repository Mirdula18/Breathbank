# Models — every formula and constant Breathbank uses

All of this lives in `src/domain/` as pure, deterministic, fully tested TypeScript.
Each constant in code carries `// Source: docs/MODELS.md §N`. Values marked
**[verify in Phase 1]** must be checked against the cited source before they are
committed; record the check in §10.

---

## 1. Inputs from Open-Meteo (see DATA_SOURCES.md)

Hourly, `Asia/Kolkata`, `past_days=1`, `forecast_days=2`:
`pm2_5, pm10, nitrogen_dioxide, ozone, sulphur_dioxide, carbon_monoxide` (µg/m³) and
weather `temperature_2m, relative_humidity_2m, wind_speed_10m, boundary_layer_height`.

The domain receives a parsed `HourlySeries` (arrays of `number | null` indexed by hour)
and a `now: Date`. Missing values stay `null`; functions never coerce `null` to 0.

## 2. CPCB National AQI (`domain/aqi`)

Breakpoints (CPCB). Sub-index by linear interpolation within the band:
`I = (I_hi − I_lo)/(B_hi − B_lo) × (C − B_lo) + I_lo`.

| Band | AQI | PM2.5 24h | PM10 24h | NO₂ 24h | SO₂ 24h | O₃ 8h | CO 8h (mg/m³) |
|---|---|---|---|---|---|---|---|
| Good | 0–50 | 0–30 | 0–50 | 0–40 | 0–40 | 0–50 | 0–1.0 |
| Satisfactory | 51–100 | 31–60 | 51–100 | 41–80 | 41–80 | 51–100 | 1.1–2.0 |
| Moderate | 101–200 | 61–90 | 101–250 | 81–180 | 81–380 | 101–168 | 2.1–10 |
| Poor | 201–300 | 91–120 | 251–350 | 181–280 | 381–800 | 169–208 | 10.1–17 |
| Very Poor | 301–400 | 121–250 | 351–430 | 281–400 | 801–1600 | 209–748 | 17.1–34 |
| Severe | 401–500 | 251–380 | 431–510 | 401–520 | 1601–2620 | 749–1000 | 34.1–50 |

Rules:
- Averaging: 24-h rolling mean for PM2.5, PM10, NO₂, SO₂; 8-h rolling mean for O₃, CO.
- A sub-index needs ≥ 16 valid hours in its 24-h window (≥ 6 of 8 for 8-h pollutants).
- Overall AQI = max sub-index; needs ≥ 3 sub-indices, one of them PM2.5 or PM10.
  Otherwise return `Result.err('insufficient-data')` and the UI shows raw values.
- Gaps between bands (e.g. 30 → 31): a concentration belongs to the lowest band whose
  upper bound it does not exceed (`C ≤ B_hi`), using the next band's `B_lo` = previous `B_hi`
  for interpolation continuity.
- Above the top breakpoint → AQI 500, displayed "500+".
- CO: Open-Meteo gives µg/m³ → divide by 1000.
- **Indicative hourly index** (for timelines and verdicts only): the same breakpoints applied
  to the hourly PM2.5 value, labelled "indicative hourly index — CPCB AQI is a 24-h average".

## 3. Inhalation rates (`domain/dose/inhalationRates.ts`)

Source: US EPA *Exposure Factors Handbook* (2011), Chapter 6, **Table 6-2** "Recommended
Short-Term Exposure Values for Inhalation (males and females combined)", mean, m³/min.

| App age band | EFH group used | Sleep | Sedentary | Light | Moderate | High |
|---|---|---|---|---|---|---|
| `infant` (<1) | Birth to <1 | 3.0E−3 | 3.1E−3 | 7.6E−3 | 1.4E−2 | 2.6E−2 |
| `toddler` (1–2) | 1 to <2 | 4.5E−3 | 4.7E−3 | 1.2E−2 | 2.1E−2 | 3.8E−2 |
| `child_3_5` | 3 to <6 | 4.3E−3 | 4.5E−3 | 1.1E−2 | 2.1E−2 | 3.7E−2 |
| `child_6_10` | 6 to <11 | 4.5E−3 | 4.8E−3 | 1.1E−2 | 2.2E−2 | 4.2E−2 |
| `teen_11_15` | 11 to <16 | 5.0E−3 | 5.4E−3 | 1.3E−2 | 2.5E−2 | 4.9E−2 |
| `youth_16_20` | 16 to <21 | 4.9E−3 | 5.3E−3 | 1.2E−2 | 2.6E−2 | 4.9E−2 |
| `adult_21_40` | 31 to <41 | 4.6E−3 | 4.3E−3 | 1.2E−2 | 2.7E−2 | 4.9E−2 |
| `adult_41_60` | 41 to <51 | 5.0E−3 | 4.8E−3 | 1.3E−2 | 2.8E−2 | 5.2E−2 |
| `senior_61_70` | 61 to <71 | 5.2E−3 | 4.9E−3 | 1.2E−2 | 2.6E−2 | 4.7E−2 |
| `senior_71_plus` | 71 to <81 | 5.3E−3 | 5.0E−3 | 1.2E−2 | 2.5E−2 | 4.7E−2 |

Default intensity by activity kind (user can override per block):

| Kind | Intensity |
|---|---|
| `sleep` | sleep |
| `home`, `office`, `school`, `ride` (passenger in car/bus/metro/auto, riding a two-wheeler) | sedentary |
| `chores`, `errand`, `walk`, `play_light` | light |
| `brisk_walk`, `cycle`, `yoga_outdoor` | moderate |
| `sport`, `run`, `play_active` | high |

## 4. Where the person is: microenvironment concentration (`domain/dose/microenvironment.ts`)

For hour `h` and block place:

| Place | Concentration C(h) |
|---|---|
| `outdoor` | `C_out(h)` = hourly PM2.5 |
| `transit` | `C_out(h) × f_mode` |
| `home` | `C_home(h)` from the Home Air model (§6) |
| `indoor_other` (office/school) | `C_out(h) × F_bldg`, `F_bldg` = 0.35 with filtration, 0.65 without **[verify in Phase 1]** |

Transit factors `f_mode` — **illustrative defaults, labelled as such in the UI**
**[verify in Phase 1 against on-road exposure studies, e.g. Goel et al. 2015, Delhi,
Atmospheric Environment]**:

| Mode | f_mode | Mode | f_mode |
|---|---|---|---|
| walk | 1.1 | bus (non-AC) | 1.1 |
| cycle | 1.1 | bus (AC) | 0.8 |
| two-wheeler | 1.2 | car, windows open | 1.0 |
| auto-rickshaw (CNG) | 1.3 | car, AC recirculation | 0.6 |
| metro | 0.6 | | |

If verification shows materially different relative ordering, update the table, the
tests and `§10` in the same commit.

## 5. Dose and WHO-day (`domain/dose/dose.ts`)

A day = 24 one-hour slots (local 00:00–24:00 of the selected date). Each block is split
into per-hour minute shares.

```
doseUg(member)   = Σ_blocks Σ_hours  C(h, place) × IR(age, intensity) × minutes(block ∩ h)
whoDayUg(member) = Σ_blocks Σ_hours  15         × IR(age, intensity) × minutes(block ∩ h)
whoDayMultiple   = doseUg / whoDayUg
```

- 15 µg/m³ = WHO 2021 Air Quality Guideline, 24-h PM2.5.
- `whoDayMultiple` equals the breathing-weighted mean exposure ÷ 15, so it is independent
  of body size and directly comparable between members.
- A block over an hour with `C = null` contributes nothing and the member gets a
  `partial: true` flag (UI: "incomplete data for HH:00").
- Routine validation: blocks may not overlap; total ≤ 1440 min; gaps auto-filled.

## 6. Home Air model (`domain/homeAir/massBalance.ts`)

Single-zone mass balance, integrated with six 10-minute steps per hour using the exact
exponential solution for constant inputs (stable for any loss rate, unlike explicit Euler):

```
dC_in/dt = P·a·C_out − (a + k + Q/V)·C_in
```

| Symbol | Meaning | Default |
|---|---|---|
| `P` | PM2.5 penetration factor | 0.8 **[verify: Chen & Zhao 2011, Atmos. Environ. review of I/O ratios]** |
| `k` | deposition rate | 0.2 h⁻¹ **[verify, same source]** |
| `a` | air-exchange rate by window state | sealed 0.3, normal 1.0, open 4.0 h⁻¹ **[verify]** |
| `Q` | purifier CADR | user value, m³/h (CFM × 1.699); 0 when off |
| `V` | room volume | area m² × ceiling m (default 3.0 m) |

- Initial `C_in(00:00)` = steady state for hour 0: `P·a·C_out / (a + k + Q/V)`.
- Output per hour: mean of the six sub-step values.
- **Invariants (property-tested):** `C_in ≥ 0`; increasing `Q` never increases `C_in`;
  with `Q = 0` and constant `C_out`, steady state ≤ `P·C_out`.
- **ACH** from purifier = `Q / V`. **Sizing check** (AHAM / US EPA guidance):
  `CADR_cfm ≥ (2/3) × area_ft²` (area_ft² = m² × 10.764) → pass, or "short by X CFM".
- Indoor sources (cooking, incense, mosquito coils, smoking) are **not quantified** in v1;
  they appear as qualitative "Also worth doing" items.

## 7. Swap engine (`domain/swaps/`)

Each generator is a pure function `(ctx: SwapContext) => SwapCandidate[]`.
`SwapCandidate = { id, kind, activityId?, memberIds, apply(routine, home) → {routine, home},
effort: 'easy'|'some'|'hard', basis: BasisId }`.
Impact is **never computed inside a generator**: `evaluateSwap` re-runs the full ledger
with the swap applied and diffs it — one source of truth.

| Kind | Applies to | What it does | Kept if |
|---|---|---|---|
| `time_shift` | outdoor blocks with a flex window | moves the block to the start hour (within flex) with the lowest mean `C_out` | Δdose ≥ 10 % of the block and ≥ 5 µg |
| `departure_shift` | transit blocks | ±60 min within the member's allowed range | same |
| `mode_shift` | transit blocks | each feasible alternative mode; duration from §9 speeds | ΔCO₂ < 0 **or** Δdose < 0 |
| `carpool` | car transit | occupants 2–4 → CO₂ ÷ occupants | ΔCO₂ ≤ −0.2 kg |
| `errand_batch` | ≥ 2 errand blocks by car/two-wheeler | one tour in the cleanest common hour | ΔCO₂ < 0 |
| `move_indoors` | high-intensity outdoor blocks with no acceptable window | place → `indoor_other` | Δdose ≥ 20 % of block |
| `seal_windows` | home hours where `C_out` is in the top third of the day | window state → sealed | household Δdose ≥ 1 % |
| `ventilate_clean_hours` | the 2 cleanest daytime hours where `C_out < C_in` | window state → open | Δdose ≤ 0 |
| `purifier_schedule` | homes with a purifier | on for occupied hours, sleep first | household Δdose ≥ 1 % |

Swaps only target blocks and hours that start after `now` (past hours of today are fixed).

Errand tour distance (labelled estimate): longest round trip + one-way distance of each other errand.

**Score (ranking):**
```
score = Σ_members w_m × (−ΔdoseUg_m / whoDayUg_m) + 0.05 × (−ΔCO2Kg)
w_m = 1.5 if age band ≤ child_6_10, senior_61_70+, or any sensitivity; else 1.0
score × effortFactor   (easy 1.0, some 0.85, hard 0.7)
```
A swap with Δdose > 0 and ΔCO₂ < 0 (or the reverse) is tagged `trade_off` and shown with
both arrows. Swaps sharing an `activityId` belong to one exclusivity group.

## 8. Outdoor verdicts (`domain/verdicts/`)

Using the indicative hourly index over the block and MoHFW/NCDC 2024 advisory:

| Band during block | General | Sensitive (child ≤ 10, senior 61+, pregnancy, asthma/COPD/heart) |
|---|---|---|
| Good / Satisfactory | go | go |
| Moderate | go | go, keep it light |
| Poor | avoid prolonged or heavy exertion | prefer clean window or indoors |
| Very Poor | avoid outdoor activity, esp. morning and late evening | stay indoors |
| Severe | stay indoors | stay indoors |

Mask guidance (qualitative): from Very Poor upward, a well-fitted N95/N99; cloth and
surgical masks are flagged as inadequate for fine particles (US EPA). No masks for under-2s.

## 9. CO₂ and travel speeds (`domain/impact/`)

India GHG Program (WRI India, TERI, CII), *India Specific Road Transport Emission Factors*
(2015). "Representative" values — the source is a stakeholder-consultation document.

| Mode | kg CO₂ | per |
|---|---|---|
| car petrol (< 1400 cc) | 0.130 | vehicle-km |
| car diesel (< 1600 cc) | 0.131 | vehicle-km |
| SUV petrol (< 3000 cc) | 0.197 | vehicle-km |
| two-wheeler (100–125 cc) | 0.0325 | vehicle-km |
| auto-rickshaw CNG | 0.10768 | vehicle-km |
| bus, non-AC | 0.02187 | passenger-km (TERI, Delhi) |
| bus, AC | 0.03359 | passenger-km (TERI, Delhi) |
| metro | 0.02929 | passenger-km (TERI, Delhi Metro, grid incl. renewables) |
| walk, cycle | 0 | — |

Average door-to-door speeds for mode-shift durations (illustrative, user-editable):
walk 5, cycle 12, two-wheeler 25, car 22, auto 20, bus 15, metro 30 km/h (incl. access).

## 10. Verification log

| Item | Source checked | Value confirmed / changed | Date | By |
|---|---|---|---|---|
| CPCB breakpoints | CPCB AQI calculator / NAQI report | | | |
| EFH Table 6-2 | EPA EFH 2011 Ch. 6 | confirmed as above | 2026-11-28 | planning |
| P, k, a | Chen & Zhao 2011 | | | |
| F_bldg | | | | |
| f_mode | | | | |
| Metro & bus CO₂ | TERI, *Per passenger emission in Delhi — different modes* | metro 29.29, bus AC 33.59, bus non-AC 21.87 g/pkm | 2026-11-29 | build |
