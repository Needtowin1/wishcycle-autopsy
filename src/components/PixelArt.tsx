import { Product, TruckVerdict } from '../core/types.ts';

interface MascotProps {
  score: number;
  fireHazard?: boolean;
  size?: number;
}

/**
 * Blocky Roblox-style eco mascot ("Binny") that reacts live to bin score & fire hazard!
 */
export function RobloxMascot({ score, fireHazard = false, size = 96 }: MascotProps) {
  const mood = fireHazard ? 'fire' : score >= 88 ? 'win' : score >= 62 ? 'mid' : 'bad';
  const anim = mood === 'fire' ? 'animate-pixel-shake' : mood === 'win' ? 'animate-pixel-bounce' : '';
  const shirt = mood === 'fire' ? '#ef4444' : mood === 'win' ? '#10b981' : mood === 'mid' ? '#f59e0b' : '#f43f5e';
  const shirtShade = mood === 'fire' ? '#b91c1c' : mood === 'win' ? '#047857' : mood === 'mid' ? '#b45309' : '#be123c';
  const hat = mood === 'win' ? '#34d399' : '#38bdf8';

  return (
    <svg
      viewBox="0 0 24 28"
      width={size}
      height={Math.round((size * 28) / 24)}
      className={`pixel-art shrink-0 ${anim}`}
      aria-label={`Binny mascot (${mood})`}
    >
      {/* Shadow */}
      <rect x="5" y="26" width="14" height="2" fill="#090c16" fillOpacity="0.6" />

      {/* Victory Sparkles */}
      {mood === 'win' && (
        <g>
          <rect x="1" y="4" width="2" height="2" fill="#fbbf24" />
          <rect x="2" y="3" width="1" height="4" fill="#fef08a" />
          <rect x="21" y="3" width="2" height="2" fill="#fbbf24" />
          <rect x="20" y="6" width="1" height="1" fill="#34d399" />
        </g>
      )}

      {/* Fire hat if lithium battery hazard */}
      {mood === 'fire' && (
        <g>
          <rect x="9" y="0" width="6" height="2" fill="#fbbf24" />
          <rect x="8" y="2" width="8" height="2" fill="#f97316" />
          <rect x="10" y="1" width="3" height="2" fill="#fef08a" />
          <rect x="6" y="3" width="12" height="2" fill="#ef4444" />
        </g>
      )}

      {/* Blocky Cap / Helmet */}
      {mood !== 'fire' && (
        <g>
          <rect x="6" y="2" width="12" height="3" fill={hat} />
          <rect x="6" y="4" width="14" height="2" fill="#0f172a" fillOpacity="0.25" />
          <rect x="6" y="4" width="15" height="1" fill={hat} />
          {/* Recycle pixel badge on cap */}
          <rect x="11" y="2" width="2" height="2" fill="#fef08a" />
        </g>
      )}

      {/* Roblox-style Blocky Head */}
      <rect x="6" y="5" width="12" height="9" fill="#fde047" />
      <rect x="6" y="12" width="12" height="2" fill="#eab308" />
      <rect x="17" y="5" width="1" height="9" fill="#ca8a04" />
      {/* Pixel outline */}
      <rect x="5" y="5" width="1" height="9" fill="#090c16" />
      <rect x="18" y="5" width="1" height="9" fill="#090c16" />
      <rect x="6" y="14" width="12" height="1" fill="#090c16" />

      {/* Eyes & Mouth per Mood */}
      {mood === 'win' && (
        <g>
          <rect x="8" y="8" width="2" height="2" fill="#090c16" />
          <rect x="14" y="8" width="2" height="2" fill="#090c16" />
          <rect x="8" y="8" width="1" height="1" fill="#ffffff" />
          <rect x="14" y="8" width="1" height="1" fill="#ffffff" />
          <rect x="7" y="10" width="2" height="1" fill="#fb7185" />
          <rect x="15" y="10" width="2" height="1" fill="#fb7185" />
          <rect x="9" y="11" width="6" height="1" fill="#090c16" />
          <rect x="10" y="12" width="4" height="1" fill="#090c16" />
        </g>
      )}
      {mood === 'mid' && (
        <g>
          <rect x="8" y="8" width="2" height="2" fill="#090c16" />
          <rect x="14" y="8" width="2" height="2" fill="#090c16" />
          <rect x="9" y="11" width="6" height="1" fill="#090c16" />
        </g>
      )}
      {(mood === 'bad' || mood === 'fire') && (
        <g>
          {/* Wide shocked eyes */}
          <rect x="8" y="7" width="3" height="3" fill="#ffffff" />
          <rect x="13" y="7" width="3" height="3" fill="#ffffff" />
          <rect x="9" y="8" width="1" height="1" fill="#090c16" />
          <rect x="14" y="8" width="1" height="1" fill="#090c16" />
          {/* Sweat drop */}
          <rect x="18" y="6" width="2" height="3" fill="#38bdf8" />
          {/* Shocked O mouth */}
          <rect x="10" y="11" width="4" height="2" fill="#090c16" />
        </g>
      )}

      {/* Blocky Torso */}
      <rect x="6" y="15" width="12" height="7" fill={shirt} />
      <rect x="6" y="20" width="12" height="2" fill={shirtShade} />
      <rect x="5" y="15" width="1" height="7" fill="#090c16" />
      <rect x="18" y="15" width="1" height="7" fill="#090c16" />
      {/* Chest badge (recycle triangle pixel) */}
      <rect x="10" y="17" width="4" height="3" fill="#f8fafc" />
      <rect x="11" y="18" width="2" height="1" fill={shirt} />

      {/* Arms (raised when winning or panicking!) */}
      {mood === 'win' || mood === 'fire' ? (
        <g>
          <rect x="2" y="11" width="3" height="6" fill={shirtShade} />
          <rect x="2" y="9" width="3" height="2" fill="#fde047" />
          <rect x="19" y="11" width="3" height="6" fill={shirtShade} />
          <rect x="19" y="9" width="3" height="2" fill="#fde047" />
        </g>
      ) : (
        <g>
          <rect x="2" y="15" width="3" height="6" fill={shirtShade} />
          <rect x="2" y="20" width="3" height="2" fill="#fde047" />
          <rect x="19" y="15" width="3" height="6" fill={shirtShade} />
          <rect x="19" y="20" width="3" height="2" fill="#fde047" />
        </g>
      )}

      {/* Blocky Legs */}
      <rect x="6" y="22" width="5" height="4" fill="#3b82f6" />
      <rect x="13" y="22" width="5" height="4" fill="#2563eb" />
      <rect x="6" y="25" width="5" height="1" fill="#090c16" />
      <rect x="13" y="25" width="5" height="1" fill="#090c16" />
    </svg>
  );
}

