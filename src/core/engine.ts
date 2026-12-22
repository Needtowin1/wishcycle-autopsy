import { CITIES, CITY_LIST } from './cities.ts';
import { clamp, createSeededRng, NWRA_BENCHMARKS, sampleNormal, scoreToGrade } from './economics.ts';
import { PRODUCT_BY_BARCODE, PRODUCTS } from './products.ts';
import {
  BinItem,
  BinSummary,
  BinVerdict,
  CityId,
  ComponentAutopsy,
  LeaderboardEntry,
  Product,
  ProductAutopsy,
  SwapRecommendation,
  TruckSimulationResult,
  TruckVerdict,
} from './types.ts';

/** Convert raw damage USD per item into a punchy, damage-weighted 0–100 Clean-Stream Score */
export function damageToItemScore(damageUsd: number, fireHazard: boolean): number {
  if (fireHazard && damageUsd > 0) return clamp(Math.round(25 - damageUsd * 5), 0, 18);
  // 0 damage = 100; $0.58 shrink sleeve = ~76; $1.15 tangler = ~52; $2.00 = ~16
  const penalty = damageUsd * 42;
  return clamp(Math.round(100 - penalty), 0, 100);
}

/**
 * Deterministic single-product autopsy against a municipal rulebook.
 * Evaluates every packaging sub-component independently and tracks prep fixes.
 */
export function autopsyProduct(
  product: Product,
  cityId: CityId,
  fixedComponentIds: ReadonlySet<string> | string[] = [],
): ProductAutopsy {
  const city = CITIES[cityId];
  const fixedSet = fixedComponentIds instanceof Set ? fixedComponentIds : new Set(fixedComponentIds);

  let totalWeightGrams = 0;
  let recyclableWeightGrams = 0;
  let rawContamWeightGrams = 0;
  let currentContamWeightGrams = 0;
  let rawDamageUsd = 0;
  let currentDamageUsd = 0;
  let trapCount = 0;
  let fireHazardUnfixed = false;
  let hasAnyFireHazard = false;

  const components: ComponentAutopsy[] = product.components.map((comp) => {
    const rule = city.rules[comp.material];
    const needsAction = rule.verdict !== 'RECYCLE';
    const isFixed = !needsAction || fixedSet.has(comp.id);

    const rawDmg = needsAction ? rule.damageCostUsd : 0;
    const preppedDmg = 0;
    const activeDmg = isFixed ? preppedDmg : rawDmg;

    totalWeightGrams += comp.weightGrams;
    if (rule.verdict === 'RECYCLE' || rule.verdict === 'PREP_AND_RECYCLE') {
      recyclableWeightGrams += comp.weightGrams;
    }

    // Physical contamination mass = actual unprepped component weight (never exceeds total bin weight!)
    const rawContam = needsAction ? comp.weightGrams : 0;
    rawContamWeightGrams += rawContam;
    if (!isFixed) currentContamWeightGrams += rawContam;

    rawDamageUsd += rawDmg;
    currentDamageUsd += activeDmg;

    if (comp.material === 'LITHIUM_BATTERY') {
      hasAnyFireHazard = true;
      if (!isFixed) fireHazardUnfixed = true;
    }

    const naiveMissedTrap = needsAction && product.naiveSaysRecycleWhole;
    if (needsAction && (comp.hiddenTrap || naiveMissedTrap)) {
      trapCount += 1;
    }

    const preppedVerdict: BinVerdict = rule.verdict === 'PREP_AND_RECYCLE' ? 'RECYCLE' : rule.verdict;

    return {
      component: comp,
      rule,
      preppedVerdict,
      rawDamageUsd: rawDmg,
      preppedDamageUsd: preppedDmg,
      naiveMissedTrap,
      isFixed,
    };
  });

  const rawScore = damageToItemScore(rawDamageUsd, hasAnyFireHazard);
  const preppedScore = 100;
  const currentScore = damageToItemScore(currentDamageUsd, fireHazardUnfixed);

  const prepSteps = components
    .filter((c) => c.rule.verdict !== 'RECYCLE')
    .map((c) => {
      const scoreWithout = damageToItemScore(rawDamageUsd - c.rawDamageUsd, false);
      const approxGain = Math.max(1, scoreWithout - rawScore);
      return {
        componentId: c.component.id,
        componentName: c.component.name,
        instruction:
          c.rule.prepStep ??
          `Separate ${c.component.name} into ${c.rule.verdict === 'DROP_OFF' ? 'drop-off' : 'trash'}.`,
        savesUsd: Number(c.rawDamageUsd.toFixed(2)),
        scoreGain: approxGain,
        verdictAfter: c.preppedVerdict,
        risk: c.rule.risk,
      };
    })
    .sort((a, b) => b.savesUsd - a.savesUsd);

  const naiveWouldContaminate =
    product.naiveSaysRecycleWhole && components.some((c) => c.rule.verdict !== 'RECYCLE');

  const needsCount = prepSteps.length;
  const ruleSummary =
    needsCount === 0
      ? `All ${components.length} part${components.length === 1 ? '' : 's'} recycle cleanly in ${city.name}.`
      : `${needsCount} of ${components.length} part${components.length === 1 ? '' : 's'} require prep or removal in ${city.name}.`;

  return {
    product,
    city,
    components,
    rawScore,
    rawGrade: scoreToGrade(rawScore),
    preppedScore,
    preppedGrade: scoreToGrade(preppedScore),
    currentScore,
    currentGrade: scoreToGrade(currentScore),
    totalWeightGrams: Number(totalWeightGrams.toFixed(1)),
    recyclableWeightGrams: Number(recyclableWeightGrams.toFixed(1)),
    contaminationWeightGrams: Number(currentContamWeightGrams.toFixed(1)),
    rawDamageUsd: Number(rawDamageUsd.toFixed(2)),
    currentDamageUsd: Number(currentDamageUsd.toFixed(2)),
    prepSteps,
    hasHiddenTrap: trapCount > 0,
    trapCount,
    fireHazard: fireHazardUnfixed,
    naiveWouldContaminate,
    ruleSummary,
  };
}

