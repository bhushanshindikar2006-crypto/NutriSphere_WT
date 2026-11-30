import { useId } from "react";

/**
 * Drinking glass icon. `fill` is 0..1 (how full the glass is).
 * `symbol` optionally draws "+" or "-" in the middle.
 */
export default function WaterGlassIcon({ fill = 0, size = 44, symbol = null }) {
  const clipId = useId();
  const gradId = useId();
  const f = Math.max(0, Math.min(1, fill));
  // Glass interior spans y=5..41
  const waterTop = 41 - 36 * f;
  const glassPath = "M5 4 H31 L28 40 Q27.8 42 25.8 42 H10.2 Q8.2 42 8 40 Z";

  return (
    <svg width={size * (36 / 46)} height={size} viewBox="0 0 36 46" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={clipId}>
          <path d={glassPath} />
        </clipPath>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a5f3fc" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <path d={glassPath} fill="#ffffff" />
      {f > 0 && (
        <rect
          x="0"
          y={waterTop}
          width="36"
          height={46 - waterTop}
          fill={`url(#${gradId})`}
          clipPath={`url(#${clipId})`}
          style={{ transition: "y 0.3s ease, height 0.3s ease" }}
        />
      )}
      <path d={glassPath} fill="none" stroke="#1e293b" strokeWidth="2.2" strokeLinejoin="round" />
      <line x1="5.6" y1="7" x2="30.4" y2="7" stroke="#1e293b" strokeWidth="1.2" opacity="0.5" />
      {symbol === "+" && (
        <g stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round">
          <line x1="18" y1="16" x2="18" y2="30" />
          <line x1="11" y1="23" x2="25" y2="23" />
        </g>
      )}
      {symbol === "-" && <line x1="11" y1="23" x2="25" y2="23" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />}
    </svg>
  );
}
