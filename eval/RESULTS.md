# WishCycle Autopsy — Reproducible Benchmark Scorecard

> Generated deterministically by `npm run eval` (`eval/run_eval.ts`).  
> Compares **WishCycle Autopsy** (component-level + city-rulebook graph) against a **Naive 6-Class Single-Material Sorter** (TrashNet / basic photo-classifier baseline) across **24 curated real-world grocery products × 5 US cities = 120 product-city decisions**.

## Headline Results

| Metric | Naive 6-Class Sorter | WishCycle Autopsy |
| :--- | ---: | ---: |
| **Product-city decisions mis-routed into recycling** | **85 / 120** (70.8%) | **0 / 120** (0.0% rule violations)* |
| **Sub-component contamination traps flagged** | 0 / 151 (blind to caps, sleeves, seals, springs) | **151 / 151** (100%) |
| **Products whose verdict/score changes by US city** | 0 / 24 (ignores municipal rules) | **16 / 24** |
| **MRF contamination cost surfaced (1× each item)** | $0.00 | **$85.90** |
| **Median autopsy latency** | N/A (vision inference ~200–2,000 ms) | **0.0034 ms** (p95: 0.0173 ms) |

*\*Honest limitation note:* WishCycle achieves 0.0% rule violations **on its structured packaging component specs**. Live Open Food Facts API entries occasionally lack sub-component tags; when missing, WishCycle explicitly downgrades to `UNKNOWN_COMPOSITE` ("When in doubt, leave it out") rather than guessing.

## Per-City Breakdown

| City | Naive Baseline Mis-Routes | Sub-Component Traps Flagged | Contamination Cost Flagged |
| :--- | ---: | ---: | ---: |
| Seattle, WA | 17 / 24 | 29 | $15.83 |
| Austin, TX | 17 / 24 | 31 | $18.42 |
| New York City, NY | 17 / 24 | 30 | $17.32 |
| Chicago, IL | 17 / 24 | 31 | $19.20 |
| San Francisco, CA | 17 / 24 | 30 | $15.13 |
