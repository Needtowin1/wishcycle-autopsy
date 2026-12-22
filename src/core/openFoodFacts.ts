import { PRODUCT_BY_BARCODE } from './products.ts';
import { ComponentRole, GroceryCategory, MaterialCode, PackagingComponent, Product } from './types.ts';

interface OffPackagingEntry {
  material?: string;
  shape?: string;
  recycling?: string;
  weight_measured?: number;
  number_of_units?: number;
}

interface OffApiResponse {
  status?: number | string;
  product?: {
    code?: string;
    product_name?: string;
    brands?: string;
    categories_tags?: string[];
    packagings?: OffPackagingEntry[];
    packaging_materials_tags?: string[];
    packaging_text?: string;
  };
}

function mapMaterial(rawMat = '', rawShape = '', rawText = ''): MaterialCode {
  const m = rawMat.toLowerCase();
  const s = rawShape.toLowerCase();
  const t = rawText.toLowerCase();

  if (m.includes('black') && m.includes('plastic')) return 'PET_BLACK';
  if (m.includes('pet') || m.includes('polyethylene-terephthalate')) {
    return t.includes('black') ? 'PET_BLACK' : 'PET_CLEAR';
  }
  if (m.includes('hdpe') || m.includes('high-density-polyethylene')) return 'HDPE';
  if (m.includes('pp') || m.includes('polypropylene')) return 'PP';
  if (m.includes('pvc') || (s.includes('sleeve') && m.includes('plastic'))) return 'PVC_SLEEVE';
  if (m.includes('polystyrene') || m.includes('foam') || m.includes('expanded-ps')) return 'PS_FOAM';
  if (
    m.includes('ldpe') ||
    m.includes('film') ||
    s.includes('bag') ||
    s.includes('wrapper') ||
    s.includes('film')
  ) {
    return 'LDPE_FILM';
  }
  if (m.includes('multi-layer') || m.includes('composite') || (s.includes('pouch') && m.includes('plastic'))) {
    return 'MULTI_LAYER_POUCH';
  }
  if (m.includes('tetrapak') || m.includes('tetra') || (s.includes('carton') && m.includes('plastic'))) {
    return 'CARTON_POLYCOATED';
  }
  if (m.includes('glass')) return 'GLASS';
  if (m.includes('aluminium') || m.includes('aluminum')) {
    if (s.includes('foil') || s.includes('seal') || s.includes('lid')) return 'FOIL_LINER';
    return 'ALUMINUM';
  }
  if (m.includes('steel') || m.includes('tin') || m.includes('metal')) {
    if (s.includes('pump')) return 'METAL_SPRING_PUMP';
    return 'STEEL';
  }
  if (m.includes('corrugated') || m.includes('cardboard')) {
    if (t.includes('greasy') || t.includes('pizza')) return 'CARDBOARD_GREASY';
    return 'CARDBOARD_CLEAN';
  }
  if (m.includes('paper') || m.includes('boxboard')) {
    if (s.includes('cup')) return 'WAXED_PAPER_CUP';
    return 'PAPERBOARD';
  }
  if (s.includes('pump')) return 'METAL_SPRING_PUMP';
  if (s.includes('seal') || s.includes('liner')) return 'FOIL_LINER';
  if (m.includes('plastic')) return s.includes('cap') || s.includes('lid') ? 'PP' : 'PET_CLEAR';
  return 'UNKNOWN_COMPOSITE';
}

function mapRole(rawShape = ''): ComponentRole {
  const s = rawShape.toLowerCase();
  if (s.includes('cap') || s.includes('lid') || s.includes('plug')) return 'cap';
  if (s.includes('sleeve') || s.includes('label')) return 'label_sleeve';
  if (s.includes('seal') || s.includes('liner') || s.includes('foil')) return 'seal_liner';
  if (s.includes('pump') || s.includes('spray') || s.includes('dispenser')) return 'pump_dispenser';
  if (s.includes('box') || s.includes('outer')) return 'outer_box';
  if (s.includes('bag') || s.includes('pouch') || s.includes('wrapper') || s.includes('film')) return 'bag_film';
  return 'body';
}

