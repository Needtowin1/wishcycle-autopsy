import { CheckCircle2, Flame, AlertTriangle, Trash2, MapPin, ShieldCheck, Wrench } from 'lucide-react';
import { BinVerdict, ComponentAutopsy, ProductAutopsy } from '../core/types.ts';
import { PixelItemSprite } from './PixelArt.tsx';

interface AutopsyGraphProps {
  autopsy: ProductAutopsy;
  selectedCompId: string | null;
  onSelectComp: (id: string) => void;
  onToggleFix: (id: string) => void;
}

export function verdictColor(verdict: BinVerdict, isFixed = false): {
  stroke: string;
  bg: string;
  border: string;
  text: string;
  label: string;
} {
  if (isFixed && verdict !== 'RECYCLE') {
    return {
      stroke: '#10b981',
      bg: 'bg-emerald-500/15',
      border: 'border-emerald-500/50',
      text: 'text-emerald-300',
      label: verdict === 'PREP_AND_RECYCLE' ? 'PREPPED ✓' : 'SEPARATED ✓',
    };
  }
  switch (verdict) {
    case 'RECYCLE':
      return {
        stroke: '#10b981',
        bg: 'bg-emerald-500/12',
        border: 'border-emerald-500/40',
        text: 'text-emerald-300',
        label: 'RECYCLE',
      };
    case 'PREP_AND_RECYCLE':
      return {
        stroke: '#f59e0b',
        bg: 'bg-amber-500/12',
        border: 'border-amber-500/45',
        text: 'text-amber-300',
        label: 'PREP FIRST',
      };
    case 'DROP_OFF':
      return {
        stroke: '#38bdf8',
        bg: 'bg-sky-500/12',
        border: 'border-sky-500/45',
        text: 'text-sky-300',
        label: 'DROP-OFF',
      };
    case 'HAZARDOUS':
      return {
        stroke: '#ef4444',
        bg: 'bg-red-500/15',
        border: 'border-red-500/60',
        text: 'text-red-300',
        label: 'FIRE HAZARD',
      };
    default:
      return {
        stroke: '#f43f5e',
        bg: 'bg-rose-500/12',
        border: 'border-rose-500/45',
        text: 'text-rose-300',
        label: 'TRASH',
      };
  }
}

function VerdictIcon({ verdict, isFixed }: { verdict: BinVerdict; isFixed: boolean }) {
  if (isFixed) return <CheckCircle2 className="h-4 w-4 text-emerald-400" />;
  switch (verdict) {
    case 'RECYCLE':
      return <ShieldCheck className="h-4 w-4 text-emerald-400" />;
    case 'PREP_AND_RECYCLE':
      return <Wrench className="h-4 w-4 text-amber-400" />;
    case 'DROP_OFF':
      return <MapPin className="h-4 w-4 text-sky-400" />;
    case 'HAZARDOUS':
      return <Flame className="h-4 w-4 text-red-400" />;
    default:
      return <Trash2 className="h-4 w-4 text-rose-400" />;
  }
}

