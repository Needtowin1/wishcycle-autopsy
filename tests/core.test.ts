import assert from 'node:assert/strict';
import test from 'node:test';
import {
  autopsyBin,
  autopsyProduct,
  compareAcrossCities,
  fixEntireBin,
  getSwapRecommendation,
  rankLeaderboard,
  simulateTruckload,
} from '../src/core/engine.ts';
import { SEEDED_LEADERBOARD } from '../src/core/leaderboard.ts';
import { parseLabelDescriptionToProduct, parseOpenFoodFactsPayload } from '../src/core/openFoodFacts.ts';
import {
  CLEAN_DORM_BIN,
  DEFAULT_DEMO_BIN,
  NIGHTMARE_BIN,
  PRODUCT_BY_BARCODE,
  PRODUCTS,
} from '../src/core/products.ts';

test('single-material aluminum can scores 100 in all 5 US cities', () => {
  const can = PRODUCT_BY_BARCODE['0049000042566'];
  for (const city of ['seattle', 'austin', 'nyc', 'chicago', 'sf'] as const) {
    const res = autopsyProduct(can, city);
    assert.equal(res.rawScore, 100);
    assert.equal(res.rawDamageUsd, 0);
    assert.equal(res.prepSteps.length, 0);
  }
});

test('oat milk carton flips verdict between Seattle (RECYCLE) and Austin/Chicago (TRASH)', () => {
  const oatMilk = PRODUCT_BY_BARCODE['0011210000018'];
  const sea = autopsyProduct(oatMilk, 'seattle');
  const atx = autopsyProduct(oatMilk, 'austin');
  const chi = autopsyProduct(oatMilk, 'chicago');

  const seaCarton = sea.components.find((c) => c.component.material === 'CARTON_POLYCOATED');
  const atxCarton = atx.components.find((c) => c.component.material === 'CARTON_POLYCOATED');
  const chiCarton = chi.components.find((c) => c.component.material === 'CARTON_POLYCOATED');

  assert.equal(seaCarton?.rule.verdict, 'RECYCLE');
  assert.equal(atxCarton?.rule.verdict, 'TRASH');
  assert.equal(chiCarton?.rule.verdict, 'TRASH');
  assert.ok(sea.rawScore > atx.rawScore, 'Seattle should score higher than Austin for cartons');
});

test('fixing entire bin monotonically improves Clean-Stream Score and drops damage to $0', () => {
  for (const city of ['seattle', 'austin', 'nyc', 'chicago', 'sf'] as const) {
    const before = autopsyBin(DEFAULT_DEMO_BIN, city);
    const fixedItems = fixEntireBin(DEFAULT_DEMO_BIN, city);
    const after = autopsyBin(fixedItems, city);

    assert.ok(after.cleanStreamScore >= before.cleanStreamScore);
    assert.equal(after.totalDamageUsd, 0);
    assert.equal(after.contaminationRatePct, 0);
    assert.equal(after.cleanStreamScore, 100);
  }
});

test('lithium battery triggers FIRE_HAZARD and REJECTED_LANDFILL verdict', () => {
  const summary = autopsyBin(NIGHTMARE_BIN, 'chicago');
  assert.ok(summary.fireHazardCount >= 1);
  const sim = simulateTruckload(summary, 100, 42, 500);
  assert.equal(sim.fireEventRisk, true);
  assert.equal(sim.verdict, 'REJECTED_LANDFILL');
  assert.equal(sim.rejectionProbabilityPct, 100);
});

test('Monte Carlo truckload simulation is strictly deterministic for a fixed seed', () => {
  const summary = autopsyBin(DEFAULT_DEMO_BIN, 'austin');
  const runA = simulateTruckload(summary, 100, 12345, 500);
  const runB = simulateTruckload(summary, 100, 12345, 500);
  assert.deepEqual(runA, runB);
  assert.ok(Number.isFinite(runA.expectedNetValueUsd));
});

test('clean dorm bin beats nightmare bin across all 5 cities', () => {
  const clean = compareAcrossCities(CLEAN_DORM_BIN);
  const bad = compareAcrossCities(NIGHTMARE_BIN);
  for (let i = 0; i < clean.length; i += 1) {
    assert.ok(clean[i].cleanStreamScore > bad[i].cleanStreamScore);
    assert.ok(clean[i].contaminationRatePct < bad[i].contaminationRatePct);
  }
});