/**
 * Deterministic contamination-to-score formula for a full household/dorm bin.
 * Mirrors MRF cliff-edge reality: even small percentages of tanglers/grease drop grades steeply.
 */
export function binContaminationToScore(
  contaminationRatePct: number,
  fireHazardCount: number,
  rejectionThresholdPct: number,
): number {
  // Smooth nonlinear penalty calibrated to realistic single-stream MRF grades:
  // 0% -> 100 (A+) | 2% -> 92 (A) | 4.5% -> 81 (B) | 10% -> 62 (C) | 20% -> 40 (F) | 35%+ -> 22 (F)
  const thresholdRatio = contaminationRatePct / Math.max(2.0, rejectionThresholdPct);
  const linearTerm = contaminationRatePct * 2.2;
  const cliffBonus = thresholdRatio > 1 ? Math.min(20, (thresholdRatio - 1) * 4.5) : 0;
  const firePenalty = fireHazardCount > 0 ? 22 : 0;
  return clamp(Math.round(100 - linearTerm - cliffBonus - firePenalty), 5, 100);
}

/**
 * Audits a user's entire kitchen/dorm bin against a city rulebook.
 * Computes both active (current prep toggles) and raw/perfect bounds.
 */
export function autopsyBin(
  items: BinItem[],
  cityId: CityId,
  catalog: Record<string, Product> = PRODUCT_BY_BARCODE,
): BinSummary {
  const city = CITIES[cityId];
  let totalItems = 0;
  let totalComponents = 0;
  let totalWeightGrams = 0;
  let cleanRecyclableGrams = 0;
  let contaminationGrams = 0;
  let unpreppedContamGrams = 0;
  let totalDamageUsd = 0;
  let unpreppedDamageUsd = 0;
  let fireHazardCount = 0;
  let unpreppedFireHazardCount = 0;
  let tanglerCount = 0;
  let greaseCount = 0;

  const offendersMap: BinSummary['topOffenders'] = [];
  const itemAutopsies: BinSummary['itemAutopsies'] = [];

  for (const item of items) {
    const product = catalog[item.barcode];
    if (!product || item.quantity <= 0) continue;

    const qty = Math.floor(item.quantity);
    const autopsy = autopsyProduct(product, cityId, item.fixedComponentIds ?? []);

    const qtyWeight = autopsy.totalWeightGrams * qty;
    const qtyContam = autopsy.contaminationWeightGrams * qty;
    const qtyDmg = autopsy.currentDamageUsd * qty;

    totalItems += qty;
    totalComponents += product.components.length * qty;
    totalWeightGrams += qtyWeight;
    cleanRecyclableGrams += autopsy.recyclableWeightGrams * qty;
    contaminationGrams += qtyContam;
    totalDamageUsd += qtyDmg;
    unpreppedDamageUsd += autopsy.rawDamageUsd * qty;

    for (const c of autopsy.components) {
      if (c.rule.verdict !== 'RECYCLE') {
        const compRawContam = c.component.weightGrams * qty;
        unpreppedContamGrams += compRawContam;

        if (c.rule.risk === 'FIRE_HAZARD') {
          unpreppedFireHazardCount += qty;
          if (!c.isFixed) fireHazardCount += qty;
        }
        if (c.rule.risk === 'TANGLER' && !c.isFixed) tanglerCount += qty;
        if (c.rule.risk === 'GREASE_BALE_RUINER' && !c.isFixed) greaseCount += qty;

        offendersMap.push({
          barcode: product.barcode,
          name: product.name,
          componentName: c.component.name,
          componentId: c.component.id,
          instruction:
            c.rule.prepStep ??
            `Separate ${c.component.name} into ${c.rule.verdict.toLowerCase().replaceAll('_', ' ')}.`,
          damageUsd: Number((c.rawDamageUsd * qty).toFixed(2)),
          risk: c.rule.risk,
          isFixed: c.isFixed,
        });
      }
    }

    itemAutopsies.push({
      item,
      autopsy,
      totalQtyWeightGrams: Number(qtyWeight.toFixed(1)),
      totalQtyContamGrams: Number(qtyContam.toFixed(1)),
      totalQtyDamageUsd: Number(qtyDmg.toFixed(2)),
    });
  }

  // Physical contamination % strictly bounded to 0..100%
  const denom = Math.max(1, totalWeightGrams);
  const contaminationRatePct = totalItems === 0 ? 0 : Number(clamp((contaminationGrams / denom) * 100, 0, 100).toFixed(1));
  const unpreppedRatePct = totalItems === 0 ? 0 : Number(clamp((unpreppedContamGrams / denom) * 100, 0, 100).toFixed(1));

  const cleanStreamScore =
    totalItems === 0
      ? 100
      : binContaminationToScore(contaminationRatePct, fireHazardCount, city.rejectionThresholdPct);
  const unpreppedScore =
    totalItems === 0
      ? 100
      : binContaminationToScore(unpreppedRatePct, unpreppedFireHazardCount, city.rejectionThresholdPct);

  const avoidedDamageUsd = Number(Math.max(0, unpreppedDamageUsd - totalDamageUsd).toFixed(2));

  // Monthly CO2e saved (assuming this bin repeats 4x/month)
  const monthlyCleanTons = (cleanRecyclableGrams * 4) / 1_000_000;
  const contamPenaltyFactor = clamp(1 - contaminationRatePct / 25, 0.15, 1.0);
  const co2eSavedKgPerMonth = Number(
    (monthlyCleanTons * NWRA_BENCHMARKS.co2eTonsPerTonLandfilledVsRecycled * contamPenaltyFactor * 1000).toFixed(1),
  );

  offendersMap.sort((a, b) => {
    if (a.isFixed !== b.isFixed) return a.isFixed ? 1 : -1;
    return b.damageUsd - a.damageUsd;
  });

  return {
    city,
    itemAutopsies,
    cleanStreamScore,
    grade: scoreToGrade(cleanStreamScore),
    unpreppedScore,
    unpreppedGrade: scoreToGrade(unpreppedScore),
    perfectScore: 100,
    perfectGrade: 'A+',
    totalItems,
    totalComponents,
    totalWeightGrams: Number(totalWeightGrams.toFixed(1)),
    cleanRecyclableGrams: Number(cleanRecyclableGrams.toFixed(1)),
    contaminationGrams: Number(contaminationGrams.toFixed(1)),
    contaminationRatePct,
    totalDamageUsd: Number(totalDamageUsd.toFixed(2)),
    unpreppedDamageUsd: Number(unpreppedDamageUsd.toFixed(2)),
    avoidedDamageUsd,
    fireHazardCount,
    tanglerCount,
    greaseCount,
    co2eSavedKgPerMonth,
    topOffenders: offendersMap,
  };
}

