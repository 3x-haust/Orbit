import { useId } from "react";

const TILT = (-0.38 * 180) / Math.PI;
const A = 376;
const B = 116;
const pt = (t: number) => `${(A * Math.cos(t)).toFixed(1)} ${(B * Math.sin(t)).toFixed(1)}`;
const FRONT = `M ${pt(0)} A ${A} ${B} 0 0 1 ${pt(Math.PI)}`;
const CUT = `M ${pt(0.06 * 2 * Math.PI)} A ${A} ${B} 0 0 1 ${pt(0.44 * 2 * Math.PI)}`;
const DOT = { x: 271.3, y: 687.4 };

export function OrbitMark({ className, satellite = true, title }: { className?: string; satellite?: boolean; title?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg className={className} viewBox="0 0 1024 1024" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <mask id={`${id}r`} maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
          <rect width="1024" height="1024" fill="#fff" />
          <circle cx="512" cy="512" r="271" fill="#000" />
          <circle cx={DOT.x} cy={DOT.y} r="76" fill="#000" />
        </mask>
        <mask id={`${id}p`} maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
          <rect width="1024" height="1024" fill="#fff" />
          <g transform={`translate(512 512) rotate(${TILT})`}>
            <path d={CUT} fill="none" stroke="#000" strokeWidth="98" />
          </g>
          <circle cx={DOT.x} cy={DOT.y} r="76" fill="#000" />
        </mask>
        <mask id={`${id}d`} maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
          <rect width="1024" height="1024" fill="#fff" />
          <circle cx={DOT.x} cy={DOT.y} r="76" fill="#000" />
        </mask>
      </defs>
      <g fill="none" stroke="currentColor" strokeWidth="46">
        <g mask={`url(#${id}r)`}>
          <ellipse cx="512" cy="512" rx={A} ry={B} transform={`rotate(${TILT} 512 512)`} />
        </g>
        <g mask={`url(#${id}d)`}>
          <g transform={`translate(512 512) rotate(${TILT})`}>
            <path d={FRONT} />
          </g>
        </g>
      </g>
      <circle cx="512" cy="512" r="245" fill="currentColor" mask={`url(#${id}p)`} />
      {satellite && <circle className="sat" cx={DOT.x} cy={DOT.y} r="46" fill="var(--brand, #ff6629)" />}
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark">
      <OrbitMark className="wordmark-mark" />
      <span>Orbit</span>
    </span>
  );
}
