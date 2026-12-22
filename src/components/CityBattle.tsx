import { MapPin } from 'lucide-react';
import { BinSummary, CityId } from '../core/types.ts';

interface CityBattleProps {
  summaries: BinSummary[];
  activeCityId: CityId;
  onSelectCity: (id: CityId) => void;
}

export function CityBattle({ summaries, activeCityId, onSelectCity }: CityBattleProps) {
  const sorted = [...summaries].sort((a, b) => b.cleanStreamScore - a.cleanStreamScore);

  return (
    <div className="panel rounded-2xl p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-sky-400" />
          <h3 className="text-sm font-semibold tracking-wide text-slate-200 uppercase">
            Same Bin, 5 US Cities
          </h3>
        </div>
        <span className="text-xs text-slate-400">Click any city to switch active rulebook</span>
      </div>

      <div className="space-y-2.5">
        {sorted.map((s) => {
          const isActive = s.city.id === activeCityId;
          const barColor =
            s.cleanStreamScore >= 88
              ? 'bg-emerald-500'
              : s.cleanStreamScore >= 72
                ? 'bg-amber-500'
                : s.cleanStreamScore >= 55
                  ? 'bg-orange-500'
                  : 'bg-rose-500';
          const overCap = s.contaminationRatePct > s.city.rejectionThresholdPct;

          return (
            <button
              key={s.city.id}
              type="button"
              onClick={() => onSelectCity(s.city.id)}
              className={`w-full rounded-xl border p-3 text-left transition ${
                isActive
                  ? 'border-emerald-400/60 bg-emerald-500/10'
                  : 'border-slate-800/90 bg-slate-900/55 hover:border-slate-700 hover:bg-slate-900/90'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2 whitespace-nowrap">
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-200">
                    {s.city.shortTag}
                  </span>
                  <span className="text-sm font-semibold text-white">
                    {s.city.name}, {s.city.state}
                  </span>
                  {isActive && (
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                      ACTIVE
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 whitespace-nowrap font-mono text-xs">
                  <span className={overCap ? 'text-rose-400' : 'text-emerald-300'}>
                    {s.contaminationRatePct}% <span className="text-slate-500">/ {s.city.rejectionThresholdPct}%</span>
                  </span>
                  <span className="min-w-[66px] text-right text-sm font-extrabold text-white">
                    {s.cleanStreamScore} <span className="text-[11px] font-semibold text-slate-400">({s.grade})</span>
                  </span>
                </div>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                  style={{ width: `${s.cleanStreamScore}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