/** Unique blocky Roblox head avatar for each leaderboard entry */
export function MiniBlockAvatar({ seed, size = 28 }: { seed: string; size?: number }) {
  const hash = [...seed].reduce((acc, ch) => acc + ch.charCodeAt(0) * 13, 0);
  const skins = ['#fde047', '#fcd34d', '#fdba74', '#e9d5ff', '#bae6fd'];
  const hats = ['#10b981', '#38bdf8', '#f59e0b', '#a855f7', '#fb7185', '#64748b'];
  const skin = skins[hash % skins.length];
  const hat = hats[(hash >> 2) % hats.length];
  const glasses = hash % 3 === 0;

  return (
    <svg viewBox="0 0 12 12" width={size} height={size} className="pixel-art shrink-0">
      <rect x="1" y="1" width="10" height="3" fill={hat} />
      <rect x="1" y="3" width="10" height="1" fill="#090c16" fillOpacity="0.3" />
      <rect x="1" y="4" width="10" height="7" fill={skin} />
      <rect x="0" y="4" width="1" height="7" fill="#090c16" />
      <rect x="11" y="4" width="1" height="7" fill="#090c16" />
      <rect x="1" y="11" width="10" height="1" fill="#090c16" />
      {glasses ? (
        <g>
          <rect x="2" y="6" width="3" height="2" fill="#0f172a" />
          <rect x="7" y="6" width="3" height="2" fill="#0f172a" />
          <rect x="5" y="6" width="2" height="1" fill="#0f172a" />
          <rect x="3" y="6" width="1" height="1" fill="#38bdf8" />
          <rect x="8" y="6" width="1" height="1" fill="#38bdf8" />
        </g>
      ) : (
        <g>
          <rect x="3" y="6" width="1" height="2" fill="#090c16" />
          <rect x="8" y="6" width="1" height="2" fill="#090c16" />
        </g>
      )}
      <rect x="4" y="9" width="4" height="1" fill="#090c16" />
    </svg>
  );
}

