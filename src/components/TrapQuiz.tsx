import { ArrowRight, Award, CheckCircle2, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { useState } from 'react';
import { autopsyProduct } from '../core/engine.ts';
import { PRODUCTS } from '../core/products.ts';
import { CityId, Product } from '../core/types.ts';

interface TrapQuizProps {
  cityId: CityId;
  onInspectProduct: (barcode: string) => void;
}

type QuizChoice = 'RECYCLE_AS_IS' | 'PREP_FIRST' | 'TRASH_OR_DROPOFF';

const CHOICE_META: Record<QuizChoice, { label: string; desc: string }> = {
  RECYCLE_AS_IS: { label: 'Recycle As-Is', desc: 'Toss whole item straight into blue bin' },
  PREP_FIRST: { label: 'Prep / Split First', desc: 'Separate parts or rinse/remove a trap' },
  TRASH_OR_DROPOFF: { label: 'Trash or Drop-Off', desc: 'Never put in curbside recycling' },
};

const QUIZ_ITEMS: Product[] = PRODUCTS.filter((p) => p.quizCandidate && p.quizCorrectAction).slice(0, 5);

export function TrapQuiz({ cityId, onInspectProduct }: TrapQuizProps) {
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<QuizChoice | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [savedDamage, setSavedDamage] = useState(0);
  const [done, setDone] = useState(false);

  const current = QUIZ_ITEMS[step];
  const autopsy = autopsyProduct(current, cityId);

  const handleAnswer = (choice: QuizChoice) => {
    if (selected) return;
    setSelected(choice);
    if (choice === current.quizCorrectAction) {
      setCorrectCount((c) => c + 1);
      setSavedDamage((d) => Number((d + Math.max(0.25, autopsy.rawDamageUsd)).toFixed(2)));
    }
  };

  const handleNext = () => {
    if (step + 1 >= QUIZ_ITEMS.length) {
      setDone(true);
    } else {
      setStep((s) => s + 1);
      setSelected(null);
    }
  };

  const handleReset = () => {
    setStep(0);
    setSelected(null);
    setCorrectCount(0);
    setSavedDamage(0);
    setDone(false);
  };

  if (done) {
    const iq = Math.round(62 + (correctCount / QUIZ_ITEMS.length) * 82);
    const percentile = correctCount === 5 ? 96 : correctCount === 4 ? 82 : correctCount === 3 ? 61 : correctCount === 2 ? 38 : 18;
    return (
      <div className="panel panel-glow-emerald rounded-2xl p-6 text-center">
        <Award className="mx-auto h-10 w-10 text-amber-400" />
        <h3 className="mt-3 text-xl font-extrabold text-white">WishCycle IQ: {iq}</h3>
        <p className="mt-1 text-sm text-emerald-300">
          {correctCount}/{QUIZ_ITEMS.length} traps caught · Better than <strong>{percentile}%</strong> of simulated curbside recyclers
        </p>
        <p className="mx-auto mt-2 max-w-md text-xs text-slate-400">
          By spotting hidden sleeves, springs, grease, and film tanglers, you avoided{' '}
          <strong className="text-white">${savedDamage.toFixed(2)}</strong> in single-bin contamination damage.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Play Again
          </button>
        </div>
      </div>
    );
  }

  const isCorrect = selected === current.quizCorrectAction;

  return (
    <div className="panel rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <h3 className="text-sm font-semibold tracking-wide text-slate-200 uppercase">
            30-Second WishCycle Trap Quiz
          </h3>
        </div>
        <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 font-mono text-xs text-slate-300">
          Item {step + 1} / {QUIZ_ITEMS.length} · Score {correctCount}
        </span>
      </div>

      {/* Progress dots */}
      <div className="mt-3 flex gap-1.5">
        {QUIZ_ITEMS.map((item, i) => (
          <div
            key={item.barcode}
            className={`h-1.5 flex-1 rounded-full transition ${
              i < step ? 'bg-emerald-500' : i === step ? 'bg-amber-400' : 'bg-slate-800'
            }`}
          />
        ))}
      </div>

      <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/70 p-4">
        <div className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
          {current.category} · {current.components.length} hidden parts
        </div>
        <h4 className="mt-1 text-lg font-bold text-white">{current.name}</h4>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">{current.quizPrompt}</p>
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
        {(Object.keys(CHOICE_META) as QuizChoice[]).map((choice) => {
          const isPicked = selected === choice;
          const isAnswer = current.quizCorrectAction === choice;
          let cls = 'border-slate-700/90 bg-slate-900/70 hover:border-emerald-400/60 hover:bg-slate-900';
          if (selected) {
            if (isAnswer) cls = 'border-emerald-400 bg-emerald-500/15';
            else if (isPicked && !isAnswer) cls = 'border-rose-500 bg-rose-500/15';
            else cls = 'border-slate-800 bg-slate-950/40 opacity-55';
          }
          return (
            <button
              key={choice}
              type="button"
              onClick={() => handleAnswer(choice)}
              disabled={Boolean(selected)}
              className={`rounded-xl border p-3.5 text-left transition ${cls}`}
            >
              <div className="text-sm font-bold text-white">{CHOICE_META[choice].label}</div>
              <div className="mt-0.5 text-[11px] text-slate-400">{CHOICE_META[choice].desc}</div>
            </button>
          );
        })}
      </div>

      {selected && (
        <div className={`mt-4 rounded-xl border p-4 ${isCorrect ? 'border-emerald-500/45 bg-emerald-500/10' : 'border-rose-500/45 bg-rose-500/10'}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                {isCorrect ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <XCircle className="h-4 w-4 text-rose-400" />}
                {isCorrect ? 'Nailed it! Trap avoided.' : 'WishCycle Trap caught you!'}
                <span className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                  ${autopsy.rawDamageUsd.toFixed(2)} MRF risk if tossed whole
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-200">{current.trapSummary}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => onInspectProduct(current.barcode)}
                className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                Open X-Ray
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                {step + 1 >= QUIZ_ITEMS.length ? 'See IQ Score' : 'Next'} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
