export type CityId = 'seattle' | 'austin' | 'nyc' | 'chicago' | 'sf';

export type MaterialCode =
  | 'PET_CLEAR'
  | 'PET_BLACK'
  | 'HDPE'
  | 'PP'
  | 'PVC_SLEEVE'
  | 'PS_FOAM'
  | 'LDPE_FILM'
  | 'MULTI_LAYER_POUCH'
  | 'GLASS'
  | 'ALUMINUM'
  | 'STEEL'
  | 'CARDBOARD_CLEAN'
  | 'CARDBOARD_GREASY'
  | 'PAPERBOARD'
  | 'CARTON_POLYCOATED'
  | 'FOIL_LINER'
  | 'METAL_SPRING_PUMP'
  | 'WAXED_PAPER_CUP'
  | 'LITHIUM_BATTERY'
  | 'SILICONE_VALVE'
  | 'UNKNOWN_COMPOSITE';

export type ComponentRole =
  | 'body'
  | 'cap'
  | 'label_sleeve'
  | 'seal_liner'
  | 'pump_dispenser'
  | 'outer_box'
  | 'bag_film'
  | 'battery';

export type BinVerdict =
  | 'RECYCLE'
  | 'PREP_AND_RECYCLE'
  | 'DROP_OFF'
  | 'TRASH'
  | 'HAZARDOUS';

export type RiskCategory =
  | 'NONE'
  | 'TANGLER'
  | 'RESIN_CONTAMINATION'
  | 'GREASE_BALE_RUINER'
  | 'SMALL_PART_LOSS'
  | 'FIRE_HAZARD'
  | 'OPTICAL_MISREAD'
  | 'COMPOSITE_REJECT';

export type DataOrigin = 'LIVE' | 'LIVE_AI' | 'CACHED_AI' | 'CACHED' | 'SIM';

export type AiProvider = 'gemini' | 'anthropic' | 'openai';

export interface AiExtractionAudit {
  provider: string;
  model: string;
  mode: 'LIVE_VISION' | 'LIVE_TEXT' | 'CACHED_VISION' | 'LOCAL_FALLBACK';
  latencyMs: number;
  guardrailFlags: string[];
  rawPartCount: number;
  lowConfidenceCount: number;
  downgradedUnknownCount: number;
  abstainedNote?: string;
  rawJsonPreview: string;
}

export interface PackagingComponent {
  id: string;
  name: string;
  role: ComponentRole;
  material: MaterialCode;
  weightGrams: number;
  /** True if a user might commonly leave it contaminated (food/grease/liquid) */
  residueRisk?: boolean;
  /** True if this part is often overlooked/hidden by naive camera sorters */
  hiddenTrap?: boolean;
  /** Optional physical note displayed in autopsy graph */
  note?: string;
  /** AI extraction confidence (0..1) when parsed by vision/LLM */
  aiConfidence?: number;
  /** True when AI confidence < 0.75 or visually occluded -> flagged for manual verify */
  needsManualCheck?: boolean;
  /** Short visual evidence quote reported by multimodal AI */
  visualEvidence?: string;
}

export type GroceryCategory =
  | 'Beverages'
  | 'Dairy & Alt-Milk'
  | 'Pantry & Spreads'
  | 'Snacks'
  | 'Personal Care'
  | 'Household'
  | 'Takeout & Food'
  | 'E-Waste & Mailers';

export interface Product {
  barcode: string;
  name: string;
  brand: string;
  category: GroceryCategory;
  origin: DataOrigin;
  /** What a naive 6-class camera model (TrashNet-style) would blindly classify the whole item as */
  naiveClassLabel: 'plastic' | 'paper' | 'cardboard' | 'glass' | 'metal' | 'trash';
  /** True if naive 6-class model tells the user "Recycle the whole item" */
  naiveSaysRecycleWhole: boolean;
  /** Components that make up the real packaging */
  components: PackagingComponent[];
  /** Optional swap barcode pointing to a cleaner alternative */
  betterAlternativeBarcode?: string;
  /** Short human explanation of why this item tricks people */
  trapSummary: string;
  /** Source hint for Open Food Facts / fixture provenance */
  sourceNote: string;
  /** Flag for the 5-item WishCycle Trap quiz */
  quizCandidate?: boolean;
  quizPrompt?: string;
  /** Canonical answer for quiz (whole item handling without prep) */
  quizCorrectAction?: 'RECYCLE_AS_IS' | 'PREP_FIRST' | 'TRASH_OR_DROPOFF';
  /** Optional AI extraction & guardrail audit trail for Responsible AI transparency */
  aiAudit?: AiExtractionAudit;
}

export interface CityMaterialRule {
  verdict: BinVerdict;
  prepStep?: string;
  reason: string;
  /** Real-world MRF damage weight multiplier when tossed in recycling unprepped */
  damageCostUsd: number;
  /** Contamination mass factor relative to component weight */
  contaminationWeightFactor: number;
  risk: RiskCategory;
  /** Citation label to published municipal program guide */
  ruleCitation: string;
}

