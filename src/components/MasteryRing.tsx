import type { MasteryState } from "../types/curriculum";
import { MASTERY_LABELS } from "../types/curriculum";

interface MasteryRingProps {
  state: MasteryState;
  size?: number;
  onChange?: (next: MasteryState) => void;
  onLightSurface?: boolean;
}

const SEGMENTS: MasteryState[] = [
  "understood",
  "heard",
  "on_the_fretboard",
  "applied_in_a_song",
];

function stateToFillCount(state: MasteryState): number {
  switch (state) {
    case "understood":
      return 1;
    case "heard":
      return 2;
    case "on_the_fretboard":
      return 3;
    case "applied_in_a_song":
      return 4;
    default:
      return 0;
  }
}

export function MasteryRing({
  state,
  size = 42,
  onChange,
  onLightSurface = false,
}: MasteryRingProps) {
  const filled = stateToFillCount(state);
  const stroke = 5;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const gap = 4;
  const segLen = circumference / 4 - gap;

  const emptyStroke = onLightSurface ? "#d4cbb9" : "#363a40";

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {SEGMENTS.map((seg, idx) => {
          const isFilled = idx < filled;
          const rotation = -90 + idx * 90 + 4;
          return (
            <circle
              key={seg}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={isFilled ? "var(--accent-amber)" : emptyStroke}
              strokeWidth={stroke}
              strokeDasharray={`${segLen} ${circumference - segLen}`}
              strokeLinecap="round"
              transform={`rotate(${rotation} ${cx} ${cy})`}
              style={{
                cursor: onChange ? "pointer" : "default",
                transition: "stroke 160ms ease",
              }}
              onClick={() => {
                if (!onChange) return;
                onChange(state === seg ? "not_started" : seg);
              }}
            >
              <title>{MASTERY_LABELS[seg]}</title>
            </circle>
          );
        })}
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fontSize={Math.max(10, Math.round(size * 0.27))}
          fontFamily="var(--font-mono)"
          fontWeight={600}
          fill={onLightSurface ? "var(--text-on-cream)" : "var(--text-primary)"}
        >
          {filled}/4
        </text>
      </svg>

      {onChange && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
          {SEGMENTS.map((seg, idx) => {
            const active = idx < filled;
            return (
              <button
                key={seg}
                type="button"
                onClick={() => onChange(state === seg ? "not_started" : seg)}
                style={{
                  padding: "4px 8px",
                  fontSize: 11,
                  fontFamily: "var(--font-label)",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  borderRadius: 4,
                  border: `1px solid ${active ? "var(--accent-amber)" : emptyStroke}`,
                  background: active
                    ? "rgba(224, 159, 62, 0.16)"
                    : "transparent",
                  color: onLightSurface
                    ? "var(--text-on-cream)"
                    : "var(--text-primary)",
                  cursor: "pointer",
                }}
              >
                {MASTERY_LABELS[seg]}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