function defaultWeightForRole(role: ComponentRole, mat: MaterialCode): number {
  if (mat === 'GLASS') return 210;
  if (mat === 'CARDBOARD_CLEAN' || mat === 'CARDBOARD_GREASY') return 95;
  if (role === 'cap') return 3.2;
  if (role === 'seal_liner') return 1.2;
  if (role === 'label_sleeve') return 3.5;
  if (role === 'pump_dispenser') return 20;
  if (role === 'bag_film') return 14;
  return 28;
}

function inferCategory(tags: string[] = []): GroceryCategory {
  const joined = tags.join(' ').toLowerCase();
  if (joined.includes('beverage') || joined.includes('soda') || joined.includes('water') || joined.includes('drink')) {
    return 'Beverages';
  }
  if (joined.includes('milk') || joined.includes('yogurt') || joined.includes('dairy')) return 'Dairy & Alt-Milk';
  if (joined.includes('snack') || joined.includes('chip') || joined.includes('cereal') || joined.includes('cookie')) {
    return 'Snacks';
  }
  if (joined.includes('soap') || joined.includes('shampoo') || joined.includes('cosmetic')) return 'Personal Care';
  if (joined.includes('clean') || joined.includes('detergent')) return 'Household';
  return 'Pantry & Spreads';
}

