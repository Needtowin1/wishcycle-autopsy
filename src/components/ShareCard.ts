import { BinSummary } from '../core/types.ts';

/**
 * Generates a crisp 1200x630 social-ready Clean-Stream Scorecard PNG using native HTML5 Canvas.
 * Zero external dependencies — works 100% offline.
 */
export function downloadShareCardPng(groupName: string, bin: BinSummary, rank?: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 1200, 630);
  grad.addColorStop(0, '#060a0e');
  grad.addColorStop(0.55, '#0b1820');
  grad.addColorStop(1, '#081a14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 630);

  // Subtle grid
  ctx.strokeStyle = 'rgba(148,163,184,0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 1200; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 630);
    ctx.stroke();
  }
  for (let y = 0; y < 630; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1200, y);
    ctx.stroke();
  }

  // Border frame
  ctx.strokeStyle = 'rgba(16,185,129,0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, 1144, 574);

  // Brand header
  ctx.fillStyle = '#34d399';
  ctx.font = '700 22px ui-monospace, monospace';
  ctx.fillText('WISHCYCLE AUTOPSY · CLEAN-STREAM SCORECARD', 72, 92);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.fillText(groupName.slice(0, 28), 72, 165);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 26px system-ui, sans-serif';
  const rankText = rank ? `Rank #${rank} on Leaderboard · ` : '';
  ctx.fillText(`${rankText}${bin.city.name}, ${bin.city.state} (${bin.city.agency})`, 72, 212);

  // Score circle
  const cx = 960;
  const cy = 295;
  const r = 135;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(148,163,184,0.18)';
  ctx.lineWidth = 22;
  ctx.stroke();

  const scoreColor = bin.cleanStreamScore >= 88 ? '#10b981' : bin.cleanStreamScore >= 70 ? '#f59e0b' : '#f43f5e';
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (bin.cleanStreamScore / 100) * Math.PI * 2);
  ctx.strokeStyle = scoreColor;
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 84px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(String(bin.cleanStreamScore), cx, cy + 16);
  ctx.fillStyle = scoreColor;
  ctx.font = '700 28px ui-monospace, monospace';
  ctx.fillText(`GRADE ${bin.grade}`, cx, cy + 62);
  ctx.textAlign = 'left';

  // Stat cards
  const stats = [
    { label: 'CONTAMINATION', value: `${bin.contaminationRatePct}%`, sub: `${bin.city.rejectionThresholdPct}% city cap` },
    { label: 'ITEMS AUDITED', value: `${bin.totalItems}`, sub: `${bin.totalComponents} parts scanned` },
    { label: 'DAMAGE AVOIDED', value: `$${bin.avoidedDamageUsd.toFixed(2)}`, sub: 'vs unprepped bin' },
    { label: 'CO₂e SAVED / MO', value: `${bin.co2eSavedKgPerMonth} kg`, sub: 'clean stream est.' },
  ];
  stats.forEach((s, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 72 + col * 340;
    const y = 268 + row * 126;
    ctx.fillStyle = 'rgba(15,23,32,0.88)';
    ctx.fillRect(x, y, 310, 104);
    ctx.strokeStyle = 'rgba(148,163,184,0.2)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, 310, 104);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 16px ui-monospace, monospace';
    ctx.fillText(s.label, x + 22, y + 32);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 36px ui-monospace, monospace';
    ctx.fillText(s.value, x + 22, y + 72);
    ctx.fillStyle = '#64748b';
    ctx.font = '500 15px system-ui, sans-serif';
    ctx.fillText(s.sub, x + 168, y + 72);
  });

  // Footer
  ctx.fillStyle = '#64748b';
  ctx.font = '500 20px ui-monospace, monospace';
  ctx.fillText('WishCycle Autopsy · SLAY HACKS 2026 · Multimodal AI + Deterministic MRF Rules', 72, 560);

  const link = document.createElement('a');
  link.download = `wishcycle-scorecard-${bin.cleanStreamScore}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