/** Convenience helper returning a bin array with every component prepped/fixed */
export function fixEntireBin(items: BinItem[], cityId: CityId, catalog: Record<string, Product> = PRODUCT_BY_BARCODE): BinItem[] {
  return items.map((item) => {
    const product = catalog[item.barcode];
    if (!product) return item;
    const allCompIds = product.components
      .filter((c) => CITIES[cityId].rules[c.material].verdict !== 'RECYCLE')
      .map((c) => c.id);
    return { ...item, fixedComponentIds: allCompIds };
  });
}

/**
 * Seeded Monte Carlo Truckload Ripple Simulator.
 * Projects what happens when N dorms/apartments copy this bin's contamination rate.
 */
export function simulateTruckload(
  summary: BinSummary,
  households = 100,
  seed = 20261221,
  runs = 1000,
): TruckSimulationResult {
  const { city } = summary;
  const rng = createSeededRng(seed);
  const truckTons = NWRA_BENCHMARKS.truckCapacityTons;
  const baseMean = clamp(summary.contaminationRatePct, 0.2, 45);
  // Real-world load variance across N households narrows slightly with more households
  const stdDev = Math.max(0.65, baseMean * 0.22 * Math.sqrt(100 / Math.max(20, households)) + 0.5);

  const threshold = city.rejectionThresholdPct;
  const downgradeFloor = Math.max(1.5, threshold * 0.6);

  const samples: number[] = [];
  let rejectedCount = 0;
  let downgradeCount = 0;
  let cleanCount = 0;

  for (let i = 0; i < runs; i += 1) {
    const raw = clamp(sampleNormal(rng, baseMean, stdDev), 0, 50);
    samples.push(raw);
    if (raw > threshold || summary.fireHazardCount > 0) {
      rejectedCount += 1;
    } else if (raw > downgradeFloor) {
      downgradeCount += 1;
    } else {
      cleanCount += 1;
    }
  }

  samples.sort((a, b) => a - b);
  const p10 = Number(samples[Math.floor(runs * 0.1)].toFixed(1));
  const p90 = Number(samples[Math.floor(runs * 0.9)].toFixed(1));

  // Economics for one 10-ton collection truckload
  const cleanBaleNetValueUsd = Number(
    (truckTons * (city.blendedCommodityValuePerTon - city.mrfProcessingCostPerTon * 0.55)).toFixed(0),
  );
  const downgradedNetValueUsd = Math.round(
    truckTons * (city.blendedCommodityValuePerTon * 0.52 - city.mrfProcessingCostPerTon * 0.9),
  );
  // Rejected load earns $0 commodity value AND incurs MRF handling + landfill tip fee + haulage penalty
  const firePenalty = summary.fireHazardCount > 0 ? 4500 : 0;
  const rejectedLoadCostUsd = Number(
    (truckTons * (city.landfillTipFeePerTon + city.mrfProcessingCostPerTon * 0.65) + firePenalty).toFixed(0),
  );

  const pReject = rejectedCount / runs;
  const pDowngrade = downgradeCount / runs;
  const pClean = cleanCount / runs;

  const expectedNetValueUsd = Math.round(
    pClean * cleanBaleNetValueUsd + pDowngrade * downgradedNetValueUsd - pReject * rejectedLoadCostUsd,
  );

  let verdict: TruckVerdict = 'CLEAN_BALE';
  if (summary.fireHazardCount > 0 || pReject >= 0.45) {
    verdict = 'REJECTED_LANDFILL';
  } else if (pReject >= 0.15 || pDowngrade >= 0.45) {
    verdict = 'DOWNGRADED';
  }

  // Build 12-bucket histogram spanning 0% to max(threshold*2.6, baseMean*1.7)
  const maxPct = Math.max(12, Math.ceil(Math.max(threshold * 2.5, p90 * 1.15)));
  const bucketCount = 12;
  const step = maxPct / bucketCount;
  const histogram = Array.from({ length: bucketCount }, (_, idx) => {
    const start = idx * step;
    const end = start + step;
    return {
      bucketLabel: `${start.toFixed(0)}–${end.toFixed(0)}%`,
      pctStart: Number(start.toFixed(1)),
      count: 0,
      rejected: end > threshold,
    };
  });

  for (const s of samples) {
    const idx = Math.min(bucketCount - 1, Math.floor(s / step));
    histogram[idx].count += 1;
  }

  const estimatedCo2ePenaltyTons = Number(
    (truckTons * pReject * NWRA_BENCHMARKS.co2eTonsPerTonLandfilledVsRecycled).toFixed(1),
  );

  return {
    households,
    truckCapacityTons: truckTons,
    meanContaminationPct: baseMean,
    p10ContaminationPct: p10,
    p90ContaminationPct: p90,
    rejectionThresholdPct: threshold,
    rejectionProbabilityPct: Number((pReject * 100).toFixed(1)),
    downgradeProbabilityPct: Number((pDowngrade * 100).toFixed(1)),
    cleanProbabilityPct: Number((pClean * 100).toFixed(1)),
    verdict,
    expectedNetValueUsd,
    cleanBaleNetValueUsd,
    rejectedLoadCostUsd,
    estimatedCo2ePenaltyTons,
    histogram,
    fireEventRisk: summary.fireHazardCount > 0,
    runs,
  };
}

