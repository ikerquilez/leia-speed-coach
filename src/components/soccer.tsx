import type { SVGProps } from "react";

/** Simple soccer ball mark. */
export function SoccerBall(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9.5" />
      <path d="m12 7.2 3.4 2.5-1.3 4h-4.2l-1.3-4z" fill="currentColor" />
      <path d="M12 7.2V2.6M15.4 9.7l4.4-1.4M14.1 13.7l2.7 3.8M9.9 13.7l-2.7 3.8M8.6 9.7 4.2 8.3" />
    </svg>
  );
}

/** Faint pitch markings for hero backgrounds (halfway line, centre circle, box). */
export function PitchLines({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={className}>
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="8" y="8" width="384" height="224" rx="4" />
        <line x1="200" y1="8" x2="200" y2="232" />
        <circle cx="200" cy="120" r="42" />
        <circle cx="200" cy="120" r="3" fill="currentColor" />
        <rect x="8" y="64" width="56" height="112" />
        <rect x="336" y="64" width="56" height="112" />
        <path d="M64 96a28 28 0 0 1 0 48M336 96a28 28 0 0 0 0 48" />
      </g>
    </svg>
  );
}
