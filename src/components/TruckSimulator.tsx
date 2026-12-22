import { AlertOctagon, CheckCircle2, Flame, TrendingDown, Truck } from 'lucide-react';
import { TruckSimulationResult } from '../core/types.ts';
import { PixelTruckSprite } from './PixelArt.tsx';

interface TruckSimulatorProps {
  sim: TruckSimulationResult;
  cityName: string;
  households: number;
  onHouseholdsChange: (n: number) => void;
}

export function TruckSimulator({ sim, cityName, households, onHouseholdsChange }: TruckSimulatorProps) {
  const maxCount = Math.max(1, ...sim.histogram.map((b) => b.count));

  const badge =
    sim.verdict === 'CLEAN_BALE'
      ? {
          bg: 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300',
          icon: <CheckCircle2 className="h-4 w-4 text-emerald-400" />,
          text: 'CLEAN BALE — ACCEPTED',
        }
      : sim.verdict === 'DOWNGRADED'
        ? {
            bg: 'bg-amber-500/15 border-amber-500/45 text-amber-300',
            icon: <TrendingDown className="h-4 w-4 text-amber-400" />,
            text: 'DOWNGRADED — FEE HIT',
          }
        : {
            bg: 'bg-rose-500/15 border-rose-500/50 text-rose-300',
            icon: <AlertOctagon className="h-4 w-4 text-rose-400" />,
            text: sim.fireEventRisk ? 'REJECTED — FIRE HAZARD' : 'REJECTED TO LANDFILL',
          };

  return (
    <div className={`panel rounded-md p-5 ${sim.verdict === 'REJECTED_LANDFILL' ? 'panel-glow-crimson' : sim.verdict === 'CLEAN_BALE' ? 'panel-glow-emerald' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="pixel-card flex items-center justify-center bg-[#121626] p-2">
            <PixelTruckSprite verdict={sim.verdict} fire={sim.fireEventRisk} size={78} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Truck className="h-4 w-4 text-emerald-400" />
              <h3 className="font-pixel text-xs font-bold tracking-wide text-slate-100 uppercase">
                Truckload Ripple Sim
              </h3>
              <span className="border-2 border-[#090c16] bg-purple-500/25 px-2 py-0.5 font-pixel text-[9px] font-bold text-purple-200">
                {sim.runs.toLocaleString()} RUNS
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-300">
              What happens if <strong className="text-amber-300">{households}</strong> dorms/apartments in {cityName} copy your bin?
            </p>
          </div>
        </div>

        <span className={`inline-flex items-center gap-1.5 border-2 border-[#090c16] px-3 py-1 font-pixel text-[10px] font-bold ${badge.bg}`} style={{ boxShadow: '2px 2px 0 #090c16' }}>
          {badge.icon}
          {badge.text}
        </span>
      </div>

      {/* Slider */}
      <div className="mt-4 flex items-center gap-3">
        <span className="text-xs font-medium text-slate-400">Scale:</span>
        <input
          type="range"
          min={25}
          max={500}
          step={25}
          value={households}
          onChange={(e) => onHouseholdsChange(Number(e.target.value))}
          className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-slate-800 accent-emerald-500"
        />
        <span className="w-24 text-right font-mono text-xs font-bold text-white">{households} rooms</span>
      </div>

      {sim.fireEventRisk && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-500/50 bg-red-500/15 px-3 py-2 text-xs text-red-200">
          <Flame className="h-4 w-4 shrink-0 text-red-400" />
          <span>
            <strong>Immediate load rejection:</strong> Embedded lithium-ion battery detected. Crushing it risks a MRF conveyor fire (\$4,500+ emergency hazard penalty added).
          </span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-[11px] text-slate-400">Rejection Risk</div>
          <div className={`mt-1 font-mono text-xl font-extrabold ${sim.rejectionProbabilityPct >= 40 ? 'text-rose-400' : sim.rejectionProbabilityPct >= 15 ? 'text-amber-300' : 'text-emerald-400'}`}>
            {sim.rejectionProbabilityPct}%
          </div>
          <div className="font-mono text-[10px] text-slate-500">cap: {sim.rejectionThresholdPct}%</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-[11px] text-slate-400">Expected Truck Value</div>
          <div className={`mt-1 font-mono text-xl font-extrabold ${sim.expectedNetValueUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {sim.expectedNetValueUsd >= 0 ? `+$${sim.expectedNetValueUsd}` : `-$${Math.abs(sim.expectedNetValueUsd)}`}
          </div>
          <div className="font-mono text-[10px] text-slate-500">10-ton load net</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-[11px] text-slate-400">P10–P90 Contam.</div>
          <div className="mt-1 font-mono text-xl font-extrabold text-slate-100">
            {sim.p10ContaminationPct}–{sim.p90ContaminationPct}%
          </div>
          <div className="font-mono text-[10px] text-slate-500">seeded variance</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-[11px] text-slate-400">Landfill CO₂e Penalty</div>
          <div className="mt-1 font-mono text-xl font-extrabold text-amber-300">
            {sim.estimatedCo2ePenaltyTons}t
          </div>
          <div className="font-mono text-[10px] text-slate-500">per truckload</div>
        </div>
      </div>

      {/* Histogram Chart */}
      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
          <span>Contamination distribution across {sim.runs.toLocaleString()} simulated 10-ton truckloads</span>
          <span className="font-mono text-rose-300">Red = exceeds {cityName} {sim.rejectionThresholdPct}% cap</span>
        </div>
        <div className="flex h-28 items-end gap-1 rounded-xl border border-slate-800/80 bg-slate-950/70 p-3">
          {sim.histogram.map((b) => {
            const heightPct = Math.max(4, Math.round((b.count / maxCount) * 100));
            return (
              <div key={b.bucketLabel} className="group flex h-full flex-1 flex-col items-center justify-end">
                <div
                  title={`${b.bucketLabel}: ${b.count} runs`}
                  className={`w-full rounded-t transition-all duration-300 ${
                    b.rejected ? 'bg-rose-500/80 group-hover:bg-rose-400' : 'bg-emerald-500/75 group-hover:bg-emerald-400'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
            );
          })}
        </div>
        <div className="mt-1 flex justify-between font-mono text-[9.5px] text-slate-500">
          <span>{sim.histogram[0]?.bucketLabel}</span>
          <span>Threshold: {sim.rejectionThresholdPct}%</span>
          <span>{sim.histogram[sim.histogram.length - 1]?.bucketLabel}</span>
        </div>
      </div>
    </div>
  );
}