/** Run the exact same bin simultaneously across all 5 US cities */
export function compareAcrossCities(
  items: BinItem[],
  catalog: Record<string, Product> = PRODUCT_BY_BARCODE,
): BinSummary[] {
  return CITY_LIST.map((city) => autopsyBin(items, city.id, catalog));
}

/** Recommend a cleaner grocery swap in the same category when an item performs poorly */
export function getSwapRecommendation(
  product: Product,
  cityId: CityId,
  catalog: Record<string, Product> = PRODUCT_BY_BARCODE,
): SwapRecommendation | null {
  const originalAutopsy = autopsyProduct(product, cityId);
  if (originalAutopsy.rawScore >= 95) return null;

  let alt: Product | undefined;
  if (product.betterAlternativeBarcode) {
    alt = catalog[product.betterAlternativeBarcode];
  }
  if (!alt) {
    alt = PRODUCTS.find(
      (candidate) =>
        candidate.barcode !== product.barcode &&
        candidate.category === product.category &&
        autopsyProduct(candidate, cityId).rawScore > originalAutopsy.rawScore + 15,
    );
  }
  if (!alt) return null;

  const altAutopsy = autopsyProduct(alt, cityId);
  const gain = altAutopsy.rawScore - originalAutopsy.rawScore;
  if (gain <= 0) return null;

  return {
    originalBarcode: product.barcode,
    originalScore: originalAutopsy.rawScore,
    alternative: alt,
    alternativeScore: altAutopsy.rawScore,
    scoreGain: gain,
    damageSavedUsd: Number(Math.max(0, originalAutopsy.rawDamageUsd - altAutopsy.rawDamageUsd).toFixed(2)),
    reason: alt.trapSummary,
  };
}

/** Insert user's live bin entry into leaderboard and sort by Clean-Stream Score desc, contamination asc */
export function rankLeaderboard(
  baseEntries: LeaderboardEntry[],
  userEntry?: LeaderboardEntry,
): LeaderboardEntry[] {
  const list = userEntry
    ? [...baseEntries.filter((e) => !e.isUser), { ...userEntry, isUser: true }]
    : [...baseEntries];
  return list.sort((a, b) => {
    if (b.cleanStreamScore !== a.cleanStreamScore) return b.cleanStreamScore - a.cleanStreamScore;
    return a.contaminationRatePct - b.contaminationRatePct;
  });
}