/**
 * Hand-crafted isometric pixel-art sprites for every hero item & packaging type!
 * Highlights user favorites: Isometric Cafe Matcha Cup, Rotisserie Chicken Clamshell, Pumpkin Pump Bottle.
 */
export function PixelItemSprite({ product, size = 72 }: { product: Product; size?: number }) {
  const key = `${product.barcode} ${product.name}`.toLowerCase();

  // 1. Isometric Cafe Iced Matcha Cup
  if (key.includes('matcha') || key.includes('coffee') || key.includes('cafe cup')) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} className="pixel-art shrink-0">
        {/* Shadow */}
        <rect x="6" y="21" width="12" height="2" fill="#090c16" fillOpacity="0.65" />
        {/* Green Straw */}
        <rect x="13" y="1" width="2" height="6" fill="#10b981" />
        <rect x="14" y="1" width="1" height="6" fill="#6ee7b7" />
        {/* Clear Isometric Sip Lid */}
        <rect x="6" y="5" width="12" height="2" fill="#e2e8f0" />
        <rect x="7" y="4" width="10" height="1" fill="#f8fafc" />
        <rect x="5" y="6" width="14" height="2" fill="#cbd5e1" />
        {/* Cup Matcha Body */}
        <rect x="6" y="8" width="12" height="13" fill="#84cc16" />
        <rect x="12" y="8" width="6" height="13" fill="#65a30d" />
        <rect x="7" y="8" width="3" height="2" fill="#ecfccb" />
        {/* Ice Cubes */}
        <rect x="8" y="9" width="2" height="2" fill="#d9f99d" />
        <rect x="13" y="10" width="2" height="2" fill="#bef264" />
        {/* Kraft Cardboard Sleeve */}
        <rect x="6" y="12" width="12" height="6" fill="#d97706" />
        <rect x="12" y="12" width="6" height="6" fill="#b45309" />
        <rect x="7" y="13" width="10" height="1" fill="#f59e0b" />
        {/* Cute leaf logo on sleeve */}
        <rect x="10" y="14" width="4" height="2" fill="#4ade80" />
        <rect x="11" y="13" width="2" height="4" fill="#16a34a" />
        {/* Pixel border bottom */}
        <rect x="7" y="20" width="10" height="1" fill="#090c16" />
      </svg>
    );
  }

  // 2. Rotisserie Chicken Clamshell (blocky golden chicken + black tray + dome!)
  if (key.includes('chicken') || key.includes('rotisserie')) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} className="pixel-art shrink-0">
        <rect x="2" y="20" width="20" height="2" fill="#090c16" fillOpacity="0.65" />
        {/* Clear plastic dome highlight */}
        <rect x="4" y="6" width="16" height="9" fill="#94a3b8" fillOpacity="0.28" />
        <rect x="5" y="5" width="14" height="1" fill="#e2e8f0" fillOpacity="0.7" />
        <rect x="6" y="7" width="2" height="3" fill="#ffffff" fillOpacity="0.65" />
        {/* Golden Roast Chicken */}
        <rect x="6" y="11" width="11" height="5" fill="#d97706" />
        <rect x="7" y="9" width="8" height="3" fill="#f59e0b" />
        <rect x="8" y="9" width="4" height="1" fill="#fde68a" />
        {/* Cute drumstick bone! */}
        <rect x="16" y="12" width="3" height="2" fill="#b45309" />
        <rect x="18" y="11" width="2" height="3" fill="#f8fafc" />
        {/* Carbon-black bottom tray */}
        <rect x="2" y="15" width="20" height="4" fill="#1e293b" />
        <rect x="3" y="18" width="18" height="2" fill="#0f172a" />
        <rect x="2" y="15" width="20" height="1" fill="#475569" />
        {/* Warning red sticker */}
        <rect x="4" y="16" width="4" height="2" fill="#fb7185" />
      </svg>
    );
  }

  // 3. Pumpkin-Orange Dispenser Pump Bottle (Soap / Conditioner / Lotion!)
  if (key.includes('pump') || key.includes('soap') || key.includes('conditioner') || key.includes('lotion')) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} className="pixel-art shrink-0">
        <rect x="6" y="21" width="12" height="2" fill="#090c16" fillOpacity="0.65" />
        {/* Dispenser nozzle & head */}
        <rect x="10" y="3" width="4" height="2" fill="#f1f5f9" />
        <rect x="14" y="3" width="5" height="2" fill="#cbd5e1" />
        <rect x="17" y="5" width="2" height="1" fill="#94a3b8" />
        {/* Hidden Steel Spring Neck (highlighted!) */}
        <rect x="11" y="5" width="2" height="3" fill="#94a3b8" />
        <rect x="10" y="6" width="4" height="1" fill="#fb7185" />
        {/* Pump Collar */}
        <rect x="9" y="7" width="6" height="2" fill="#334155" />
        {/* Cute Pumpkin-Spiced Dispenser Bottle Body */}
        <rect x="6" y="9" width="12" height="12" fill="#f97316" />
        <rect x="12" y="9" width="6" height="12" fill="#ea580c" />
        <rect x="7" y="9" width="10" height="2" fill="#fb923c" />
        <rect x="5" y="11" width="14" height="8" fill="#f97316" />
        <rect x="12" y="11" width="7" height="8" fill="#c2410c" />
        {/* Pumpkin ribs & stem accent */}
        <rect x="8" y="10" width="1" height="10" fill="#fb923c" />
        <rect x="15" y="10" width="1" height="10" fill="#9a3412" />
        {/* Cream wrap label */}
        <rect x="6" y="13" width="12" height="5" fill="#fef3c7" />
        <rect x="12" y="13" width="6" height="5" fill="#fde68a" />
        <rect x="8" y="15" width="8" height="1" fill="#92400e" />
        {/* Foil seal peek indicator */}
        <rect x="7" y="20" width="10" height="1" fill="#090c16" />
      </svg>
    );
  }

  // 4. Oat Milk / Gabled Carton
  if (key.includes('carton') || key.includes('oat milk') || key.includes('milk')) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} className="pixel-art shrink-0">
        <rect x="5" y="21" width="14" height="2" fill="#090c16" fillOpacity="0.65" />
        {/* Gable roof */}
        <rect x="7" y="4" width="10" height="2" fill="#93c5fd" />
        <rect x="6" y="6" width="12" height="2" fill="#60a5fa" />
        {/* Threaded PP Spout */}
        <rect x="12" y="3" width="3" height="2" fill="#f8fafc" />
        <rect x="12" y="2" width="3" height="1" fill="#0ea5e9" />
        {/* Isometric Body */}
        <rect x="6" y="8" width="7" height="13" fill="#eff6ff" />
        <rect x="13" y="8" width="5" height="13" fill="#bfdbfe" />
        {/* Stripe band */}
        <rect x="6" y="12" width="7" height="4" fill="#38bdf8" />
        <rect x="13" y="12" width="5" height="4" fill="#0284c7" />
        <rect x="8" y="13" width="3" height="2" fill="#fef08a" />
      </svg>
    );
  }

  // 5. Delivery Pizza Box
  if (key.includes('pizza')) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} className="pixel-art shrink-0">
        <rect x="2" y="20" width="20" height="2" fill="#090c16" fillOpacity="0.65" />
        {/* Open Clean Top Lid */}
        <rect x="3" y="3" width="18" height="8" fill="#d97706" />
        <rect x="4" y="4" width="16" height="6" fill="#f59e0b" />
        {/* Greasy Bottom Base */}
        <rect x="2" y="11" width="20" height="8" fill="#b45309" />
        <rect x="3" y="12" width="18" height="6" fill="#92400e" />
        {/* Gooey Pixel Cheese Slice */}
        <rect x="6" y="12" width="12" height="5" fill="#fde047" />
        <rect x="7" y="13" width="2" height="2" fill="#ef4444" />
        <rect x="13" y="14" width="2" height="2" fill="#ef4444" />
        <rect x="10" y="12" width="2" height="1" fill="#f97316" />
        {/* Grease stains */}
        <rect x="4" y="16" width="3" height="2" fill="#451a03" />
        <rect x="17" y="15" width="3" height="2" fill="#451a03" />
      </svg>
    );
  }

  // 6. Lithium Battery / Hazard Pack
  if (key.includes('battery') || key.includes('vape') || key.includes('lithium')) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} className="pixel-art shrink-0 animate-pixel-shake">
        <rect x="6" y="21" width="12" height="2" fill="#090c16" fillOpacity="0.65" />
        {/* Animated Spark */}
        <rect x="10" y="1" width="4" height="3" fill="#fbbf24" />
        <rect x="11" y="0" width="2" height="5" fill="#fef08a" />
        {/* Battery Terminal */}
        <rect x="9" y="5" width="6" height="2" fill="#94a3b8" />
        {/* Body */}
        <rect x="7" y="7" width="10" height="14" fill="#ef4444" />
        <rect x="12" y="7" width="5" height="14" fill="#b91c1c" />
        {/* Lightning Bolt */}
        <rect x="11" y="9" width="3" height="2" fill="#fde047" />
        <rect x="10" y="11" width="4" height="2" fill="#fde047" />
        <rect x="11" y="13" width="2" height="3" fill="#fde047" />
      </svg>
    );
  }

  // 7. Poly Mailer / Plastic Film Tangler
  if (key.includes('mailer') || key.includes('pouch') || key.includes('chip') || key.includes('bag')) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} className="pixel-art shrink-0">
        <rect x="4" y="21" width="16" height="2" fill="#090c16" fillOpacity="0.65" />
        <rect x="4" y="4" width="16" height="16" fill="#e2e8f0" />
        <rect x="12" y="4" width="8" height="16" fill="#cbd5e1" />
        {/* Peel adhesive flap */}
        <rect x="4" y="4" width="16" height="3" fill="#38bdf8" />
        {/* Shipping label */}
        <rect x="6" y="10" width="8" height="6" fill="#f8fafc" />
        <rect x="7" y="12" width="6" height="1" fill="#0f172a" />
        <rect x="7" y="14" width="4" height="1" fill="#64748b" />
        {/* Tangler warning dot */}
        <rect x="15" y="15" width="3" height="3" fill="#fb7185" />
      </svg>
    );
  }

  // 8. Aluminum / Steel Can
  if (key.includes('can') || key.includes('coca') || key.includes('tomato')) {
    const isRed = key.includes('coca') || key.includes('tomato');
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} className="pixel-art shrink-0">
        <rect x="6" y="21" width="12" height="2" fill="#090c16" fillOpacity="0.65" />
        <rect x="7" y="4" width="10" height="2" fill="#e2e8f0" />
        <rect x="6" y="6" width="12" height="14" fill={isRed ? '#e11d48' : '#94a3b8'} />
        <rect x="12" y="6" width="6" height="14" fill={isRed ? '#9f1239' : '#64748b'} />
        <rect x="8" y="6" width="2" height="14" fill="#ffffff" fillOpacity="0.35" />
        <rect x="7" y="19" width="10" height="2" fill="#cbd5e1" />
      </svg>
    );
  }

  // 9. Protein Shake / Shrink-Sleeve Bottle
  if (key.includes('protein') || key.includes('bottle') || key.includes('ketchup')) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} className="pixel-art shrink-0">
        <rect x="6" y="21" width="12" height="2" fill="#090c16" fillOpacity="0.65" />
        {/* PP Cap */}
        <rect x="9" y="2" width="6" height="3" fill="#fbbf24" />
        {/* Foil Seal Peek */}
        <rect x="9" y="5" width="6" height="1" fill="#f8fafc" />
        {/* Clear Bottle Neck */}
        <rect x="8" y="6" width="8" height="3" fill="#bae6fd" />
        {/* Full-Body Shrink Sleeve */}
        <rect x="6" y="9" width="12" height="11" fill="#8b5cf6" />
        <rect x="12" y="9" width="6" height="11" fill="#6d28d9" />
        <rect x="7" y="12" width="10" height="4" fill="#f8fafc" />
        <rect x="8" y="13" width="8" height="2" fill="#fb7185" />
        <rect x="7" y="20" width="10" height="1" fill="#38bdf8" />
      </svg>
    );
  }

  // Default fallback isometric box/container
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="pixel-art shrink-0">
      <rect x="4" y="21" width="16" height="2" fill="#090c16" fillOpacity="0.65" />
      {/* Isometric Cube Box */}
      <polygon points="12,3 21,8 12,13 3,8" fill="#fbbf24" />
      <polygon points="3,8 12,13 12,21 3,16" fill="#d97706" />
      <polygon points="12,13 21,8 21,16 12,21" fill="#b45309" />
      {/* Tape stripe */}
      <polygon points="10,4 14,6 10,12 6,10" fill="#fef3c7" fillOpacity="0.65" />
    </svg>
  );
}

