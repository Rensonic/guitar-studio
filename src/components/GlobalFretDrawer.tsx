import { ChevronDown, X } from "lucide-react";
import {
  PITCH_CLASSES,
  SCALE_GROUPS,
  SCALES,
} from "../music/theoryEngine";
import { useStudioStore } from "../store/useStudioStore";
import { FretboardSvg } from "./FretboardSvg";
import type { IntervalFilterMode } from "./FretboardSvg";

const FILTER_OPTIONS: Array<{ id: IntervalFilterMode; label: string }> = [
  { id: "all", label: "All Scale Notes" },
  { id: "chord_tones", label: "Chord Tones (1·3·5·7)" },
  { id: "only_octaves", label: "Only Octaves (1)" },
  { id: "only_3rds", label: "Only 3rds (3 / b3)" },
  { id: "only_5ths", label: "Only 5ths (5 / b5 / #5)" },
];

export function GlobalFretDrawer() {
  const {
    isFretDrawerOpen,
    setFretDrawerOpen,
    fretDrawerRoot,
    setFretDrawerRoot,
    fretDrawerScaleId,
    setFretDrawerScaleId,
    fretDrawerFilter,
    setFretDrawerFilter,
    fretDrawerLabels,
    setFretDrawerLabels,
    fretCount,
    setFretCount,
  } = useStudioStore();

  const scale = SCALES[fretDrawerScaleId] ?? SCALES.ionian;

  if (!isFretDrawerOpen) return null;

  return (
    <div
      className="faceplate-card"
      style={{
        position: "fixed",
        left: 16,
        right: 16,
        bottom: "calc(var(--dock-height) + 10px)",
        zIndex: 820,
        padding: "14px 18px 16px",
        display: "flex",
        flexDirection: "column",
        gap: 12,
        border: "1px solid var(--accent-amber)",
        boxShadow: "var(--rim-highlight), 0 -18px 48px rgba(0, 0, 0, 0.52)",
      }}
    >
      {/* Top Control Rail */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        {/* Root Note Selector */}
        <div style={{ display: "flex", alignItems: "center", gap: 5, flexWrap: "wrap" }}>
          <span
            className="studio-label"
            style={{ color: "var(--accent-amber)", marginRight: 6 }}
          >
            REFERENCE FRETBOARD · KEY
          </span>
          {PITCH_CLASSES.map((pc) => {
            const active = fretDrawerRoot === pc;
            return (
              <button
                key={pc}
                type="button"
                onClick={() => setFretDrawerRoot(pc)}
                className="studio-mono"
                style={{
                  padding: "4px 8px",
                  borderRadius: 4,
                  border: active
                    ? "1px solid var(--accent-amber)"
                    : "1px solid var(--border-etch)",
                  background: active ? "var(--btn-primary-bg)" : "var(--bg-control)",
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                  fontSize: 12.5,
                  fontWeight: active ? 700 : 500,
                  cursor: "pointer",
                }}
              >
                {pc}
              </button>
            );
          })}
        </div>

        {/* Scale / Mode Characteristics Dropdown + Labels + Fret Span + Close */}
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <select
            value={fretDrawerScaleId}
            onChange={(e) => setFretDrawerScaleId(e.target.value)}
            className="studio-select"
            style={{ minWidth: 235, fontWeight: 500 }}
          >
            {SCALE_GROUPS.map((group) => (
              <optgroup key={group} label={group}>
                {Object.values(SCALES)
                  .filter((s) => s.group === group)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>

          <button
            type="button"
            className="studio-btn"
            style={{ padding: "5px 10px", fontSize: 12 }}
            onClick={() =>
              setFretDrawerLabels(
                fretDrawerLabels === "degrees" ? "notes" : "degrees",
              )
            }
          >
            {fretDrawerLabels === "degrees" ? "Degrees (1–7)" : "Notes (C–B)"}
          </button>

          <button
            type="button"
            className="studio-btn studio-mono"
            style={{ padding: "5px 10px", fontSize: 12 }}
            onClick={() => setFretCount(fretCount === 15 ? 22 : 15)}
          >
            {fretCount} Frets
          </button>

          <button
            type="button"
            className="studio-btn"
            style={{ padding: "5px 10px", fontSize: 12 }}
            onClick={() => setFretDrawerOpen(false)}
            title="Hide Reference Fretboard (F)"
          >
            <ChevronDown size={14} />
            Hide
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Interval Isolation Bar: All · Chord Tones · Only Octaves · Only 3rds · Only 5ths */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span className="studio-label" style={{ marginRight: 4 }}>
            ISOLATE INTERVALS:
          </span>
          {FILTER_OPTIONS.map((opt) => {
            const active = fretDrawerFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFretDrawerFilter(opt.id)}
                className="studio-btn"
                style={{
                  padding: "4px 11px",
                  fontSize: 12,
                  borderColor: active
                    ? "var(--accent-teal)"
                    : "var(--border-etch)",
                  background: active
                    ? "rgba(99, 163, 158, 0.2)"
                    : "var(--bg-control)",
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                  fontWeight: active ? 600 : 500,
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="studio-mono" style={{ fontSize: 12, color: "var(--text-secondary)" }}>
          <strong>
            {fretDrawerRoot} {scale.name}:
          </strong>{" "}
          {scale.degreeLabels.join(" – ")}
          {scale.differentiatingDegree && (
            <span style={{ color: "var(--accent-coral)", marginLeft: 8 }}>
              [Color: {scale.differentiatingDegree}]
            </span>
          )}
        </div>
      </div>

      {/* Interactive Fretboard (Click any fret to audition pitch) */}
      <FretboardSvg
        root={fretDrawerRoot}
        scaleId={fretDrawerScaleId}
        maxFret={fretCount}
        labelMode={fretDrawerLabels}
        intervalFilter={fretDrawerFilter}
        compact
      />
    </div>
  );
}
