# WishCycle Autopsy

> **Multimodal Packaging X-Ray, Responsible AI Guardrails & MRF Truckload Simulator**  
> Built for **SLAY HACKS 2026** (Submission Deadline: **Dec 25, 2026 @ 4:00 PM CST**)

Wish-cycling costs U.S. recycling facilities **\$3.5B+/year** in extra sorting labor, ruined bales, landfilled rejected truckloads, and equipment fires (NWRA). Single-label trash-sorting AI apps make this *worse* by looking at a multi-part grocery item (e.g., a PET bottle with a PVC shrink sleeve, foil seal, and small loose PP cap) and outputting **"Plastic — recycle it!"**

**WishCycle Autopsy** pairs **multimodal AI packaging extraction** with a **strict deterministic municipal rulebook gate**:
- **AI extracts** physical sub-components, estimated weights, visual evidence, and uncertainty flags (*Gemini / Claude / OpenAI*).
- **Responsible AI guardrails** strip any unauthorized AI recycling verdicts, downgrade hallucinated material codes to `UNKNOWN_COMPOSITE`, clamp invalid numbers, and confidence-cap occluded/uncertain parts (`< 75%`) to `VERIFY MANUALLY`.
- **Deterministic city rulebooks** (Seattle, Austin, NYC, Chicago, San Francisco) issue every final verdict, calculate a **damage-weighted Clean-Stream Score (0–100, A+–F)**, and simulate **1,000 ten-ton truckloads**!

![WishCycle Autopsy — Exploded Packaging X-Ray & Responsible AI Audit](screenshots/01-ai-xray-and-responsible-ai-audit.png)

---

## Reproducible Benchmarks & Tests

- **20 / 20 unit tests passing** (`npm test`): **12** core engine/physics/OFF parser tests + **8** adversarial AI guardrail tests.
- **120-decision A/B benchmark** (`npm run eval` → [eval/RESULTS.md](eval/RESULTS.md)):

| Metric | Naive 6-Class Sorter | WishCycle Autopsy |
| :--- | ---: | ---: |
| **Product-city decisions mis-routed into recycling** | **85 / 120** (70.8%) | **0 / 120** (0.0% rule violations)* |
| **Sub-component contamination traps flagged** | 0 / 151 | **151 / 151** (100%) |
| **Products whose verdict/score changes by US city** | 0 / 24 | **16 / 24** |
| **Median rulebook autopsy latency** | ~200–2,000 ms (vision) | **0.0031 ms** (p95: 0.0169 ms) |

*\*Honest limitation:* 0.0% rule violations holds on our 24 structured packaging specs. Live Vision AI and Open Food Facts v3 lookups are never blindly trusted — hallucinated codes downgrade to `UNKNOWN_COMPOSITE` and parts with `< 75%` confidence or occluded views require `VERIFY MANUALLY`.

---

## Key Features

1. **AI Photo X-Ray (Live BYO-Key + 3 Zero-Key Cached AI Traces):** Upload any real photo using **Gemini 2.5 Flash**, **Claude Sonnet**, or **OpenAI GPT-4o-mini** (key kept strictly in browser `sessionStorage`), or click any of the **3 cached AI traces** showcasing live guardrail catches:
   - *Iced Matcha Cafe Cup:* strips an unauthorized AI `RECYCLE` verdict + flags `71% VERIFY` sip lid.
   - *Rotisserie Chicken Clamshell:* downgrades hallucinated `THERMAL_PAPER_LABEL` → `UNKNOWN_COMPOSITE`.
   - *Conditioner Pump Bottle:* flags occluded under-collar foil seal (`48% VERIFY`).
2. **Responsible AI Extraction Audit Panel:** Shows exact provider, model, latency, guardrail flags, per-part confidence bars, visual evidence quotes, and collapsible JSON inspection.
3. **Hybrid AI Label Parser:** Uses your configured LLM when present, falling back seamlessly to our same-shape deterministic taxonomy parser when offline or keyless.
4. **Exploded Packaging X-Ray (SVG Graph):** Interactive node-link diagram with municipal citations, **`Blind to Naive AI`** warnings, **`VERIFY MANUALLY`** pills, and single-part **`Apply Fix`** actions.
5. **Clean-Stream Score (0–100, A+–F) + 1-Click `Fix My Bin`:** Default Dorm Bin jumps **42 (F) → 100 (A+)**, cutting contamination **19.5% → 0.0%** and flipping a 10-ton truckload from **−\$1,212 (Rejected Landfill) → +\$429 (Clean Bale)** (**\$1,641 swing/load**).
6. **Truckload Ripple Simulator:** Seeded 1,000-run Monte Carlo across `25–500` rooms with lithium-ion fire hazard detection.
7. **Same Bin, 5 U.S. Cities + Leaderboard + PNG Share Card:** Compare Seattle (SPU), Austin (ARR), NYC (DSNY), Chicago (Blue Cart), and San Francisco (Recology); post your dorm score (`localStorage`); download a **1200×630 PNG Share Card**.
8. **30-Second WishCycle Trap Quiz & Cleaner Swaps:** Playable 5-item *WishCycle IQ* challenge + instant lower-damage packaging alternatives.

---

## Quick Start

```bash
npm install
npm test            # Run all 20 deterministic + AI guardrail tests
npm run eval        # Regenerate 120-decision A/B benchmark scorecard
npm run typecheck   # Verify zero TypeScript errors
npm run build       # Production static bundle (dist/)
npm run dev         # Start local server at http://localhost:5173
```

### Deploy Live (1-Click Vercel)
Includes `vercel.json` for instant zero-config static deployment — connect the GitHub repo on Vercel (or run `npx vercel --prod`). Zero backend secrets needed!

---

## Architecture

```
wishcycle-autopsy/
├── src/core/
│   ├── aiAutopsy.ts       # Multi-provider Vision/Text AI + strict Responsible AI guardrail gate
│   ├── engine.ts          # Autopsy, bin scoring, Monte Carlo simulator, swaps, leaderboard
│   ├── cities.ts          # 5 US municipal rulebooks + rejection thresholds + tip fees
│   ├── products.ts        # 24 multi-part real grocery fixtures + 3 bin presets
│   ├── openFoodFacts.ts   # Live Open Food Facts v3 client + deterministic label fallback
│   ├── economics.ts       # NWRA $3.5B cost constants, grade scale, Mulberry32 PRNG
│   └── types.ts           # Strict TypeScript schemas & DataOrigin truth badges
├── src/components/        # AutopsyGraph, AiAuditPanel, AiConfigModal, TruckSimulator, Quiz, ShareCard
├── tests/
│   ├── core.test.ts       # 12 deterministic engine & parser tests
│   └── ai_guardrails.test.ts # 8 adversarial AI guardrail tests
├── eval/run_eval.ts       # Reproducible 120-decision benchmark -> eval/RESULTS.md
├── screenshots/           # Ready-to-upload Devpost screenshots
├── vercel.json            # Zero-config static deployment
└── DEVPOST_SUBMISSION.md  # Complete 7-section SLAY HACKS submission copy + 2:30 video script
```

## License
MIT License — see [LICENSE](LICENSE).
