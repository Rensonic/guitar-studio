import { useMemo } from "react";
import {
  buildFretboardMatrix,
  STANDARD_TUNING_NAMES,
} from "../music/theoryEngine";
import type { FretNote, PitchClass } from "../music/theoryEngine";
import { referenceEngine } from "../audio/referenceEngine";

export type FadeStage = "full" | "chord_tones" | "roots_only" | "blank";

interface FretboardSvgProps {
  root: PitchClass;
  scaleId: string;
  maxFret?: number;
  labelMode?: "degrees" | "notes";
  fadeStage?: FadeStage;
  onlyStringIndex?: number | null;
  highlightMidis?: number[];
  guessedKeys?: Set<string>;
  onFretClick?: (note: FretNote) => void;
}

const INLAY_FRETS = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];

export function FretboardSvg({
  root,
  scaleId,
  maxFret = 15,
  labelMode = "degrees",
  fadeStage = "full",
  onlyStringIndex = null,
  highlightMidis,
  guessedKeys,
  onFretClick,
}: FretboardSvgProps) {
  const matrix = useMemo(
    () => buildFretboardMatrix(root, scaleId, maxFret, onlyStringIndex),
    [root, scaleId, maxFret, onlyStringIndex],
  );

  const highlightSet = useMemo(
    () => (highlightMidis ? new Set(highlightMidis) : null),
    [highlightMidis],
  );

  const fretCount = maxFret + 1;
  const leftPad = 48;
  const topPad = 24;
  const bottomPad = 28;
  const stringGap = 36;
  const fretWidth = maxFret > 15 ? 46 : 62;
  const width = leftPad + fretCount * fretWidth + 16;
  const height = topPad + 5 * stringGap + bottomPad;

  // Render String 1 (High e, index 5) at top -> String 6 (Low E, index 0) at bottom
  const displayRows = [...matrix].reverse();

  return (
    <div
      style={{
        width: "100%",
        overflowX: "auto",
        background: "var(--bg-panel)",
        border: "1px solid var(--border-etch)",
        borderRadius: "var(--radius-md)",
        padding: "10px 8px",
      }}
    >
      <svg
        width="100%"
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: "block", minWidth: 780 }}
      >
        {/* Fretboard Wood / Slate Bed */}
        <rect
          x={leftPad}
          y={topPad - 10}
          width={fretCount * fretWidth}
          height={5 * stringGap + 20}
          rx={6}
          fill="#17191c"
          stroke="var(--border-etch)"
        />

        {/* Nut Line */}
        <line
          x1={leftPad + fretWidth}
          y1={topPad - 10}
          x2={leftPad + fretWidth}
          y2={topPad + 5 * stringGap + 10}
          stroke="#e6dfd1"
          strokeWidth={4}
        />

        {/* Fret Wires & Inlay Numbers */}
        {Array.from({ length: fretCount }).map((_, fret) => {
          const x = leftPad + fret * fretWidth;
          const midX = x + fretWidth / 2;
          const isInlay = INLAY_FRETS.includes(fret);
          return (
            <g key={`fret-${fret}`}>
              {fret > 1 && (
                <line
                  x1={x}
                  y1={topPad - 10}
                  x2={x}
                  y2={topPad + 5 * stringGap + 10}
                  stroke="#363a40"
                  strokeWidth={1.5}
                />
              )}
              {isInlay && (
                <>
                  {fret === 12 || fret === 24 ? (
                    <>
                      <circle cx={midX} cy={topPad + 1.5 * stringGap} r={4} fill="#363a40" />
                      <circle cx={midX} cy={topPad + 3.5 * stringGap} r={4} fill="#363a40" />
                    </>
                  ) : (
                    <circle cx={midX} cy={topPad + 2.5 * stringGap} r={4} fill="#363a40" />
                  )}
                  <text
                    x={midX}
                    y={height - 6}
                    textAnchor="middle"
                    fontSize={12}
                    fontFamily="var(--font-mono)"
                    fill="var(--text-muted)"
                  >
                    {fret}
                  </text>
                </>
              )}
            </g>
          );
        })}

        {/* Strings & Interactive Note Dots */}
        {displayRows.map((row, visualRowIdx) => {
          const stringIndex = 5 - visualRowIdx;
          const y = topPad + visualRowIdx * stringGap;
          const dimmed =
            onlyStringIndex !== null && onlyStringIndex !== stringIndex;

          return (
            <g key={`str-${stringIndex}`} opacity={dimmed ? 0.25 : 1}>
              <text
                x={20}
                y={y + 5}
                textAnchor="middle"
                fontSize={13}
                fontFamily="var(--font-mono)"
                fontWeight={600}
                fill="var(--text-secondary)"
              >
                {STANDARD_TUNING_NAMES[stringIndex]}
              </text>
              <line
                x1={leftPad}
                y1={y}
                x2={leftPad + fretCount * fretWidth}
                y2={y}
                stroke="#6b7179"
                strokeWidth={1 + (5 - stringIndex) * 0.35}
              />

              {row.map((note) => {
                const cx = leftPad + note.fret * fretWidth + fretWidth / 2;
                const cellKey = `${note.stringIndex}-${note.fret}`;
                const isGuessed = guessedKeys?.has(cellKey) ?? false;

                let showDot = false;
                if (highlightSet) {
                  showDot = highlightSet.has(note.midi);
                } else if (fadeStage === "full") {
                  showDot = note.inScale;
                } else if (fadeStage === "chord_tones") {
                  showDot = note.isChordTone;
                } else if (fadeStage === "roots_only") {
                  showDot = note.isRoot;
                } else if (fadeStage === "blank") {
                  showDot = isGuessed;
                }

                const dotFill = note.isRoot
                  ? "var(--accent-amber)"
                  : note.isDifferentiating
                    ? "var(--accent-coral)"
                    : "var(--accent-teal)";

                const dotText =
                  labelMode === "notes"
                    ? note.pitchClass
                    : note.degreeLabel ?? note.pitchClass;

                return (
                  <g
                    key={cellKey}
                    style={{ cursor: "pointer" }}
                    onClick={() => {
                      referenceEngine.playNote(note.midi, 0.9);
                      onFretClick?.(note);
                    }}
                  >
                    {/* Invisible generous hit target for 3-foot mouse accuracy */}
                    <rect
                      x={cx - fretWidth / 2 + 2}
                      y={y - stringGap / 2 + 2}
                      width={fretWidth - 4}
                      height={stringGap - 4}
                      fill="transparent"
                    />
                    {showDot && (
                      <>
                        <circle
                          cx={cx}
                          cy={y}
                          r={12}
                          fill={
                            fadeStage === "blank" && !note.inScale
                              ? "var(--accent-coral)"
                              : dotFill
                          }
                          stroke="#1c1e21"
                          strokeWidth={1.5}
                        />
                        <text
                          x={cx}
                          y={y + 4}
                          textAnchor="middle"
                          fontSize={11}
                          fontFamily="var(--font-mono)"
                          fontWeight={700}
                          fill="#1c1e21"
                        >
                          {dotText}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
