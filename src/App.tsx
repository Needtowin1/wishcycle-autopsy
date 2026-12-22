import {
  ArrowRight,
  BarChart3,
  Barcode,
  Camera,
  CheckCircle2,
  FlaskConical,
  KeyRound,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  Wand2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AiAuditPanel } from './components/AiAuditPanel.tsx';
import { AiConfigModal } from './components/AiConfigModal.tsx';
import { AutopsyGraph } from './components/AutopsyGraph.tsx';
import { BenchmarkPanel } from './components/BenchmarkPanel.tsx';
import { CityBattle } from './components/CityBattle.tsx';
import { LeaderboardPanel } from './components/LeaderboardPanel.tsx';
import { PixelItemSprite, RobloxMascot } from './components/PixelArt.tsx';
import { ScoreGauge } from './components/ScoreGauge.tsx';
import { TrapQuiz } from './components/TrapQuiz.tsx';
import { TruckSimulator } from './components/TruckSimulator.tsx';
import {
  AiConfig,
  analyzePackagingPhoto,
  analyzePackagingTextHybrid,
  CACHED_VISION_SCENARIOS,
  loadCachedVisionScenario,
} from './core/aiAutopsy.ts';
import { CITY_LIST } from './core/cities.ts';
import {
  autopsyBin,
  autopsyProduct,
  compareAcrossCities,
  fixEntireBin,
  getSwapRecommendation,
  rankLeaderboard,
  simulateTruckload,
} from './core/engine.ts';
import { SEEDED_LEADERBOARD } from './core/leaderboard.ts';
import { lookupBarcode } from './core/openFoodFacts.ts';
import {
  CLEAN_DORM_BIN,
  DEFAULT_DEMO_BIN,
  NIGHTMARE_BIN,
  PRODUCT_BY_BARCODE,
  PRODUCTS,
} from './core/products.ts';
import { BinItem, CityId, LeaderboardEntry, Product } from './core/types.ts';

type TabId = 'xray' | 'cities' | 'quiz' | 'benchmark';

