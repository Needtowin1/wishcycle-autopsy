import { KeyRound, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { AiConfig, DEFAULT_MODELS } from '../core/aiAutopsy.ts';
import { AiProvider } from '../core/types.ts';

interface AiConfigModalProps {
  open: boolean;
  config: AiConfig | null;
  onClose: () => void;
  onSave: (cfg: AiConfig | null) => void;
}

export function AiConfigModal({ open, config, onClose, onSave }: AiConfigModalProps) {
  const [provider, setProvider] = useState<AiProvider>(config?.provider ?? 'gemini');
  const [apiKey, setApiKey] = useState(config?.apiKey ?? '');
  const [model, setModel] = useState(config?.model ?? DEFAULT_MODELS[config?.provider ?? 'gemini']);

  if (!open) return null;

  const handleProviderChange = (p: AiProvider) => {
    setProvider(p);
    setModel(DEFAULT_MODELS[p]);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      onSave(null);
    } else {
      onSave({ provider, apiKey: apiKey.trim(), model: model.trim() || DEFAULT_MODELS[provider] });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="panel w-full max-w-md rounded-2xl border-slate-700 p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-purple-300" />
            <h3 className="text-sm font-bold text-white">Live Vision AI Settings (Optional)</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-slate-400">
          WishCycle works <strong className="text-white">100% out-of-the-box</strong> with 3 cached AI vision traces + 24 golden barcodes + a deterministic parser. Add your own key to scan real photos live directly from your browser.
        </p>

        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-300">Provider</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['gemini', 'anthropic', 'openai'] as AiProvider[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleProviderChange(p)}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-bold capitalize transition ${
                    provider === p
                      ? 'border-purple-400 bg-purple-500/20 text-purple-200'
                      : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  {p === 'gemini' ? 'Gemini (Free)' : p === 'anthropic' ? 'Claude' : 'OpenAI'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-300">Model</label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white focus:border-purple-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-300">API Key</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={`Paste your ${provider} API key (leave blank to clear)`}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder:text-slate-500 focus:border-purple-400 focus:outline-none"
            />
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-100">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span>Stored in <code className="font-mono">sessionStorage</code> only — cleared when you close this tab and never sent to any WishCycle server.</span>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            {config?.apiKey && (
              <button
                type="button"
                onClick={() => {
                  onSave(null);
                  setApiKey('');
                  onClose();
                }}
                className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20"
              >
                Clear Key
              </button>
            )}
            <button
              type="submit"
              className="rounded-lg bg-purple-500 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-purple-400"
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
