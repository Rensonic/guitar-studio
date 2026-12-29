import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  PITCH_CLASSES,
  SCALES,
  STANDARD_TUNING_NAMES,
} from "../../music/theoryEngine";
import type { FretNote, PitchClass } from "../../music/theoryEngine";
import type { SubchapterContent } from "../../data/contentLoader";
import { FretboardSvg } from "../FretboardSvg";
import type { FadeStage } from "../FretboardSvg";

const FADE_ORDER: FadeStage[] = ["full", "chord_tones", "roots_only", "blank"];
const FADE_LABELS: Record<FadeStage, string> = {
  full: "Full Pattern",
  chord_tones: "Chord Tones Only",
  roots_only: "Roots Only",
  blank: "Blank Neck (Recall)",
};

export function MapTemplate({ content }: { content: SubchapterContent }) {
  const [root, setRoot] = useState<PitchClass>(content.defaultPreset.key ?? "C");
  const [scaleId, setScaleId] = useState<string>(
    content.defaultPreset.scaleId ?? "ionian",
  );
  const [labelMode, setLabelMode] = useState<"degrees" | "notes">("degrees");
  const [fadeStage, setFadeStage] = useState<FadeStage>("full");
  const [onlyString, setOnlyString] = useState<number | null>(
    content.defaultPreset.onlyStringIndex ?? null,
  );
  const [guessedKeys, setGuessedKeys] = useState<Set<string>>(new Set());

  const scale = SCALES[scaleId] ?? SCALES.ionian;

  // V shortcut cycles Progressive Fading stages (Full -> Chord Tones -> Roots -> Blank)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      if (!e.metaKey && !e.ctrlKey && e.key.toLowerCase() === "v") {
        e.preventDefault();
        setFadeStage((cur) => {
          const nextIdx = (FADE_ORDER.indexOf(cur) + 1) % FADE_ORDER.length;
          return FADE_ORDER[nextIdx];
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleFretClick = (note: FretNote) => {
    if (fadeStage !== "blank") return;
    const key = `${note.stringIndex}-${note.fret}`;
    setGuessedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Key & Pattern Control Bar (Warm Cream Faceplate) */}
      <div
        className="faceplate-card"
        style={{
          padding: "14px 18px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span className="studio-label" style={{ color: "var(--text-on-cream-muted)", marginRight: 4 }}>
            KEY
          </span>
          {PITCH_CLASSES.map((pc) => (
            <button
              key={pc}
              type="button"
              onClick={() => setRoot(pc)}
              className="studio-mono"
              style={{
                padding: "4px 8px",
                borderRadius: 4,
                border: "1px solid var(--border-etch-light)",
                background: root === pc ? "var(--bg-chassis)" : "transparent",
                color: root === pc ? "var(--text-primary)" : "var(--text-on-cream)",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {pc}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <select
            value={scaleId}
            onChange={(e) => setScaleId(e.target.value)}
            style={{
              padding: "6px 10px",
              borderRadius: 5,
              border: "1px solid var(--border-etch-light)",
              background: "#fff",
              fontSize: 14,
              fontFamily: "var(--font-display)",
            }}
          >
            {Object.values(SCALES).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() =>
              setLabelMode((m) => (m === "degrees" ? "notes" : "degrees"))
            }
            style={{
              padding: "6px 10px",
              borderRadius: 5,
              border: "1px solid var(--border-etch-light)",
              background: "var(--bg-faceplate-muted)",
              color: "var(--text-on-cream)",
              fontFamily: "var(--font-label)",
              fontSize: 12,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            Labels: {labelMode === "degrees" ? "Degrees" : "Notes"}
          </button>

          {/* 4-Stage Progressive Fading Cycle */}
          <button
            type="button"
            onClick={() => {
              const nextIdx = (FADE_ORDER.indexOf(fadeStage) + 1) % FADE_ORDER.length;
              setFadeStage(FADE_ORDER[nextIdx]);
              setGuessedKeys(new Set());
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 12px",
              borderRadius: 5,
              border: "none",
              background: "var(--bg-chassis)",
              color: "var(--text-primary)",
              fontFamily: "var(--font-label)",
              fontSize: 12,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            {fadeStage === "blank" ? <EyeOff size={13} /> : <Eye size={13} />}
            {FADE_LABELS[fadeStage]} (V)
          </button>
        </div>
      </div>

      {/* Interactive 24-Fret Neck */}
      <FretboardSvg
        root={root}
        scaleId={scaleId}
        maxFret={15}
        labelMode={labelMode}
        fadeStage={fadeStage}
        onlyStringIndex={onlyString}
        guessedKeys={guessedKeys}
        onFretClick={handleFretClick}
      />

      {/* Single-String (Unitar) Filter + Formula & Prompt Strip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 14,
        }}
      >
        <div
          style={{
            padding: 16,
            borderRadius: "var(--radius-md)",
            background: "var(--bg-panel)",
            border: "1px solid var(--border-etch)",
          }}
        >
          <div className="studio-label" style={{ color: "var(--accent-teal)", marginBottom: 6 }}>
            FORMULA &amp; SINGLE-STRING (UNITAR) ISOLATION
          </div>
          <div className="studio-mono" style={{ fontSize: 15, marginBottom: 10 }}>
            {root} {scale.name}: {scale.degreeLabels.join(" – ")}
            {scale.differentiatingDegree && (
              <span style={{ color: "var(--accent-coral)", marginLeft: 10 }}>
                [Diff: {scale.differentiatingDegree}]
              </span>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setOnlyString(null)}
              style={{
                padding: "4px 9px",
                borderRadius: 4,
                border: `1px solid ${onlyString === null ? "var(--accent-teal)" : "var(--border-etch)"}`,
                background: onlyString === null ? "rgba(58,161,158,0.16)" : "transparent",
                color: "var(--text-primary)",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              All 6 Strings
            </button>
            {STANDARD_TUNING_NAMES.map((name, idx) => (
              <button
                key={`iso-${idx}`}
                type="button"
                onClick={() => setOnlyString(onlyString === idx ? null : idx)}
                className="studio-mono"
                style={{
                  padding: "4px 9px",
                  borderRadius: 4,
                  border: `1px solid ${onlyString === idx ? "var(--accent-amber)" : "var(--border-etch)"}`,
                  background: onlyString === idx ? "rgba(224,159,62,0.16)" : "transparent",
                  color: "var(--text-primary)",
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                Str {6 - idx} ({name})
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            padding: 16,
            borderRadius: "var(--radius-md)",
            background: "var(--bg-panel)",
            border: "1px solid var(--border-etch)",
          }}
        >
          <div className="studio-label" style={{ color: "var(--accent-amber)", marginBottom: 6 }}>
            PRACTICAL GUITAR PROMPT
          </div>
          <p style={{ margin: 0, fontSize: 15, color: "var(--text-secondary)" }}>
            {content.guitarPrompt}
          </p>
        </div>
      </div>
    </div>
  );
}