function prettifyTag(tag = ''): string {
  return tag
    .replace(/^[a-z]{2}:/, '')
    .replaceAll('-', ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Pure parser converting an Open Food Facts v3 payload into our multi-part Product schema.
 * Exported directly so unit tests can verify edge cases offline.
 */
export function parseOpenFoodFactsPayload(barcode: string, payload: OffApiResponse): Product | null {
  const p = payload?.product;
  if (!p || !p.product_name) return null;

  const text = p.packaging_text ?? '';
  let components: PackagingComponent[] = [];

  if (Array.isArray(p.packagings) && p.packagings.length > 0) {
    components = p.packagings.slice(0, 6).map((entry, idx) => {
      const mat = mapMaterial(entry.material, entry.shape, text);
      const role = mapRole(entry.shape);
      const rawName = [prettifyTag(entry.material), prettifyTag(entry.shape)].filter(Boolean).join(' ').trim();
      return {
        id: `off-${idx}`,
        name: rawName || `Component ${idx + 1}`,
        role,
        material: mat,
        weightGrams:
          typeof entry.weight_measured === 'number' && entry.weight_measured > 0
            ? Number(entry.weight_measured.toFixed(1))
            : defaultWeightForRole(role, mat),
        hiddenTrap: mat !== 'PET_CLEAR' && mat !== 'HDPE' && mat !== 'GLASS' && mat !== 'ALUMINUM' && mat !== 'STEEL',
      };
    });
  } else if (Array.isArray(p.packaging_materials_tags) && p.packaging_materials_tags.length > 0) {
    components = p.packaging_materials_tags.slice(0, 4).map((tag, idx) => {
      const mat = mapMaterial(tag, '', text);
      const role: ComponentRole = idx === 0 ? 'body' : 'cap';
      return {
        id: `off-tag-${idx}`,
        name: prettifyTag(tag) || `Material ${idx + 1}`,
        role,
        material: mat,
        weightGrams: defaultWeightForRole(role, mat),
        hiddenTrap: mat !== 'PET_CLEAR' && mat !== 'HDPE' && mat !== 'GLASS' && mat !== 'ALUMINUM',
      };
    });
  } else {
    components = [
      {
        id: 'off-fallback-0',
        name: 'Unclassified Packaging (verify label)',
        role: 'body',
        material: 'UNKNOWN_COMPOSITE',
        weightGrams: 30,
        hiddenTrap: true,
        note: 'Open Food Facts lacked structured packaging parts for this barcode.',
      },
    ];
  }

  const primaryMat = components[0].material;
  const naiveClassLabel: Product['naiveClassLabel'] =
    primaryMat === 'GLASS'
      ? 'glass'
      : primaryMat === 'ALUMINUM' || primaryMat === 'STEEL'
        ? 'metal'
        : primaryMat === 'CARDBOARD_CLEAN' || primaryMat === 'CARDBOARD_GREASY' || primaryMat === 'CARTON_POLYCOATED'
          ? 'cardboard'
          : primaryMat === 'PAPERBOARD' || primaryMat === 'WAXED_PAPER_CUP'
            ? 'paper'
            : primaryMat === 'UNKNOWN_COMPOSITE'
              ? 'trash'
              : 'plastic';

  return {
    barcode: p.code || barcode,
    name: p.product_name,
    brand: p.brands?.split(',')[0]?.trim() || 'Open Food Facts',
    category: inferCategory(p.categories_tags),
    origin: 'LIVE',
    naiveClassLabel,
    naiveSaysRecycleWhole: naiveClassLabel !== 'trash',
    components,
    trapSummary:
      text.trim().length > 0
        ? `Live label text: "${text.trim().slice(0, 140)}"`
        : `Parsed ${components.length} packaging part${components.length === 1 ? '' : 's'} live from Open Food Facts API v3.`,
    sourceNote: 'Live Open Food Facts API v3',
  };
}

/**
 * Look up a barcode: checks curated golden cache first unless forceLive is true,
 * otherwise queries Open Food Facts API v3 with a strict 5-second timeout.
 */
export async function lookupBarcode(
  rawBarcode: string,
  options: { forceLive?: boolean; timeoutMs?: number } = {},
): Promise<{ product: Product | null; error?: string; origin: 'LIVE' | 'CACHED' }> {
  const cleaned = rawBarcode.replace(/\D/g, '').trim();
  if (cleaned.length < 6) {
    return { product: null, error: 'Enter a valid 6–14 digit barcode (e.g., 3017620422003 for Nutella).', origin: 'CACHED' };
  }

  if (!options.forceLive && PRODUCT_BY_BARCODE[cleaned]) {
    return { product: PRODUCT_BY_BARCODE[cleaned], origin: 'CACHED' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 5500);

  try {
    const url = `https://world.openfoodfacts.org/api/v3/product/${cleaned}.json?fields=code,product_name,brands,categories_tags,packagings,packaging_materials_tags,packaging_text`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'WishCycleAutopsy - ArbiterHacksV1 - 1.0',
      },
    });
    if (!res.ok) {
      throw new Error(`Open Food Facts returned HTTP ${res.status}`);
    }
    const json = (await res.json()) as OffApiResponse;
    const parsed = parseOpenFoodFactsPayload(cleaned, json);
    if (!parsed) {
      if (PRODUCT_BY_BARCODE[cleaned]) {
        return { product: PRODUCT_BY_BARCODE[cleaned], origin: 'CACHED' };
      }
      return { product: null, error: `No product found on Open Food Facts for barcode ${cleaned}.`, origin: 'LIVE' };
    }
    return { product: parsed, origin: 'LIVE' };
  } catch (err) {
    if (PRODUCT_BY_BARCODE[cleaned]) {
      return { product: PRODUCT_BY_BARCODE[cleaned], origin: 'CACHED' };
    }
    const msg = err instanceof Error && err.name === 'AbortError' ? 'Live lookup timed out (5.5s).' : 'Live lookup unreachable — try one of the 24 cached barcodes below.';
    return { product: null, error: msg, origin: 'CACHED' };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Deterministic free-text packaging label parser (zero-LLM fallback!).
 * Turns pasted packaging descriptions like "clear plastic bottle, shrink sleeve label, foil seal, pp cap"
 * into a structured multi-part Product immediately.
 */
export function parseLabelDescriptionToProduct(labelText: string): Product {
  const lower = labelText.toLowerCase();
  const parts: PackagingComponent[] = [];

  const rules: Array<{ re: RegExp; name: string; role: ComponentRole; material: MaterialCode; w: number; trap?: boolean }> = [
    { re: /lithium|battery|vape/, name: 'Lithium-Ion Battery Cell', role: 'battery', material: 'LITHIUM_BATTERY', w: 40, trap: true },
    { re: /pump|dispenser|spring/, name: 'Pump Dispenser (Steel Spring)', role: 'pump_dispenser', material: 'METAL_SPRING_PUMP', w: 22, trap: true },
    { re: /shrink\s*sleeve|full[\s-]*body\s*sleeve|pvc\s*label/, name: 'Full-Body Shrink Sleeve', role: 'label_sleeve', material: 'PVC_SLEEVE', w: 4.5, trap: true },
    { re: /poly\s*mailer|bubble\s*mailer|plastic\s*bag|film\s*liner|ldpe/, name: 'LDPE Plastic Film / Mailer', role: 'bag_film', material: 'LDPE_FILM', w: 22, trap: true },
    { re: /foil\s*seal|induction\s*seal|foil\s*lid|tamper\s*seal/, name: 'Foil Induction Seal', role: 'seal_liner', material: 'FOIL_LINER', w: 1.4, trap: true },
    { re: /greasy|oil[\s-]*soaked|pizza/, name: 'Greasy Corrugated Bottom', role: 'body', material: 'CARDBOARD_GREASY', w: 170, trap: true },
    { re: /foam|styrofoam|polystyrene/, name: 'Polystyrene (#6 Foam)', role: 'body', material: 'PS_FOAM', w: 16, trap: true },
    { re: /black\s*plastic|black\s*tray|black\s*container/, name: 'Carbon-Black Plastic Tray', role: 'body', material: 'PET_BLACK', w: 26, trap: true },
    { re: /coffee\s*cup|paper\s*cup|waxed\s*cup/, name: 'Poly-Lined Paper Cup', role: 'body', material: 'WAXED_PAPER_CUP', w: 13, trap: true },
    { re: /pouch|chip\s*bag|foil\s*bag|stand[\s-]*up/, name: 'Multi-Layer Laminate Pouch', role: 'bag_film', material: 'MULTI_LAYER_POUCH', w: 15, trap: true },
    { re: /silicone|valve/, name: 'Silicone Flip Valve', role: 'cap', material: 'SILICONE_VALVE', w: 3.5, trap: true },
    { re: /carton|tetra\s*pak|oat\s*milk|juice\s*box/, name: 'Poly/Foil-Lined Carton', role: 'body', material: 'CARTON_POLYCOATED', w: 32, trap: true },
    { re: /glass/, name: 'Clear Glass Bottle/Jar', role: 'body', material: 'GLASS', w: 240 },
    { re: /aluminum|aluminium|\bcan\b/, name: 'Aluminum Can', role: 'body', material: 'ALUMINUM', w: 15 },
    { re: /steel|tin/, name: 'Steel Can / Lid', role: 'body', material: 'STEEL', w: 62 },
    { re: /hdpe|milk\s*jug|detergent\s*jug/, name: 'HDPE #2 Jug', role: 'body', material: 'HDPE', w: 64 },
    { re: /cardboard|corrugated|shipping\s*box/, name: 'Clean Corrugated Cardboard', role: 'outer_box', material: 'CARDBOARD_CLEAN', w: 120 },
    { re: /boxboard|cereal\s*box|paperboard/, name: 'Paperboard Box', role: 'outer_box', material: 'PAPERBOARD', w: 50 },
    { re: /pet|clear\s*bottle|plastic\s*bottle|water\s*bottle/, name: 'Clear PET #1 Bottle', role: 'body', material: 'PET_CLEAR', w: 28 },
    { re: /cap|lid|tub|yogurt/, name: 'PP #5 Cap / Container', role: 'cap', material: 'PP', w: 3.2, trap: true },
  ];

  rules.forEach((r, idx) => {
    if (r.re.test(lower)) {
      parts.push({
        id: `parsed-${idx}`,
        name: r.name,
        role: r.role,
        material: r.material,
        weightGrams: r.w,
        hiddenTrap: r.trap,
      });
    }
  });

  if (parts.length === 0) {
    parts.push({
      id: 'parsed-unknown',
      name: 'Unrecognized Material',
      role: 'body',
      material: 'UNKNOWN_COMPOSITE',
      weightGrams: 35,
      hiddenTrap: true,
    });
  }

  return {
    barcode: `CUSTOM-${Date.now().toString().slice(-6)}`,
    name: labelText.trim().slice(0, 44) || 'Custom Parsed Item',
    brand: 'Label Parser (Deterministic)',
    category: 'Pantry & Spreads',
    origin: 'SIM',
    naiveClassLabel: 'plastic',
    naiveSaysRecycleWhole: parts.some((p) => p.material !== 'LITHIUM_BATTERY'),
    components: parts,
    trapSummary: `Extracted ${parts.length} packaging part${parts.length === 1 ? '' : 's'} deterministically from pasted packaging text (zero API key needed).`,
    sourceNote: 'Local deterministic taxonomy parser',
  };
}