/** Blocky pixel recycling truck reacting to Monte Carlo simulation verdict */
export function PixelTruckSprite({
  verdict,
  fire = false,
  size = 86,
}: {
  verdict: TruckVerdict;
  fire?: boolean;
  size?: number;
}) {
  const body = fire || verdict === 'REJECTED_LANDFILL' ? '#f43f5e' : verdict === 'DOWNGRADED' ? '#f59e0b' : '#10b981';
  const shade = fire || verdict === 'REJECTED_LANDFILL' ? '#be123c' : verdict === 'DOWNGRADED' ? '#b45309' : '#047857';

  return (
    <svg
      viewBox="0 0 28 16"
      width={size}
      height={Math.round((size * 16) / 28)}
      className={`pixel-art shrink-0 ${fire ? 'animate-pixel-shake' : verdict === 'CLEAN_BALE' ? 'animate-pixel-bounce' : ''}`}
    >
      {/* Smoke / Fire puffs */}
      {(fire || verdict === 'REJECTED_LANDFILL') && (
        <g>
          <rect x="5" y="1" width="3" height="2" fill={fire ? '#fbbf24' : '#94a3b8'} />
          <rect x="9" y="0" width="4" height="3" fill={fire ? '#f97316' : '#cbd5e1'} />
        </g>
      )}
      {/* Cargo Dump Box */}
      <rect x="2" y="4" width="15" height="8" fill={body} />
      <rect x="2" y="10" width="15" height="2" fill={shade} />
      <rect x="7" y="6" width="5" height="3" fill="#f8fafc" fillOpacity="0.9" />
      <rect x="8" y="7" width="3" height="1" fill={body} />
      {/* Truck Cab */}
      <rect x="17" y="6" width="8" height="6" fill="#e2e8f0" />
      <rect x="20" y="7" width="4" height="3" fill="#38bdf8" />
      <rect x="24" y="10" width="2" height="2" fill="#fbbf24" />
      {/* Wheels */}
      <rect x="5" y="11" width="4" height="4" fill="#0f172a" />
      <rect x="6" y="12" width="2" height="2" fill="#94a3b8" />
      <rect x="18" y="11" width="4" height="4" fill="#0f172a" />
      <rect x="19" y="12" width="2" height="2" fill="#94a3b8" />
    </svg>
  );
}
