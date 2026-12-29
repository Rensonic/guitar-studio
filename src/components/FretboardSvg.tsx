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
  highlightPositions?: Array<{ stringIndex: number; fret: number }>;
  hideLabels?: boolean;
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
  highlightPositions,
  hideLabels = false,
  guessedKeys,
  onFretClick,
}: FretboardSvgProps) {
  const matrix = useMemo(
    () => buildFretboardMatrix(root, scaleId, maxFret, onlyStringIndex),
    [root, scaleId, maxFret, onlyStringIndex],
  );

  const highlightMidiSet = useMemo(
    () => (highlightMidis ? new Set(highlightMidis) : null),
    [highlightMidis],
  );

  const highlightPosSet = useMemo(
    () =>
      highlightPositions
        ? new Set(highlightPositions.map((p) => `${p.stringIndex}-${p.fret}`))
        : null,
    [highlightPositions],
  );

  const fretCount = maxFret + 1;
  const leftPad = 48;
  const topPad = 24;
  const bottomPad = 28;
  const stringGap = 36;
  const fretWidth = maxFret > 15 ? 46 : 62;
  const width = leftPad + fretCount * fretWidth + 16;
  const height = topPad + 5 * stringGap + bottomPad;

  const displayRows = [...matrix].reverse();

  return (
    <div
      className="glass-panel"
      style={{
        width: "100%",
        overflowX: "auto",
        padding: "12px 10px",
      }}
    >
      <svg
        width="100%"
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: "block", minWidth: 780 }}
      >
        {/* Dark Rosewood / Smoked Ebony Fingerboard Bed */}
        <rect
          x={leftPad}
          y={topPad - 11}
          width={fretCount * fretWidth}
          height={5 * stringGap + 22}
          rx={6}
          fill="rgba(13, 14, 18, 0.88)"
          stroke="rgba(255, 255, 255, 0.1)"
        />

        {/* Bone / Brushed Silver Nut */}
        <line
          x1={leftPad + fretWidth}
          y1={topPad - 11}
          x2={leftPad + fretWidth}
          y2={topPad + 5 * stringGap + 11}
          stroke="#d8dce3"
          strokeWidth={3.5}
        />

        {/* Nickel Fret Wires & Subtle Pearl Inlays */}
        {Array.from({ length: fretCount }).map((_, fret) => {
          const x = leftPad + fret * fretWidth;
          const midX = x + fretWidth / 2;
          const isInlay = INLAY_FRETS.includes(fret);
          return (
            <g key={`fret-${fret}`}>
              {fret > 1 && (
                <line
                  x1={x}
                  y1={topPad - 11}
                  x2={x}
                  y2={topPad + 5 * stringGap + 11}
                  stroke="rgba(255, 255, 255, 0.11)"
                  strokeWidth={1.25}
                />
              )}
              {isInlay && (
                <>
                  {fret === 12 || fret === 24 ? (
                    <>
                      <circle cx={midX} cy={topPad + 1.5 * stringGap} r={3.5} fill="rgba(255,255,255,0.14)" />
                      <circle cx={midX} cy={topPad + 3.5 * stringGap} r={3.5} fill="rgba(255,255,255,0.14)" />
                    </>
                  ) : (
                    <circle cx={midX} cy={topPad + 2.5 * stringGap} r={3.5} fill="rgba(255,255,255,0.14)" />
                  )}
                  <text
                    x={midX}
                    y={height - 6}
                    textAnchor="middle"
                    fontSize={11.5}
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

        {/* Strings & Interactive Markers */}
        {displayRows.map((row, visualRowIdx) => {
          const stringIndex = 5 - visualRowIdx;
          const y = topPad + visualRowIdx * stringGap;
          const dimmed =
            onlyStringIndex !== null && onlyStringIndex !== stringIndex;

          return (
            <g key={`str-${stringIndex}`} opacity={dimmed ? 0.22 : 1}>
              <text
                x={20}
                y={y + 5}
                textAnchor="middle"
                fontSize={12.5}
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
                stroke="rgba(216, 220, 227, 0.34)"
                strokeWidth={0.9 + (5 - stringIndex) * 0.32}
              />

              {row.map((note) => {
                const cx = leftPad + note.fret * fretWidth + fretWidth / 2;
                const cellKey = `${note.stringIndex}-${note.fret}`;
                const isGuessed = guessedKeys?.has(cellKey) ?? false;

                let showDot = false;
                if (highlightPosSet) {
                  showDot = highlightPosSet.has(cellKey);
                } else if (highlightMidiSet) {
                  showDot = highlightMidiSet.has(note.midi);
                } else if (fadeStage === "full") {
                  showDot = note.inScale;
                } else if (fadeStage === "chord_tones") {
                  showDot = note.isChordTone;
                } else if (fadeStage === "roots_only") {
                  showDot = note.isRoot;
                } else if (fadeStage === "blank") {
                  showDot = isGuessed;
                }

                const dotFill = highlightPosSet
                  ? "#cfa66e"
                  : note.isRoot
                    ? "#cfa66e"
                    : note.isDifferentiating
                      ? "#c96453"
                      : "#63a39e";

                const dotText = hideLabels
                  ? "?"
                  : labelMode === "notes"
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
                            fadeStage === "blank" && !note.inScale && !highlightPosSet
                              ? "#c96453"
                              : dotFill
                          }
                          stroke="rgba(12, 14, 18, 0.9)"
                          strokeWidth={1.5}
                        />
                        <text
                          x={cx}
                          y={y + 4}
                          textAnchor="middle"
                          fontSize={10.5}
                          fontFamily="var(--font-mono)"
                          fontWeight={700}
                          fill="#0e1014"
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
