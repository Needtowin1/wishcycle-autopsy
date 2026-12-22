import { GradeLetter } from '../core/types.ts';

interface ScoreGaugeProps {
  score: number;
  grade: GradeLetter;
  label?: string;
  size?: number;
}

export function ScoreGauge({ score, grade, label = 'Clean-Stream Score', size = 148 }: ScoreGaugeProps) {
  const stroke = 11;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, score));
  const offset = circumference - (pct / 100) * circumference;

  const color =
    score >= 88 ? '#10b981' : score >= 72 ? '#f59e0b' : score >= 55 ? '#fb923c' : '#f43f5e';

  const rankTitle =
    score >= 95 ? 'ECO LEGEND' : score >= 85 ? 'SORT PRO' : score >= 70 ? 'CLEAN-ISH' : score >= 50 ? 'WISH-CYCLER' : 'BIN BOSS!';
  const filledBlocks = Math.round((pct / 100) * 10);

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="#101423"
            stroke="#2c3556"
            strokeWidth={stroke + 2}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="butt"
            style={{
              transition: 'stroke-dashoffset 500ms steps(12, end)',
              filter: `drop-shadow(0 0 6px ${color}88)`,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-arcade text-2xl font-bold tracking-tight text-white">{score}</span>
          <span
            className="mt-1.5 border-2 border-[#090c16] px-2 py-0.5 font-pixel text-[10px] font-bold"
            style={{ backgroundColor: color, color: '#090c16', boxShadow: '2px 2px 0 #090c16' }}
          >
            {grade}
          </span>
        </div>
      </div>
      {/* Chunky 10-block arcade HP/Purity meter */}
      <div className="mt-2.5 flex gap-0.5">
        {Array.from({ length: 10 }, (_, idx) => (
          <div
            key={idx}
            className="h-2 w-2.5 border border-[#090c16]"
            style={{ backgroundColor: idx < filledBlocks ? color : '#222a44' }}
          />
        ))}
      </div>
      <span className="mt-1.5 whitespace-nowrap font-pixel text-[9px] font-bold tracking-wide text-slate-300 uppercase">
        {rankTitle}
      </span>
    </div>
  );
}