const STORAGE_KEY = 'wishcycle_autopsy_user_entry_v2';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('xray');
  const [cityId, setCityId] = useState<CityId>('austin');
  const [catalog, setCatalog] = useState<Record<string, Product>>(PRODUCT_BY_BARCODE);
  const [binItems, setBinItems] = useState<BinItem[]>(DEFAULT_DEMO_BIN);
  const [selectedBarcode, setSelectedBarcode] = useState<string>('0818290014231'); // Protein shake shrink sleeve!
  const [selectedCompId, setSelectedCompId] = useState<string | null>(null);
  const [households, setHouseholds] = useState<number>(100);

  // Barcode / AI Photo / Label Parser input state
  const [barcodeInput, setBarcodeInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [inputMode, setInputMode] = useState<'ai_photo' | 'catalog' | 'barcode' | 'label'>('ai_photo');
  const [searchQuery, setSearchQuery] = useState('');

  // Optional BYO-key AI settings (stored in sessionStorage only)
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiConfig, setAiConfig] = useState<AiConfig | null>(() => {
    try {
      const raw = sessionStorage.getItem('wishcycle_ai_cfg_v1');
      return raw ? (JSON.parse(raw) as AiConfig) : null;
    } catch {
      return null;
    }
  });
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Leaderboard state (persisted in localStorage)
  const [groupName, setGroupName] = useState('My Dorm Kitchen');
  const [savedUserEntry, setSavedUserEntry] = useState<LeaderboardEntry | undefined>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as LeaderboardEntry) : undefined;
    } catch {
      return undefined;
    }
  });

  useEffect(() => {
    if (savedUserEntry?.name) setGroupName(savedUserEntry.name);
  }, []);

  const activeProduct = catalog[selectedBarcode] ?? PRODUCTS[0];
  const activeBinItem = binItems.find((b) => b.barcode === activeProduct.barcode);
  const activeAutopsy = useMemo(
    () => autopsyProduct(activeProduct, cityId, activeBinItem?.fixedComponentIds ?? []),
    [activeProduct, cityId, activeBinItem],
  );
  const swapRec = useMemo(
    () => getSwapRecommendation(activeProduct, cityId, catalog),
    [activeProduct, cityId, catalog],
  );

  const binSummary = useMemo(() => autopsyBin(binItems, cityId, catalog), [binItems, cityId, catalog]);
  const truckSim = useMemo(() => simulateTruckload(binSummary, households, 20261221, 1000), [binSummary, households]);
  const cityBattleSummaries = useMemo(() => compareAcrossCities(binItems, catalog), [binItems, catalog]);

  const rankedBoard = useMemo(
    () => rankLeaderboard(SEEDED_LEADERBOARD, savedUserEntry),
    [savedUserEntry],
  );

  const allFixed = binSummary.totalDamageUsd === 0 && binSummary.totalItems > 0;

  const filteredCatalog = useMemo(() => {
    const list = Object.values(catalog);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.barcode.includes(q) ||
        p.brand.toLowerCase().includes(q),
    );
  }, [catalog, searchQuery]);

  // Actions
  const handleToggleComponentFix = (compId: string) => {
    setBinItems((prev) => {
      const exists = prev.find((b) => b.barcode === activeProduct.barcode);
      if (!exists) {
        return [...prev, { barcode: activeProduct.barcode, quantity: 1, fixedComponentIds: [compId] }];
      }
      return prev.map((item) => {
        if (item.barcode !== activeProduct.barcode) return item;
        const set = new Set(item.fixedComponentIds ?? []);
        if (set.has(compId)) set.delete(compId);
        else set.add(compId);
        return { ...item, fixedComponentIds: [...set] };
      });
    });
  };

  const handleToggleBinOffender = (barcode: string, compId: string) => {
    setBinItems((prev) =>
      prev.map((item) => {
        if (item.barcode !== barcode) return item;
        const set = new Set(item.fixedComponentIds ?? []);
        if (set.has(compId)) set.delete(compId);
        else set.add(compId);
        return { ...item, fixedComponentIds: [...set] };
      }),
    );
  };

  const handleFixEntireBin = () => {
    setBinItems((prev) => fixEntireBin(prev, cityId, catalog));
  };

  const handleUndoAllFixes = () => {
    setBinItems((prev) => prev.map((item) => ({ ...item, fixedComponentIds: [] })));
  };

  const handleAdjustQty = (barcode: string, delta: number) => {
    setBinItems((prev) => {
      const exists = prev.find((b) => b.barcode === barcode);
      if (!exists && delta > 0) return [...prev, { barcode, quantity: delta, fixedComponentIds: [] }];
      return prev
        .map((item) => (item.barcode === barcode ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0);
    });
  };

  const handleLoadPreset = (preset: BinItem[], focusBarcode?: string) => {
    setBinItems(preset.map((i) => ({ ...i, fixedComponentIds: [] })));
    if (focusBarcode) {
      setSelectedBarcode(focusBarcode);
      setSelectedCompId(null);
    }
  };

  const handleBarcodeLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupLoading(true);
    const res = await lookupBarcode(barcodeInput);
    setLookupLoading(false);
    if (res.product) {
      setCatalog((prev) => ({ ...prev, [res.product!.barcode]: res.product! }));
      setSelectedBarcode(res.product.barcode);
      setSelectedCompId(null);
      handleAdjustQty(res.product.barcode, 1);
      setBarcodeInput('');
    } else {
      setLookupError(res.error ?? 'Could not fetch barcode.');
    }
  };

  const handleSaveAiConfig = (cfg: AiConfig | null) => {
    setAiConfig(cfg);
    try {
      if (cfg) sessionStorage.setItem('wishcycle_ai_cfg_v1', JSON.stringify(cfg));
      else sessionStorage.removeItem('wishcycle_ai_cfg_v1');
    } catch {
      // ignore session storage errors
    }
  };

  const handleLoadCachedVision = (scenarioId: string) => {
    setAiError(null);
    const product = loadCachedVisionScenario(scenarioId);
    setCatalog((prev) => ({ ...prev, [product.barcode]: product }));
    setSelectedBarcode(product.barcode);
    setSelectedCompId(null);
    setBinItems((prev) =>
      prev.some((b) => b.barcode === product.barcode)
        ? prev
        : [...prev, { barcode: product.barcode, quantity: 1, fixedComponentIds: [] }],
    );
  };

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    setAiError(null);
    if (!aiConfig?.apiKey) {
      setAiModalOpen(true);
      setAiError('Add a free Gemini, Claude, or OpenAI API key to scan custom photos live — or click any of the 3 cached AI vision traces below.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setAiError('Image must be under 6 MB.');
      return;
    }
    setAiBusy(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const s = String(reader.result ?? '');
          const idx = s.indexOf(',');
          resolve(idx >= 0 ? s.slice(idx + 1) : s);
        };
        reader.onerror = () => reject(new Error('Could not read image file.'));
        reader.readAsDataURL(file);
      });
      const { product } = await analyzePackagingPhoto(
        { base64, mimeType: file.type || 'image/jpeg', fileName: file.name },
        aiConfig,
      );
      setCatalog((prev) => ({ ...prev, [product.barcode]: product }));
      setSelectedBarcode(product.barcode);
      setSelectedCompId(null);
      setBinItems((prev) => [...prev, { barcode: product.barcode, quantity: 1, fixedComponentIds: [] }]);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Vision extraction failed — verify your API key and try again.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleLabelParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!labelInput.trim()) return;
    setAiBusy(true);
    setAiError(null);
    try {
      const { product } = await analyzePackagingTextHybrid(labelInput, aiConfig);
      setCatalog((prev) => ({ ...prev, [product.barcode]: product }));
      setSelectedBarcode(product.barcode);
      setSelectedCompId(null);
      setBinItems((prev) => [...prev, { barcode: product.barcode, quantity: 1, fixedComponentIds: [] }]);
      setLabelInput('');
    } finally {
      setAiBusy(false);
    }
  };

  const handleSaveUserScore = (name: string) => {
    setGroupName(name);
    const entry: LeaderboardEntry = {
      id: 'user-live-bin',
      name,
      groupType: 'You',
      cityId,
      cleanStreamScore: binSummary.cleanStreamScore,
      grade: binSummary.grade,
      contaminationRatePct: binSummary.contaminationRatePct,
      monthlySavingsUsd: Number((binSummary.avoidedDamageUsd * 4 - binSummary.totalDamageUsd * 4).toFixed(1)),
      households: 1,
      streakWeeks: binSummary.cleanStreamScore >= 85 ? 2 : 0,
      isUser: true,
      updatedAt: new Date().toISOString(),
    };
    setSavedUserEntry(entry);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entry));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleInspectFromQuiz = (barcode: string) => {
    setSelectedBarcode(barcode);
    setSelectedCompId(null);
    setActiveTab('xray');
  };

  const handleApplySwap = (oldBarcode: string, newBarcode: string) => {
    setBinItems((prev) => {
      const old = prev.find((b) => b.barcode === oldBarcode);
      const qty = old?.quantity ?? 1;
      const filtered = prev.filter((b) => b.barcode !== oldBarcode);
      const existingNew = filtered.find((b) => b.barcode === newBarcode);
      if (existingNew) {
        return filtered.map((b) => (b.barcode === newBarcode ? { ...b, quantity: b.quantity + qty } : b));
      }
      return [...filtered, { barcode: newBarcode, quantity: qty, fixedComponentIds: [] }];
    });
    setSelectedBarcode(newBarcode);
    setSelectedCompId(null);
  };

  return (
    <div className="min-h-screen pb-14">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070b0f]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
              <ScanLine className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-pixel text-sm font-bold tracking-tight text-white sm:text-base">WishCycle Autopsy</h1>
                <span className="hidden border-2 border-[#090c16] bg-purple-400 px-2 py-0.5 font-pixel text-[9px] font-bold text-[#090c16] sm:inline-block" style={{ boxShadow: '2px 2px 0 #090c16' }}>
                  SLAY HACKS 26
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Multimodal Vision AI · Guardrailed Rules · MRF Ripple Lab</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Optional BYO-key Vision AI Settings */}
            <button
              type="button"
              onClick={() => setAiModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition ${
                aiConfig?.apiKey
                  ? 'border-purple-400/50 bg-purple-500/20 text-purple-200 hover:bg-purple-500/30'
                  : 'border-slate-700 bg-slate-900/90 text-slate-300 hover:border-purple-400/50 hover:text-white'
              }`}
              title="Configure optional live Vision AI key (Gemini / Claude / OpenAI)"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {aiConfig?.apiKey ? `${aiConfig.provider.toUpperCase()} LIVE` : 'AI Key'}
            </button>

            {/* City Rulebook Quick Switcher */}
            <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/90 p-1">
              {CITY_LIST.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => setCityId(city.id)}
                  title={`${city.name}, ${city.state} — ${city.agency}`}
                  className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold ${
                    cityId === city.id
                      ? 'bg-emerald-500 text-slate-950 shadow-sm'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {city.shortTag}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 pb-2 sm:px-6">
          {(
            [
              { id: 'xray', label: 'X-Ray & My Bin', icon: ScanLine },
              { id: 'cities', label: 'Cities & Leaderboard', icon: Trophy },
              { id: 'quiz', label: 'WishCycle Trap Quiz', icon: Sparkles },
              { id: 'benchmark', label: 'A/B Benchmark', icon: BarChart3 },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-slate-800 text-emerald-300 ring-1 ring-emerald-500/35'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        {activeTab === 'xray' && (
          <div className="space-y-5">
            {/* Hero Score Banner */}
            <section className="panel rounded-2xl p-5">
              <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-col items-center gap-4 sm:flex-row">
                  <div className="flex items-center gap-3">
                    <div className="pixel-card flex flex-col items-center bg-[#121626] px-2.5 pt-2 pb-1.5">
                      <RobloxMascot score={binSummary.cleanStreamScore} fireHazard={binSummary.fireHazardCount > 0} size={82} />
                      <span className="mt-1 font-pixel text-[8.5px] font-bold text-amber-300">BINNY BOT</span>
                    </div>
                    <ScoreGauge
                      score={binSummary.cleanStreamScore}
                      grade={binSummary.grade}
                      label={`${binSummary.city.shortTag} SCORE`}
                      size={136}
                    />
                  </div>
                  <div className="text-center sm:text-left">
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900/90 px-2.5 py-0.5 font-mono text-[10.5px] text-slate-300">
                      {binSummary.city.agency} · {binSummary.city.rejectionThresholdPct}% truck cap
                    </div>
                    <h2 className="mt-2 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                      {allFixed
                        ? 'Your stream is spotless — zero MRF damage!'
                        : binSummary.fireHazardCount > 0
                          ? 'Lithium battery alert — whole truckload rejected!'
                          : binSummary.contaminationRatePct > binSummary.city.rejectionThresholdPct
                            ? `Over ${binSummary.city.name}'s ${binSummary.city.rejectionThresholdPct}% cliff — one bad bag tanks it.`
                            : 'Almost clean — fix hidden traps to hit A+.'}
                    </h2>
                    <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-400">
                      Auditing <strong className="text-white">{binSummary.totalItems} items</strong> ({binSummary.totalComponents} separate packaging parts).
                      Real grocery items fail <strong className="text-rose-300">70.8%</strong> of the time under naive 6-class photo sorters — see your exact part-level autopsy below.
                    </p>

                    {/* Action buttons */}
                    <div className="mt-3.5 flex flex-wrap justify-center gap-2 sm:justify-start">
                      <button
                        type="button"
                        onClick={allFixed ? handleUndoAllFixes : handleFixEntireBin}
                        className={`pixel-btn inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2 font-pixel text-[10px] font-bold ${
                          allFixed
                            ? 'bg-slate-700 text-slate-100'
                            : 'bg-emerald-400 text-[#090c16]'
                        }`}
                      >
                        {allFixed ? (
                          <>
                            <RotateCcw className="h-3.5 w-3.5" /> Undo ({binSummary.unpreppedScore})
                          </>
                        ) : (
                          <>
                            <Wand2 className="h-3.5 w-3.5" /> Fix My Bin ({binSummary.cleanStreamScore}→100)
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLoadPreset(DEFAULT_DEMO_BIN, '0818290014231')}
                        className="pixel-btn whitespace-nowrap bg-[#242d49] px-2.5 py-2 font-pixel text-[9.5px] font-bold text-slate-100"
                      >
                        Dorm Bin
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLoadPreset(CLEAN_DORM_BIN, '0049000042566')}
                        className="pixel-btn whitespace-nowrap bg-[#113d34] px-2.5 py-2 font-pixel text-[9.5px] font-bold text-emerald-200"
                      >
                        Clean Bin
                      </button>
                      <button
                        type="button"
                        onClick={() => handleLoadPreset(NIGHTMARE_BIN, '0099999000707')}
                        className="pixel-btn whitespace-nowrap bg-[#4c1224] px-2.5 py-2 font-pixel text-[9.5px] font-bold text-rose-200"
                      >
                        Nightmare
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right KPI Grid */}
                <div className="grid w-full grid-cols-2 gap-2.5 lg:w-[330px] lg:shrink-0">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                    <div className="text-[10.5px] font-medium text-slate-400 uppercase">Contamination</div>
                    <div
                      className={`mt-1 font-mono text-2xl font-extrabold ${
                        binSummary.contaminationRatePct > binSummary.city.rejectionThresholdPct
                          ? 'text-rose-400'
                          : binSummary.contaminationRatePct > 2
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                      }`}
                    >
                      {binSummary.contaminationRatePct}%
                    </div>
                    <div className="font-mono text-[10px] text-slate-500">cap {binSummary.city.rejectionThresholdPct}%</div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                    <div className="text-[10.5px] font-medium text-slate-400 uppercase">MRF Damage Risk</div>
                    <div className={`mt-1 font-mono text-2xl font-extrabold ${binSummary.totalDamageUsd > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      ${binSummary.totalDamageUsd.toFixed(2)}
                    </div>
                    <div className="font-mono text-[10px] text-emerald-400/90">
                      ${binSummary.avoidedDamageUsd.toFixed(2)} avoided
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                    <div className="text-[10.5px] font-medium text-slate-400 uppercase">CO₂e Saved / Mo</div>
                    <div className="mt-1 font-mono text-2xl font-extrabold text-sky-300">
                      {binSummary.co2eSavedKgPerMonth}
                    </div>
                    <div className="font-mono text-[10px] text-slate-500">kg (4× bins/mo)</div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                    <div className="text-[10.5px] font-medium text-slate-400 uppercase">Hidden Hazards</div>
                    <div className="mt-1 font-mono text-2xl font-extrabold text-amber-300">
                      {binSummary.tanglerCount + binSummary.greaseCount + binSummary.fireHazardCount}
                    </div>
                    <div className="font-mono text-[10px] text-slate-500">
                      {binSummary.tanglerCount} film · {binSummary.greaseCount} grease · {binSummary.fireHazardCount} fire
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Main Workspace Split */}
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Left Column: X-Ray + Swap + Truckload Simulator */}
              <div className="space-y-5 lg:col-span-8">
                {/* Input Mode Selector */}
                <div className="panel rounded-2xl p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1 rounded-lg bg-slate-950/90 p-1">
                      <button
                        type="button"
                        onClick={() => setInputMode('ai_photo')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                          inputMode === 'ai_photo' ? 'bg-purple-500/25 text-purple-200 ring-1 ring-purple-400/40' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Camera className="h-3.5 w-3.5" /> AI Photo X-Ray
                      </button>
                      <button
                        type="button"
                        onClick={() => setInputMode('catalog')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                          inputMode === 'catalog' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Search className="h-3.5 w-3.5" /> 24 Real Items
                      </button>
                      <button
                        type="button"
                        onClick={() => setInputMode('barcode')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                          inputMode === 'barcode' ? 'bg-slate-800 text-sky-300' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Barcode className="h-3.5 w-3.5" /> Live Barcode
                      </button>
                      <button
                        type="button"
                        onClick={() => setInputMode('label')}
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold ${
                          inputMode === 'label' ? 'bg-slate-800 text-amber-200' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <FlaskConical className="h-3.5 w-3.5" /> AI Label Parser
                      </button>
                    </div>
                    <span className="font-mono text-[10px] text-slate-500">
                      AI extracts parts · City rules decide
                    </span>
                  </div>

                  {inputMode === 'ai_photo' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-purple-400/40 bg-purple-500/8 p-3">
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-white">
                            Scan any real grocery photo with Multimodal AI
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-400">
                            {aiConfig?.apiKey
                              ? `Connected live to ${aiConfig.provider.toUpperCase()} (${aiConfig.model}) — outputs pass strict JSON + confidence guardrails.`
                              : 'Zero-key demo ready: try the 3 cached AI vision traces below, or add a free Gemini / Claude / OpenAI key.'}
                          </div>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              void handlePhotoUpload(e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                          <button
                            type="button"
                            disabled={aiBusy}
                            onClick={() => fileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-purple-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-purple-400 disabled:opacity-60"
                          >
                            {aiBusy ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                            Upload Photo
                          </button>
                        </div>
                      </div>

                      {aiError && <p className="text-xs text-rose-300">{aiError}</p>}

                      <div className="grid gap-2.5 sm:grid-cols-3">
                        {CACHED_VISION_SCENARIOS.map((sc) => {
                          const previewProduct: Product = {
                            barcode: `VIS-${sc.id}`,
                            name: sc.label,
                            brand: '',
                            category: 'Takeout & Food',
                            origin: 'CACHED_AI',
                            naiveClassLabel: 'plastic',
                            naiveSaysRecycleWhole: true,
                            components: [],
                            trapSummary: '',
                            sourceNote: '',
                          };
                          return (
                            <button
                              key={sc.id}
                              type="button"
                              onClick={() => handleLoadCachedVision(sc.id)}
                              className={`pixel-btn flex items-center gap-2.5 p-2.5 text-left ${
                                selectedBarcode === `VIS-${sc.id}`
                                  ? 'border-purple-300 bg-purple-500/25'
                                  : 'border-[#353f63] bg-[#121626] hover:border-purple-400/70'
                              }`}
                            >
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center border-2 border-[#2a3354] bg-[#1c233a]">
                                <PixelItemSprite product={previewProduct} size={40} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="truncate font-pixel text-[10px] font-bold text-white">{sc.label}</span>
                                </div>
                                <span className="mt-0.5 inline-block border border-purple-400/40 bg-purple-500/20 px-1 py-0.5 font-pixel text-[7.5px] font-bold text-purple-200">
                                  AI TRACE
                                </span>
                                <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-400">{sc.sceneHint}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {inputMode === 'catalog' && (
                    <div>
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Filter groceries (e.g., oat milk, pizza, soap, battery, mailer)..."
                        className="mb-2.5 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                      />
                      <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto pr-1">
                        {filteredCatalog.map((p) => {
                          const isSel = p.barcode === selectedBarcode;
                          const a = autopsyProduct(p, cityId);
                          return (
                            <button
                              key={p.barcode}
                              type="button"
                              onClick={() => {
                                setSelectedBarcode(p.barcode);
                                setSelectedCompId(null);
                              }}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                                isSel
                                  ? 'border-emerald-400/70 bg-emerald-500/15 text-white'
                                  : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  a.rawScore >= 88 ? 'bg-emerald-400' : a.rawScore >= 65 ? 'bg-amber-400' : 'bg-rose-400'
                                }`}
                              />
                              {p.name.length > 30 ? `${p.name.slice(0, 29)}…` : p.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {inputMode === 'barcode' && (
                    <form onSubmit={handleBarcodeLookup} className="space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={barcodeInput}
                          onChange={(e) => setBarcodeInput(e.target.value)}
                          placeholder="Enter any UPC/EAN barcode (try 3017620422003 for Nutella or 5449000000996 for Coke)"
                          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={lookupLoading}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-60"
                        >
                          {lookupLoading ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                          Lookup
                        </button>
                      </div>
                      {lookupError && <p className="text-xs text-rose-400">{lookupError}</p>}
                    </form>
                  )}

                  {inputMode === 'label' && (
                    <form onSubmit={handleLabelParse} className="space-y-2">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={labelInput}
                          onChange={(e) => setLabelInput(e.target.value)}
                          placeholder='e.g. "clear PET bottle with shrink sleeve, foil seal, and spring pump"'
                          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={aiBusy}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-purple-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-purple-400 disabled:opacity-60"
                        >
                          {aiBusy && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                          {aiConfig?.apiKey ? 'Decompose w/ AI' : 'Parse Parts'}
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        {aiConfig?.apiKey
                          ? `Hybrid mode: calls ${aiConfig.provider.toUpperCase()} with strict JSON guardrails and falls back deterministically on error.`
                          : 'Zero-key fallback: runs deterministic taxonomy parser (add an AI key in header for live LLM decomposition).'}
                      </p>
                    </form>
                  )}
                </div>

                {/* Signature Exploded Packaging X-Ray SVG Graph */}
                <AutopsyGraph
                  autopsy={activeAutopsy}
                  selectedCompId={selectedCompId}
                  onSelectComp={setSelectedCompId}
                  onToggleFix={handleToggleComponentFix}
                />

                {/* Responsible AI Extraction & Guardrail Audit Trail */}
                <AiAuditPanel product={activeProduct} />

                {/* Swap Recommendation Card */}
                {swapRec && (
                  <div className="panel flex flex-wrap items-center justify-between gap-3 rounded-2xl border-emerald-500/25 p-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-emerald-300 uppercase">
                        <Sparkles className="h-3.5 w-3.5" /> Cleaner Packaging Swap (+{swapRec.scoreGain} pts)
                      </div>
                      <p className="mt-1 text-sm font-semibold text-white">
                        Swap for <span className="text-emerald-300">{swapRec.alternative.name}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Score jumps <strong>{swapRec.originalScore} → {swapRec.alternativeScore}</strong> · Saves <strong>${swapRec.damageSavedUsd.toFixed(2)}</strong> MRF risk per unit.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleApplySwap(activeProduct.barcode, swapRec.alternative.barcode)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-200 ring-1 ring-emerald-400/40 transition hover:bg-emerald-500/30"
                    >
                      Swap in Bin <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                {/* Truckload Ripple Simulator */}
                <TruckSimulator
                  sim={truckSim}
                  cityName={binSummary.city.name}
                  households={households}
                  onHouseholdsChange={setHouseholds}
                />
              </div>

              {/* Right Column: Active Kitchen Bin & Top Offenders */}
              <div className="space-y-5 lg:col-span-4">
                {/* Top Offenders Fix Queue */}
                <div className="panel rounded-2xl p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-xs font-bold tracking-wide text-slate-200 uppercase">
                      To-Fix List (By MRF Damage)
                    </h3>
                    <span className="font-mono text-[10px] text-slate-400">
                      {binSummary.topOffenders.filter((o) => !o.isFixed).length} open
                    </span>
                  </div>
                  {binSummary.topOffenders.length === 0 ? (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center text-xs text-emerald-200">
                      Zero contamination traps in this bin!
                    </div>
                  ) : (
                    <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                      {binSummary.topOffenders.slice(0, 12).map((off) => (
                        <div
                          key={`${off.barcode}-${off.componentId}`}
                          className={`rounded-xl border p-2.5 transition ${
                            off.isFixed
                              ? 'border-emerald-500/25 bg-emerald-500/5 opacity-70'
                              : 'border-slate-800 bg-slate-900/75 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedBarcode(off.barcode);
                                setSelectedCompId(off.componentId);
                              }}
                              className="min-w-0 flex-1 text-left"
                            >
                              <div className="flex items-center gap-1.5">
                                {off.isFixed && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
                                <span className={`truncate text-xs font-semibold ${off.isFixed ? 'text-emerald-200 line-through' : 'text-white'}`}>
                                  {off.componentName}
                                </span>
                              </div>
                              <div className="mt-0.5 truncate text-[10.5px] text-slate-400">{off.name}</div>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleBinOffender(off.barcode, off.componentId)}
                              className={`shrink-0 rounded-md px-2 py-1 font-mono text-[10px] font-bold ${
                                off.isFixed
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-rose-500/20 text-rose-200 hover:bg-emerald-500/25 hover:text-emerald-200'
                              }`}
                            >
                              {off.isFixed ? 'DONE' : `FIX -$${off.damageUsd.toFixed(2)}`}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Items in Active Bin */}
                <div className="panel rounded-2xl p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-xs font-bold tracking-wide text-slate-200 uppercase">
                      Active Kitchen Bin ({binSummary.totalItems})
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleAdjustQty(activeProduct.barcode, 1)}
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2 py-1 text-[10px] font-bold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      <Plus className="h-3 w-3" /> Add Selected
                    </button>
                  </div>

                  <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                    {binSummary.itemAutopsies.map(({ item, autopsy, totalQtyDamageUsd }) => (
                      <div
                        key={item.barcode}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition ${
                          selectedBarcode === item.barcode
                            ? 'border-emerald-400/55 bg-emerald-500/10'
                            : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBarcode(item.barcode);
                            setSelectedCompId(null);
                          }}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#353f63] bg-[#121626]">
                            <PixelItemSprite product={autopsy.product} size={24} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-semibold text-white">{autopsy.product.name}</div>
                            <div className="mt-0.5 flex items-center gap-2 font-mono text-[10px]">
                              <span className={autopsy.currentScore >= 88 ? 'text-emerald-400' : autopsy.currentScore >= 65 ? 'text-amber-300' : 'text-rose-400'}>
                                {autopsy.currentScore} ({autopsy.currentGrade})
                              </span>
                              <span className="text-slate-500">
                                {totalQtyDamageUsd > 0 ? `$${totalQtyDamageUsd.toFixed(2)} risk` : 'clean'}
                              </span>
                            </div>
                          </div>
                        </button>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleAdjustQty(item.barcode, -1)}
                            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700 bg-slate-950 text-slate-300 hover:text-white"
                            aria-label="Decrease quantity"
                          >
                            {item.quantity === 1 ? <Trash2 className="h-3 w-3 text-rose-400" /> : <Minus className="h-3 w-3" />}
                          </button>
                          <span className="w-5 text-center font-mono text-xs font-bold text-white">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => handleAdjustQty(item.barcode, 1)}
                            className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-700 bg-slate-950 text-slate-300 hover:text-white"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'cities' && (
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <CityBattle
                summaries={cityBattleSummaries}
                activeCityId={cityId}
                onSelectCity={(id) => setCityId(id)}
              />
            </div>
            <div className="lg:col-span-7">
              <LeaderboardPanel
                entries={rankedBoard}
                userBin={binSummary}
                groupName={groupName}
                onSaveUserScore={handleSaveUserScore}
              />
            </div>
          </div>
        )}

        {activeTab === 'quiz' && (
          <div className="mx-auto max-w-3xl">
            <TrapQuiz cityId={cityId} onInspectProduct={handleInspectFromQuiz} />
          </div>
        )}

        {activeTab === 'benchmark' && <BenchmarkPanel />}
      </main>

      <AiConfigModal
        open={aiModalOpen}
        config={aiConfig}
        onClose={() => setAiModalOpen(false)}
        onSave={handleSaveAiConfig}
      />
    </div>
  );
}