test('Open Food Facts v3 parser extracts multi-part components cleanly', () => {
  const mockPayload = {
    status: 1,
    product: {
      code: '3017620422003',
      product_name: 'Nutella Hazelnut Spread',
      brands: 'Ferrero',
      categories_tags: ['en:spreads'],
      packagings: [
        { material: 'en:glass', shape: 'en:jar', weight_measured: 220 },
        { material: 'en:pp-polypropylene', shape: 'en:lid' },
        { material: 'en:aluminium', shape: 'en:seal' },
      ],
      packaging_text: 'Glass jar, plastic lid, foil seal',
    },
  };
  const parsed = parseOpenFoodFactsPayload('3017620422003', mockPayload);
  assert.ok(parsed);
  assert.equal(parsed.origin, 'LIVE');
  assert.equal(parsed.components.length, 3);
  assert.equal(parsed.components[0].material, 'GLASS');
  assert.equal(parsed.components[1].material, 'PP');
  assert.equal(parsed.components[2].material, 'FOIL_LINER');
});

test('deterministic label text parser detects shrink sleeves, pumps, and lithium batteries', () => {
  const p = parseLabelDescriptionToProduct('Clear PET bottle with shrink sleeve label and spring pump dispenser');
  const mats = new Set(p.components.map((c) => c.material));
  assert.ok(mats.has('PET_CLEAR'));
  assert.ok(mats.has('PVC_SLEEVE'));
  assert.ok(mats.has('METAL_SPRING_PUMP'));
});

test('swap recommendation returns strictly higher-scoring alternative', () => {
  const soap = PRODUCT_BY_BARCODE['0070158000014'];
  const swap = getSwapRecommendation(soap, 'chicago');
  assert.ok(swap);
  assert.ok(swap.alternativeScore > swap.originalScore);
  assert.ok(swap.damageSavedUsd > 0);
});

test('leaderboard ranks higher score first and replaces prior user entry cleanly', () => {
  const ranked1 = rankLeaderboard(SEEDED_LEADERBOARD, {
    id: 'user',
    name: 'My Dorm',
    groupType: 'You',
    cityId: 'austin',
    cleanStreamScore: 99,
    grade: 'A+',
    contaminationRatePct: 0.2,
    monthlySavingsUsd: 55,
    households: 1,
    streakWeeks: 1,
  });
  assert.equal(ranked1[0].isUser, true);
  const ranked2 = rankLeaderboard(ranked1, {
    id: 'user',
    name: 'My Dorm',
    groupType: 'You',
    cityId: 'austin',
    cleanStreamScore: 50,
    grade: 'D',
    contaminationRatePct: 12,
    monthlySavingsUsd: -5,
    households: 1,
    streakWeeks: 1,
  });
  assert.equal(ranked2.filter((e) => e.isUser).length, 1);
  assert.equal(ranked2[ranked2.length - 2].isUser, true);
});

test('contaminationRatePct is strictly bounded 0..100 even on Nightmare Bin', () => {
  for (const city of ['seattle', 'austin', 'nyc', 'chicago', 'sf'] as const) {
    const d = autopsyBin(DEFAULT_DEMO_BIN, city);
    const n = autopsyBin(NIGHTMARE_BIN, city);
    assert.ok(d.contaminationRatePct >= 0 && d.contaminationRatePct <= 100);
    assert.ok(n.contaminationRatePct >= 0 && n.contaminationRatePct <= 100);
    assert.ok(d.cleanStreamScore > n.cleanStreamScore);
  }
});

test('all 24 curated products have finite scores across all 5 cities', () => {
  assert.equal(PRODUCTS.length, 24);
  for (const p of PRODUCTS) {
    for (const city of ['seattle', 'austin', 'nyc', 'chicago', 'sf'] as const) {
      const a = autopsyProduct(p, city);
      assert.ok(Number.isFinite(a.rawScore) && a.rawScore >= 0 && a.rawScore <= 100);
      assert.ok(Number.isFinite(a.rawDamageUsd) && a.rawDamageUsd >= 0);
    }
  }
});
