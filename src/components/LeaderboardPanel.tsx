import { Download, Flame, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import { CITIES } from '../core/cities.ts';
import { BinSummary, LeaderboardEntry } from '../core/types.ts';
import { MiniBlockAvatar } from './PixelArt.tsx';
import { downloadShareCardPng } from './ShareCard.ts';

interface LeaderboardPanelProps {
  entries: LeaderboardEntry[];
  userBin: BinSummary;
  groupName: string;
  onSaveUserScore: (name: string) => void;
}

export function LeaderboardPanel({ entries, userBin, groupName, onSaveUserScore }: LeaderboardPanelProps) {
  const [draftName, setDraftName] = useState(groupName);
  const [savedNotice, setSavedNotice] = useState(false);

  const userRank = entries.findIndex((e) => e.isUser) + 1;

  const handleSave = () => {
    const clean = draftName.trim() || 'My Kitchen Bin';
    onSaveUserScore(clean);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="panel rounded-2xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-400" />
            <h3 className="text-sm font-semibold tracking-wide text-slate-200 uppercase">
              Clean-Stream Leaderboard
            </h3>
            <span className="rounded-full border border-amber-400/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
              DEMO SEEDED
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Ranked by <strong className="text-white">damage-weighted Clean-Stream Score</strong> & contamination % — never raw weight, so small apartments compete fairly.
          </p>
        </div>

        <button
          type="button"
          onClick={() => downloadShareCardPng(draftName.trim() || 'My Kitchen Bin', userBin, userRank || undefined)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
        >
          <Download className="h-3.5 w-3.5" />
          Download Share Card
        </button>
      </div>

      {/* Save My Bin Score inline form */}
      <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-3">
        <Users className="h-4 w-4 shrink-0 text-emerald-400" />
        <input
          type="text"
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          placeholder="Name your dorm, floor, or apartment..."
          maxLength={36}
          className="min-w-[180px] flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
        />
        <div className="font-mono text-xs text-slate-300">
          Live: <strong className="text-emerald-300">{userBin.cleanStreamScore} ({userBin.grade})</strong>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
        >
          {savedNotice ? 'Saved ✓' : 'Post My Bin'}
        </button>
      </div>

      {/* Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              <th className="py-2 pr-2">#</th>
              <th className="py-2 pr-3">Dorm / Group</th>
              <th className="py-2 pr-3">City</th>
              <th className="py-2 pr-3 text-right">Contam.</th>
              <th className="py-2 pr-3 text-right">Streak</th>
              <th className="py-2 text-right">Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {entries.map((entry, idx) => {
              const city = CITIES[entry.cityId];
              return (
                <tr
                  key={entry.id}
                  className={
                    entry.isUser
                      ? 'bg-emerald-500/12 font-semibold text-white'
                      : 'text-slate-300 transition hover:bg-slate-800/35'
                  }
                >
                  <td className="py-2.5 pr-2 font-mono text-slate-400">
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
                  </td>
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2.5">
                      <MiniBlockAvatar seed={entry.id + entry.name} size={26} />
                      <span className={entry.isUser ? 'font-bold text-emerald-200' : 'text-slate-100'}>{entry.name}</span>
                      <span className="border border-[#353f63] bg-[#121626] px-1.5 py-0.5 font-pixel text-[8.5px] text-slate-300">
                        {entry.groupType}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-400">{city.shortTag}</td>
                  <td className={`py-2.5 pr-3 text-right font-mono ${entry.contaminationRatePct > 6 ? 'text-rose-400' : entry.contaminationRatePct > 3.5 ? 'text-amber-300' : 'text-emerald-300'}`}>
                    {entry.contaminationRatePct.toFixed(1)}%
                  </td>
                  <td className="py-2.5 pr-3 text-right font-mono text-slate-400">
                    {entry.streakWeeks > 0 ? (
                      <span className="inline-flex items-center gap-0.5 text-amber-300">
                        <Flame className="h-3 w-3" /> {entry.streakWeeks}w
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-2.5 text-right font-mono text-sm font-extrabold text-white">
                    {entry.cleanStreamScore}{' '}
                    <span className="text-[11px] font-semibold text-slate-400">({entry.grade})</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