export interface CityRulebook {
  id: CityId;
  name: string;
  state: string;
  agency: string;
  guideUrl: string;
  shortTag: string;
  /** Maximum allowable truckload contamination fraction before full load rejection */
  rejectionThresholdPct: number;
  /** Tip fee charged when a rejected recycling load goes to landfill ($/ton) */
  landfillTipFeePerTon: number;
  /** Blended MRF processing cost ($/ton) */
  mrfProcessingCostPerTon: number;
  /** Blended single-stream commodity revenue ($/ton) */
  blendedCommodityValuePerTon: number;
  /** Whether empty clean caps should be screwed back ON bottles */
  capsOnRequired: boolean;
  /** Material rules keyed by MaterialCode */
  rules: Record<MaterialCode, CityMaterialRule>;
}

export interface ComponentAutopsy {
  component: PackagingComponent;
  rule: CityMaterialRule;
  /** If user applied prep step, what is the post-prep verdict? */
  preppedVerdict: BinVerdict;
  /** Damage if user carelessly tosses this component into curbside recycling */
  rawDamageUsd: number;
  /** Residual damage after prep step (0 if separated properly) */
  preppedDamageUsd: number;
  /** Was this component mis-handled by a naive single-material sorter? */
  naiveMissedTrap: boolean;
  /** Is this component currently fixed/prepped by user? */
  isFixed: boolean;
}

export interface ProductAutopsy {
  product: Product;
  city: CityRulebook;
  components: ComponentAutopsy[];
  /** Whole-item score if tossed in recycling AS-IS (0..100) */
  rawScore: number;
  rawGrade: GradeLetter;
  /** Whole-item score after following every prep instruction (0..100) */
  preppedScore: number;
  preppedGrade: GradeLetter;
  /** Active score reflecting which prep steps are toggled on */
  currentScore: number;
  currentGrade: GradeLetter;
  totalWeightGrams: number;
  recyclableWeightGrams: number;
  contaminationWeightGrams: number;
  rawDamageUsd: number;
  currentDamageUsd: number;
  prepSteps: Array<{
    componentId: string;
    componentName: string;
    instruction: string;
    savesUsd: number;
    scoreGain: number;
    verdictAfter: BinVerdict;
    risk: RiskCategory;
  }>;
  hasHiddenTrap: boolean;
  trapCount: number;
  fireHazard: boolean;
  naiveWouldContaminate: boolean;
  ruleSummary: string;
}

export type GradeLetter = 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'D' | 'F';

export interface BinItem {
  barcode: string;
  quantity: number;
  /** Set of componentIds the user has marked as prepped/fixed */
  fixedComponentIds?: string[];
}

export interface BinSummary {
  city: CityRulebook;
  itemAutopsies: Array<{
    item: BinItem;
    autopsy: ProductAutopsy;
    totalQtyWeightGrams: number;
    totalQtyContamGrams: number;
    totalQtyDamageUsd: number;
  }>;
  cleanStreamScore: number;
  grade: GradeLetter;
  /** Raw unprepped score if user ignored every prep instruction */
  unpreppedScore: number;
  unpreppedGrade: GradeLetter;
  /** Potential score if every fix is applied */
  perfectScore: number;
  perfectGrade: GradeLetter;
  totalItems: number;
  totalComponents: number;
  totalWeightGrams: number;
  cleanRecyclableGrams: number;
  contaminationGrams: number;
  contaminationRatePct: number;
  totalDamageUsd: number;
  unpreppedDamageUsd: number;
  avoidedDamageUsd: number;
  fireHazardCount: number;
  tanglerCount: number;
  greaseCount: number;
  co2eSavedKgPerMonth: number;
  /** Top worst offending items sorted by damage USD desc */
  topOffenders: Array<{
    barcode: string;
    name: string;
    componentName: string;
    componentId: string;
    instruction: string;
    damageUsd: number;
    risk: RiskCategory;
    isFixed: boolean;
  }>;
}

export type TruckVerdict = 'CLEAN_BALE' | 'DOWNGRADED' | 'REJECTED_LANDFILL';

export interface TruckSimulationResult {
  households: number;
  truckCapacityTons: number;
  meanContaminationPct: number;
  p10ContaminationPct: number;
  p90ContaminationPct: number;
  rejectionThresholdPct: number;
  rejectionProbabilityPct: number;
  downgradeProbabilityPct: number;
  cleanProbabilityPct: number;
  verdict: TruckVerdict;
  expectedNetValueUsd: number;
  cleanBaleNetValueUsd: number;
  rejectedLoadCostUsd: number;
  estimatedCo2ePenaltyTons: number;
  /** Histogram bins for visual contamination distribution chart */
  histogram: Array<{ bucketLabel: string; pctStart: number; count: number; rejected: boolean }>;
  /** True if any lithium battery exists in the simulated bin */
  fireEventRisk: boolean;
  runs: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  groupType: 'Dorm' | 'Apartment' | 'City Avg' | 'You';
  cityId: CityId;
  cleanStreamScore: number;
  grade: GradeLetter;
  contaminationRatePct: number;
  monthlySavingsUsd: number;
  households: number;
  streakWeeks: number;
  isUser?: boolean;
  updatedAt?: string;
}

export interface SwapRecommendation {
  originalBarcode: string;
  originalScore: number;
  alternative: Product;
  alternativeScore: number;
  scoreGain: number;
  damageSavedUsd: number;
  reason: string;
}