export function AutopsyGraph({ autopsy, selectedCompId, onSelectComp, onToggleFix }: AutopsyGraphProps) {
  const parts = autopsy.components;
  const activeComp: ComponentAutopsy | undefined =
    parts.find((c) => c.component.id === selectedCompId) ?? parts.find((c) => !c.isFixed) ?? parts[0];

  // Dynamic positions for clean radial/vertical split layout in SVG coordinates (720 x 280)
  const cx = 195;
  const cy = 140;
  const targetX = 435;
  const count = parts.length;
  const topPad = count === 1 ? 140 : count === 2 ? 95 : 46;
  const bottomPad = count === 1 ? 140 : count === 2 ? 185 : 234;
  const stepY = count === 1 ? 0 : (bottomPad - topPad) / (count - 1);

  return (
    <div className="panel grid-bg overflow-hidden rounded-2xl p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.9)]" />
            <h3 className="text-sm font-semibold tracking-wide text-slate-200 uppercase">
              Exploded Packaging X-Ray
            </h3>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase ${
                autopsy.product.origin === 'LIVE_AI'
                  ? 'border border-purple-400/50 bg-purple-500/20 text-purple-200'
                  : autopsy.product.origin === 'CACHED_AI'
                    ? 'border border-purple-400/40 bg-purple-500/12 text-purple-300'
                    : autopsy.product.origin === 'LIVE'
                      ? 'border border-sky-400/40 bg-sky-500/15 text-sky-300'
                      : autopsy.product.origin === 'SIM'
                        ? 'border border-amber-400/40 bg-amber-500/15 text-amber-200'
                        : 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
              }`}
            >
              {autopsy.product.origin === 'LIVE_AI'
                ? 'LIVE VISION AI'
                : autopsy.product.origin === 'CACHED_AI'
                  ? 'CACHED AI VISION'
                  : autopsy.product.origin === 'LIVE'
                    ? 'LIVE OFF API'
                    : autopsy.product.origin === 'SIM'
                      ? 'LOCAL PARSER'
                      : 'CACHED SPEC'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">{autopsy.ruleSummary}</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-1 font-mono text-slate-300">
            Naive AI: <strong className={autopsy.naiveWouldContaminate ? 'text-rose-400' : 'text-emerald-400'}>
              {autopsy.product.naiveSaysRecycleWhole ? `Recycle (${autopsy.product.naiveClassLabel})` : 'Trash'}
            </strong>
          </span>
          <span className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 font-mono text-emerald-200">
            WishCycle: <strong>{autopsy.currentScore}/100 ({autopsy.currentGrade})</strong>
          </span>
        </div>
      </div>

      {/* Interactive Isometric Sprite + Node-Link Diagram */}
      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Adorable Isometric Pixel Pedestal */}
        <div className="pixel-card flex shrink-0 flex-row items-center gap-3 overflow-hidden bg-[#121626] p-3 sm:w-44 sm:flex-col sm:justify-center sm:text-center">
          <div className="animate-pixel-bounce flex items-center justify-center border-2 border-[#353f63] bg-[#1b2238] p-2">
            <PixelItemSprite product={autopsy.product} size={74} />
          </div>
          <div className="w-full min-w-0">
            <div className="font-pixel text-[9px] text-amber-300 uppercase">SPECIMEN</div>
            <div className="mt-0.5 line-clamp-2 break-words text-[11px] font-bold leading-snug text-white" title={autopsy.product.name}>
              {autopsy.product.name}
            </div>
            <div className="mt-1 font-mono text-[10px] text-slate-400">
              {autopsy.totalWeightGrams}g · {parts.length} parts
            </div>
          </div>
        </div>

        <div className="min-w-0 flex-1 overflow-x-auto">
          <div className="min-w-[540px]">
          <svg viewBox="0 0 720 280" className="h-[250px] w-full select-none sm:h-[268px]">
            <defs>
              <filter id="glowSoft" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Curved connection beams from product node to each component node */}
            {parts.map((comp, i) => {
              const py = topPad + i * stepY;
              const style = verdictColor(comp.rule.verdict, comp.isFixed);
              const d = `M ${cx + 96} ${cy} C ${cx + 170} ${cy}, ${targetX - 80} ${py}, ${targetX} ${py}`;
              const isSelected = activeComp?.component.id === comp.component.id;
              return (
                <g key={`edge-${comp.component.id}`}>
                  <path
                    d={d}
                    fill="none"
                    stroke={style.stroke}
                    strokeOpacity={isSelected ? 0.95 : 0.45}
                    strokeWidth={isSelected ? 3.2 : 2}
                    strokeDasharray={!comp.isFixed && comp.rule.verdict !== 'RECYCLE' ? '6 5' : undefined}
                    className={!comp.isFixed && comp.rule.verdict !== 'RECYCLE' ? 'animate-pulse-line' : ''}
                  />
                  <circle cx={targetX} cy={py} r={isSelected ? 5.5 : 4} fill={style.stroke} filter="url(#glowSoft)" />
                </g>
              );
            })}

            {/* Center Product Node */}
            <g>
              <rect
                x={20}
                y={cy - 58}
                width={272}
                height={116}
                rx={16}
                fill="rgba(15, 23, 32, 0.96)"
                stroke={autopsy.fireHazard ? '#ef4444' : autopsy.currentScore >= 88 ? '#10b981' : autopsy.currentScore >= 65 ? '#f59e0b' : '#f43f5e'}
                strokeWidth={2}
              />
              <text x={38} y={cy - 30} fill="#94a3b8" fontSize={10} fontFamily="JetBrains Mono, monospace">
                UPC {autopsy.product.barcode}
              </text>
              <text x={38} y={cy - 6} fill="#f8fafc" fontSize={14} fontWeight={700} fontFamily="Inter, sans-serif">
                {autopsy.product.name.length > 29 ? `${autopsy.product.name.slice(0, 28)}…` : autopsy.product.name}
              </text>
              <text x={38} y={cy + 16} fill="#94a3b8" fontSize={11} fontFamily="Inter, sans-serif">
                {autopsy.totalWeightGrams}g total · {parts.length} packaging part{parts.length === 1 ? '' : 's'}
              </text>
              <rect
                x={38}
                y={cy + 28}
                width={106}
                height={20}
                rx={6}
                fill={autopsy.currentScore >= 88 ? 'rgba(16,185,129,0.2)' : autopsy.currentScore >= 65 ? 'rgba(245,158,11,0.2)' : 'rgba(244,63,94,0.2)'}
              />
              <text
                x={46}
                y={cy + 42}
                fill={autopsy.currentScore >= 88 ? '#6ee7b7' : autopsy.currentScore >= 65 ? '#fcd34d' : '#fda4af'}
                fontSize={10.5}
                fontWeight={700}
                fontFamily="JetBrains Mono, monospace"
              >
                {autopsy.currentDamageUsd > 0 ? `$${autopsy.currentDamageUsd.toFixed(2)} MRF RISK` : 'CLEAN · $0 RISK'}
              </text>
              {autopsy.naiveWouldContaminate && (
                <text x={152} y={cy + 42} fill="#fb7185" fontSize={10} fontWeight={600} fontFamily="JetBrains Mono, monospace">
                  NAIVE MISS!
                </text>
              )}
            </g>

            {/* Sub-component nodes */}
            {parts.map((comp, i) => {
              const py = topPad + i * stepY;
              const style = verdictColor(comp.rule.verdict, comp.isFixed);
              const isSelected = activeComp?.component.id === comp.component.id;
              const needsFix = comp.rule.verdict !== 'RECYCLE';
              return (
                <g
                  key={comp.component.id}
                  onClick={() => onSelectComp(comp.component.id)}
                  className="cursor-pointer"
                >
                  <rect
                    x={targetX + 8}
                    y={py - 23}
                    width={260}
                    height={46}
                    rx={11}
                    fill={isSelected ? 'rgba(30, 41, 59, 0.98)' : 'rgba(15, 23, 32, 0.94)'}
                    stroke={style.stroke}
                    strokeWidth={isSelected ? 2.2 : 1.3}
                  />
                  <text x={targetX + 20} y={py - 5} fill="#f1f5f9" fontSize={11.8} fontWeight={600} fontFamily="Inter, sans-serif">
                    {comp.component.name.length > 26 ? `${comp.component.name.slice(0, 25)}…` : comp.component.name}
                  </text>
                  <text x={targetX + 20} y={py + 12} fill="#94a3b8" fontSize={10} fontFamily="JetBrains Mono, monospace">
                    {comp.component.material.replaceAll('_', ' ')} · {comp.component.weightGrams}g
                  </text>
                  <rect
                    x={targetX + 184}
                    y={py - 11}
                    width={76}
                    height={22}
                    rx={6}
                    fill={style.stroke}
                    fillOpacity={0.2}
                  />
                  <text
                    x={targetX + 222}
                    y={py + 4}
                    textAnchor="middle"
                    fill={comp.isFixed && needsFix ? '#6ee7b7' : style.stroke}
                    fontSize={9.2}
                    fontWeight={700}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {style.label}
                  </text>
                </g>
              );
            })}
          </svg>
          </div>
        </div>
      </div>

      {/* Selected Component Inspector */}
      {activeComp && (
        <div className={`mt-3 rounded-xl border p-3.5 ${verdictColor(activeComp.rule.verdict, activeComp.isFixed).border} ${verdictColor(activeComp.rule.verdict, activeComp.isFixed).bg}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <VerdictIcon verdict={activeComp.rule.verdict} isFixed={activeComp.isFixed} />
                <span className="font-semibold text-white">{activeComp.component.name}</span>
                <span className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                  {activeComp.rule.ruleCitation}
                </span>
                {activeComp.naiveMissedTrap && (
                  <span className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-200">
                    <AlertTriangle className="h-3 w-3" /> Blind to Naive AI
                  </span>
                )}
                {activeComp.component.needsManualCheck && (
                  <span className="inline-flex items-center gap-1 rounded bg-amber-500/25 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                    VERIFY MANUALLY ({Math.round((activeComp.component.aiConfidence ?? 0.5) * 100)}%)
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{activeComp.rule.reason}</p>
              {activeComp.rule.prepStep && (
                <p className="mt-1.5 text-xs font-medium text-white">
                  Action ({autopsy.city.name}): <span className="text-amber-200">{activeComp.rule.prepStep}</span>
                </p>
              )}
            </div>
            {activeComp.rule.verdict !== 'RECYCLE' && (
              <button
                type="button"
                onClick={() => onToggleFix(activeComp.component.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeComp.isFixed
                    ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                    : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                }`}
              >
                {activeComp.isFixed ? 'Prepped ✓ (Undo)' : `Apply Fix (-$${activeComp.rawDamageUsd.toFixed(2)})`}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
