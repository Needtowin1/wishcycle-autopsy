import assert from 'node:assert/strict';
import test from 'node:test';
import {
  analyzePackagingTextHybrid,
  CONFIDENCE_THRESHOLD,
  extractJsonObject,
  loadCachedVisionScenario,
  validateAndGuardAiExtraction,
} from '../src/core/aiAutopsy.ts';
import { autopsyProduct } from '../src/core/engine.ts';

test('extractJsonObject strips markdown code fences and surrounding prose', () => {
  const raw = `Sure! Here is the packaging analysis:\n\`\`\`json\n{"productName":"Bottle","components":[]}\n\`\`\`\nHope that helps.`;
  const parsed = extractJsonObject(raw) as { productName: string };
  assert.equal(parsed.productName, 'Bottle');
});

test('guardrail strips unauthorized AI recycling verdicts at top-level and component-level', () => {
  const product = validateAndGuardAiExtraction(
    {
      productName: 'Test Bottle',
      verdict: 'RECYCLE',
      components: [
        {
          name: 'Black Plastic Tray',
          role: 'body',
          material: 'PET_BLACK',
          weightGrams: 30,
          confidence: 0.95,
          verdict: 'RECYCLE',
          visualEvidence: 'Opaque black tray',
        },
      ],
    },
    { provider: 'TEST', model: 'mock', mode: 'LIVE_VISION', latencyMs: 12, origin: 'LIVE_AI' },
  );

  // Guardrail logged both strips
  assert.ok(product.aiAudit?.guardrailFlags.some((f) => f.includes('unauthorized top-level AI recycling verdict')));
  assert.ok(product.aiAudit?.guardrailFlags.some((f) => f.includes('Blocked 1 direct AI verdict')));

  // Deterministic rulebook STILL rejects black plastic in all cities!
  const autopsy = autopsyProduct(product, 'nyc');
  assert.equal(autopsy.components[0].rule.verdict, 'TRASH');
});

test('guardrail downgrades hallucinated material codes safely to UNKNOWN_COMPOSITE', () => {
  const product = validateAndGuardAiExtraction(
    {
      productName: 'Mystery Wrapper',
      components: [
        {
          name: 'Shiny Thing',
          role: 'bag_film',
          material: 'BIO_MAGIC_PLASTIC_9000',
          weightGrams: 12,
          confidence: 0.99,
          visualEvidence: 'Shiny wrapper',
        },
      ],
    },
    { provider: 'TEST', model: 'mock', mode: 'LIVE_VISION', latencyMs: 15, origin: 'LIVE_AI' },
  );
  assert.equal(product.components[0].material, 'UNKNOWN_COMPOSITE');
  assert.equal(product.components[0].needsManualCheck, true);
  assert.equal(product.aiAudit?.downgradedUnknownCount, 1);
});

test('guardrail confidence-caps parts below 0.75 and occluded evidence phrases', () => {
  const product = validateAndGuardAiExtraction(
    {
      productName: 'Pump Bottle',
      components: [
        {
          name: 'HDPE Body',
          role: 'body',
          material: 'HDPE',
          weightGrams: 48,
          confidence: 0.92,
          visualEvidence: 'Clear cylindrical jug visible.',
        },
        {
          name: 'Under-cap Seal',
          role: 'seal_liner',
          material: 'FOIL_LINER',
          weightGrams: 1,
          confidence: 0.61,
          visualEvidence: 'Lid is screwed shut.',
        },
        {
          name: 'Valve',
          role: 'cap',
          material: 'PP',
          weightGrams: 3,
          confidence: 0.88,
          visualEvidence: 'Cannot see inside flip-top cap.',
        },
      ],
    },
    { provider: 'TEST', model: 'mock', mode: 'LIVE_VISION', latencyMs: 20, origin: 'LIVE_AI' },
  );

  assert.equal(CONFIDENCE_THRESHOLD, 0.75);
  assert.equal(product.components[0].needsManualCheck, false);
  assert.equal(product.components[1].needsManualCheck, true);
  assert.equal(product.components[2].needsManualCheck, true);
  assert.equal(product.aiAudit?.lowConfidenceCount, 2);
});

test('guardrail clamps NaN, negative, and extreme weights/confidence safely', () => {
  const product = validateAndGuardAiExtraction(
    {
      productName: 'Bad Numbers Test',
      components: [
        {
          name: 'Item',
          role: 'body',
          material: 'GLASS',
          weightGrams: -999,
          confidence: 9.5,
          visualEvidence: 'Clear glass.',
        },
        {
          name: 'Item 2',
          role: 'cap',
          material: 'PP',
          weightGrams: 'not-a-number',
          confidence: -2,
          visualEvidence: 'Plastic cap.',
        },
      ],
    },
    { provider: 'TEST', model: 'mock', mode: 'LIVE_VISION', latencyMs: 5, origin: 'LIVE_AI' },
  );

  assert.equal(product.components[0].weightGrams, 0.5);
  assert.equal(product.components[0].aiConfidence, 1);
  assert.equal(product.components[1].weightGrams, 25);
  assert.equal(product.components[1].aiConfidence, 0);
});

test('empty component list inserts safe UNKNOWN_COMPOSITE abstention', () => {
  const product = validateAndGuardAiExtraction(
    { productName: 'Blurry Photo', components: [] },
    { provider: 'TEST', model: 'mock', mode: 'LIVE_VISION', latencyMs: 8, origin: 'LIVE_AI' },
  );
  assert.equal(product.components.length, 1);
  assert.equal(product.components[0].material, 'UNKNOWN_COMPOSITE');
  assert.equal(product.components[0].needsManualCheck, true);
});

test('all 3 cached vision demo scenarios exercise real guardrail protections', () => {
  const matcha = loadCachedVisionScenario('iced-matcha-cup');
  const chicken = loadCachedVisionScenario('rotisserie-clamshell');
  const soap = loadCachedVisionScenario('shampoo-pump-bottle');

  assert.ok(matcha.aiAudit?.guardrailFlags.some((f) => f.includes('unauthorized')));
  assert.equal(chicken.aiAudit?.downgradedUnknownCount, 1);
  assert.ok((soap.aiAudit?.lowConfidenceCount ?? 0) >= 1);
  assert.equal(matcha.origin, 'CACHED_AI');
});

test('hybrid label decomposer falls back cleanly with same shape when no API key provided', async () => {
  const res = await analyzePackagingTextHybrid('clear PET bottle with shrink sleeve and foil seal', null);
  assert.equal(res.usedFallback, true);
  assert.equal(res.product.aiAudit?.mode, 'LOCAL_FALLBACK');
  const mats = new Set(res.product.components.map((c) => c.material));
  assert.ok(mats.has('PET_CLEAR'));
  assert.ok(mats.has('PVC_SLEEVE'));
  assert.ok(mats.has('FOIL_LINER'));
});
