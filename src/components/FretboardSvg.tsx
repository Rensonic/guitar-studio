import { useMemo } from "react";
import {
  buildFretboardMatrix,
  STANDARD_TUNING_NAMES,
} from "../music/theoryEngine";
import type { FretNote, PitchClass } from "../music/theoryEngine";
import { referenceEngine } from "../audio/referenceEngine";

export type FadeStage = "full" | "chord_tones" | "roots_only" | "blank";
export type IntervalFilterMode =
  | "all"
  | "chord_tones"
  | "only_octaves"
  | "only_3rds"
  | "only_5ths";

interface FretboardSvgProps {
  root: PitchClass;
  scaleId: string;
  maxFret?: number;
  labelMode?: "degrees" | "notes";
  fadeStage?: FadeStage;
  intervalFilter?: IntervalFilterMode;
  onlyStringIndex?: number | null;
  highlightMidis?: number[];
  highlightPositions?: Array<{ stringIndex: number; fret: number }>;
  hideLabels?: boolean;
  guessedKeys?: Set<string>;
  compact?: boolean;
  onFretClick?: (note: FretNote) => void;
}

const INLAY_FRETS = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];

export function FretboardSvg({
  root,
  scaleId,
  maxFret = 15,
  labelMode = "degrees",
  fadeStage = "full",
  intervalFilter = "all",
  onlyStringIndex = null,
  highlightMidis,
  highlightPositions,
  hideLabels = false,
  guessedKeys,
  compact = false,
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
  const leftPad = 44;
  const topPad = compact ? 18 : 24;
  const bottomPad = compact ? 22 : 28;
  const stringGap = compact ? 29 : 36;
  const fretWidth = maxFret > 15 ? 45 : compact ? 56 : 62;
  const width = leftPad + fretCount * fretWidth + 16;
  const height = topPad + 5 * stringGap + bottomPad;
  const dotRadius = compact ? 10.5 : 12;

  const displayRows = [...matrix].reverse();

  return (
    <div
      className="glass-panel"
      style={{
        width: "100%",
        overflowX: "auto",
        padding: compact ? "8px 10px" : "12px 10px",
      }}
    >
      <svg
        width="100%"
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: "block", minWidth: maxFret > 15 ? 920 : 760 }}
      >
        {/* Smoked Ebony Fingerboard Bed (High-contrast in both Dark and Light Studio modes) */}
        <rect
          x={leftPad}
          y={topPad - 11}
          width={fretCount * fretWidth}
          height={5 * stringGap + 22}
          rx={6}
          fill="#101217"
          stroke="rgba(255, 255, 255, 0.14)"
        />

        {/* Brushed Bone/Silver Nut */}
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
                  stroke="rgba(255, 255, 255, 0.13)"
                  strokeWidth={1.25}
                />
              )}
              {isInlay && (
                <>
                  {fret === 12 || fret === 24 ? (
                    <>
                      <circle
                        cx={midX}
                        cy={topPad + 1.5 * stringGap}
                        r={3.5}
                        fill="rgba(255,255,255,0.17)"
                      />
                      <circle
                        cx={midX}
                        cy={topPad + 3.5 * stringGap}
                        r={3.5}
                        fill="rgba(255,255,255,0.17)"
                      />
                    </>
                  ) : (
                    <circle
                      cx={midX}
                      cy={topPad + 2.5 * stringGap}
                      r={3.5}
                      fill="rgba(255,255,255,0.17)"
                    />
                  )}
                  <text
                    x={midX}
                    y={height - 5}
                    textAnchor="middle"
                    fontSize={11}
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
                y={y + 4.5}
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
                stroke="rgba(216, 220, 227, 0.36)"
                strokeWidth={0.9 + (5 - stringIndex) * 0.32}
              />

              {row.map((note) => {
                const cx = leftPad + note.fret * fretWidth + fretWidth / 2;
                const cellKey = `${note.stringIndex}-${note.fret}`;
                const isGuessed = guessedKeys?.has(cellKey) ?? false;

                let showDot = false;
                let showGhostRoot = false;

                if (highlightPosSet) {
                  showDot = highlightPosSet.has(cellKey);
                } else if (highlightMidiSet) {
                  showDot = highlightMidiSet.has(note.midi);
                } else if (intervalFilter !== "all") {
                  if (intervalFilter === "only_octaves") {
                    showDot = note.isRoot;
                  } else if (intervalFilter === "only_3rds") {
                    showDot = note.isThird;
                    showGhostRoot = note.isRoot;
                  } else if (intervalFilter === "only_5ths") {
                    showDot = note.isFifth;
                    showGhostRoot = note.isRoot;
                  } else if (intervalFilter === "chord_tones") {
                    showDot = note.isChordTone;
                  }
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
                    : intervalFilter === "only_3rds"
                      ? "#7fa8c9"
                      : intervalFilter === "only_5ths"
                        ? "#63be8c"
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
                    {showGhostRoot && !showDot && (
                      <circle
                        cx={cx}
                        cy={y}
                        r={dotRadius - 2}
                        fill="none"
                        stroke="rgba(207, 166, 110, 0.35)"
                        strokeWidth={1.25}
                        strokeDasharray="2.5 2.5"
                      />
                    )}
                    {showDot && (
                      <>
                        <circle
                          cx={cx}
                          cy={y}
                          r={dotRadius}
                          fill={
                            fadeStage === "blank" &&
                            !note.inScale &&
                            !highlightPosSet
                              ? "#c96453"
                              : dotFill
                          }
                          stroke="rgba(12, 14, 18, 0.9)"
                          strokeWidth={1.5}
                        />
                        <text
                          x={cx}
                          y={y + 3.8}
                          textAnchor="middle"
                          fontSize={compact ? 9.8 : 10.5}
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
