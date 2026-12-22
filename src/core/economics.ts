import { GradeLetter } from './types.ts';

/**
 * Industry benchmark figures grounded in NWRA & EPA published reports:
 * - National Waste & Recycling Association (NWRA): ~$3.5B/yr US recycling contamination cost
 *   breakdown: extra sorting labor ($1.2B), reduced material value ($1.1B),
 *   landfilled rejected loads ($0.8B), equipment damage & fires ($0.6B).
 * - Typical modern single-stream MRF processing cost: $70–$110+/ton;
 *   blended commodity values: $75–$118/ton (varies by city & market cycle).
 */
export const NWRA_BENCHMARKS = {
  annualUsContaminationCostBillions: 3.5,
  sortingLaborBillions: 1.2,
  reducedMaterialValueBillions: 1.1,
  landfillRejectionBillions: 0.8,
  equipmentDamageAndFiresBillions: 0.6,
  /** Approximate CO2e emissions difference per metric ton landfilled vs cleanly recycled */
  co2eTonsPerTonLandfilledVsRecycled: 2.3,
  /** Average household curbside recycling weight per week (kg) */
  avgHouseholdWeeklyKg: 5.4,
  /** Typical single-stream collection truckload capacity (short tons) */
  truckCapacityTons: 10.0,
} as const;

export function scoreToGrade(score: number): GradeLetter {
  if (score >= 96) return 'A+';
  if (score >= 92) return 'A';
  if (score >= 88) return 'A-';
  if (score >= 84) return 'B+';
  if (score >= 80) return 'B';
  if (score >= 76) return 'B-';
  if (score >= 70) return 'C+';
  if (score >= 62) return 'C';
  if (score >= 50) return 'D';
  return 'F';
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Deterministic Mulberry32 PRNG for reproducible Monte Carlo simulations
 * (same pattern as FinVantage's seeded 5,000-path simulator).
 */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Box-Muller normal sample using seeded RNG */
export function sampleNormal(rng: () => number, mean: number, stdDev: number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  const z = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  return mean + z * stdDev;
}
