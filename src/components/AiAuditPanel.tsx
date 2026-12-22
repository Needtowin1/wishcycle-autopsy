import { AlertTriangle, Bot, CheckCircle2, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { CONFIDENCE_THRESHOLD } from '../core/aiAutopsy.ts';
import { Product } from '../core/types.ts';

interface AiAuditPanelProps {
  product: Product;
}

export function AiAuditPanel({ product }: AiAuditPanelProps) {
  const [showJson, setShowJson] = useState(false);
  const audit = product.aiAudit;
  if (!audit) return null;

  return (
    <div className="panel rounded-2xl border-purple-500/30 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-purple-400/40 bg-purple-500/15">
            <Bot className="h-4 w-4 text-purple-300" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-xs font-bold tracking-wide text-white uppercase">
                Responsible AI Extraction Audit
              </h4>
              <span className="rounded-full border border-purple-400/35 bg-purple-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-purple-200">
                {audit.mode}
              </span>
            </div>
            <p className="font-mono text-[10.5px] text-slate-400">
              {audit.provider} · {audit.model} · {audit.latencyMs} ms · Confidence floor {Math.round(CONFIDENCE_THRESHOLD * 100)}%
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowJson((v) => !v)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[10.5px] text-slate-300 hover:border-slate-500 hover:text-white"
        >
          {showJson ? 'Hide' : 'Inspect'} JSON
          {showJson ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Guardrail checks */}
      <div className="mt-3 space-y-1.5">
        {audit.guardrailFlags.map((flag, i) => {
          const isWarn = /stripped|blocked|downgraded|confidence-capped|unavailable|abstention|empty/i.test(flag);
          return (
            <div
              key={i}
              className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-[11.5px] ${
                isWarn
                  ? 'border-amber-500/35 bg-amber-500/10 text-amber-100'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100'
              }`}
            >
              {isWarn ? (
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              ) : (
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              )}
              <span>{flag}</span>
            </div>
          );
        })}
      </div>

      {/* Per-component confidence bars */}
      {product.components.some((c) => typeof c.aiConfidence === 'number') && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {product.components.map((c) => {
            const conf = c.aiConfidence ?? 1;
            const pct = Math.round(conf * 100);
            const low = Boolean(c.needsManualCheck);
            return (
              <div
                key={c.id}
                className={`rounded-xl border p-2.5 ${
                  low ? 'border-amber-500/35 bg-amber-500/8' : 'border-slate-800 bg-slate-900/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate font-semibold text-white">{c.name}</span>
                  <span
                    className={`shrink-0 font-mono font-bold ${
                      low ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {pct}% {low ? 'VERIFY' : 'OK'}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${low ? 'bg-amber-400' : 'bg-emerald-400'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {c.visualEvidence && (
                  <p className="mt-1.5 text-[10.5px] leading-snug text-slate-400">{c.visualEvidence}</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showJson && (
        <pre className="mt-3 max-h-56 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-[10.5px] text-emerald-200">
          {audit.rawJsonPreview}
        </pre>
      )}

      <div className="mt-3 flex items-center gap-1.5 text-[10.5px] text-slate-400">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
        <span>
          <strong>Hard rule boundary:</strong> AI extracts parts & uncertainty only. Municipal verdicts are 100% deterministic.
        </span>
      </div>
    </div>
  );
}
