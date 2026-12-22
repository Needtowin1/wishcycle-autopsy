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

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth={stroke}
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
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 500ms cubic-bezier(0.22, 1, 0.36, 1)',
              filter: `drop-shadow(0 0 8px ${color}88)`,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-4xl font-extrabold tracking-tight text-white">{score}</span>
          <span
            className="mt-0.5 rounded-full px-2 py-0.5 font-mono text-xs font-bold"
            style={{ backgroundColor: `${color}26`, color }}
          >
            GRADE {grade}
          </span>
        </div>
      </div>
      <span className="mt-2 text-xs font-medium tracking-wide text-slate-400 uppercase">{label}</span>
    </div>
  );
}
