/**
 * Mini line chart (smooth curve + soft gradient fill) — pure SVG, no hooks, so it renders in
 * server components too. Values only drive geometry; the caller supplies the colour (rise red
 * `#F04452` / fall blue `#3182F6`) and a unique gradient id.
 */

type Props = {
  /** series values (oldest → newest) */
  points: number[];
  /** viewBox width — match the rendered width so the curve is not stretched sideways */
  width?: number;
  height?: number;
  /** gradient id — must be unique within the page */
  id: string;
  stroke?: string;
  strokeWidth?: number;
  padY?: number;
  dot?: boolean;
  className?: string;
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Catmull-Rom → cubic bezier smooth path through every point (control points clamped inside). */
function smoothLine(xs: number[], ys: number[], h: number): string {
  const n = xs.length;
  if (n === 0) return '';
  if (n === 1) return `M ${xs[0].toFixed(2)} ${ys[0].toFixed(2)}`;
  let d = `M ${xs[0].toFixed(2)} ${ys[0].toFixed(2)}`;
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = i > 0 ? i - 1 : i;
    const p3 = i + 2 < n ? i + 2 : i + 1;
    const c1x = xs[i] + (xs[i + 1] - xs[p0]) / 6;
    const c1y = clamp(ys[i] + (ys[i + 1] - ys[p0]) / 6, 0, h);
    const c2x = xs[i + 1] - (xs[p3] - xs[i]) / 6;
    const c2y = clamp(ys[i + 1] - (ys[p3] - ys[i]) / 6, 0, h);
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${xs[i + 1].toFixed(2)} ${ys[i + 1].toFixed(2)}`;
  }
  return d;
}

export function Sparkline({
  points,
  width = 318,
  height = 58,
  id,
  stroke = '#F04452',
  strokeWidth = 2.4,
  padY = 7,
  dot = true,
  className,
}: Props) {
  if (!points || points.length < 2) return null;
  const n = points.length;
  const min = Math.min(...points);
  const max = Math.max(...points);
  // fit the series into the box; a flat series keeps a little headroom so the line stays level
  const span = max - min;
  const lo = span < 8 ? min - (8 - span) / 2 : min;
  const hi = span < 8 ? max + (8 - span) / 2 : max;
  const xs = points.map((_, i) => (i * width) / (n - 1));
  const ys = points.map((v) => {
    const t = clamp((v - lo) / (hi - lo), 0, 1);
    return height - padY - t * (height - padY * 2);
  });
  const line = smoothLine(xs, ys, height);
  const area = `${line} L ${width} ${height} L 0 ${height} Z`;
  const lx = xs[n - 1];
  const ly = ys[n - 1];

  return (
    <svg
      className={className}
      width="100%"
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path
        d={line}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {dot && <circle cx={lx} cy={ly} r={3.4} fill="#FFFFFF" stroke={stroke} strokeWidth={2.2} />}
    </svg>
  );
}
