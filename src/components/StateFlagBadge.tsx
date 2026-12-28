import type { StateFlag } from '../data/stateThemes';

interface StateFlagBadgeProps {
  flag: StateFlag;
  width?: number;
}

/**
 * Renders a crisp 3:2 SVG for verified Indian state flags.
 * Currently only Karnataka (Haladi-Kempu yellow-over-red bicolor).
 */
export function StateFlagBadge({ flag, width = 30 }: StateFlagBadgeProps) {
  const height = Math.round((width * 2) / 3);
  const stripeH = height / flag.stripes.length;
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="state-flag-svg"
      role="img"
      aria-label={`${flag.label}: ${flag.note}`}
    >
      <title>{`${flag.label} (${flag.note})`}</title>
      {flag.stripes.map((hex, idx) => (
        <rect
          key={hex + idx}
          x={0}
          y={idx * stripeH}
          width={width}
          height={stripeH + 0.4}
          fill={hex}
        />
      ))}
      <rect
        x={0.5}
        y={0.5}
        width={width - 1}
        height={height - 1}
        rx={2}
        fill="none"
        stroke="rgba(15, 23, 42, 0.25)"
        strokeWidth={1}
      />
    </svg>
  );
}
