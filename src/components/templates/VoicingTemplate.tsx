import { useMemo, useState } from "react";
import { Play } from "lucide-react";
import {
  buildGuitarVoicing,
  computeVoiceLeadingDiff,
  getAvailableVoicingTemplates,
  PITCH_CLASSES,
  STANDARD_TUNING_NAMES,
} from "../../music/theoryEngine";
import type { GuitarVoicing, PitchClass } from "../../music/theoryEngine";
import type { SubchapterContent } from "../../data/contentLoader";
import { referenceEngine } from "../../audio/referenceEngine";

function ChordGripCard({
  heading,
  voicing,
  commonTones,
  onStrum,
  onArp,
}: {
  heading: string;
  voicing: GuitarVoicing;
  commonTones: Set<PitchClass>;
  onStrum: () => void;
  onArp: () => void;
}) {
  const noteByString = new Map(voicing.notes.map((n) => [n.stringIndex, n]));

  return (
    <div className="faceplate-card" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span className="studio-label" style={{ color: "var(--text-on-cream-muted)" }}>
          {heading}
        </span>
        <span className="studio-label" style={{ color: "var(--accent-amber)" }}>
          {voicing.category}
        </span>
      </div>
      <div style={{ fontSize: 18, fontWeight: 600 }}>{voicing.label}</div>

      {/* 6-String Tabular Fret Grid (String 1 top -> String 6 bottom) */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 6,
          padding: 12,
          borderRadius: 6,
          background: "#1c1e21",
          color: "var(--text-primary)",
        }}
      >
        {[5, 4, 3, 2, 1, 0].map((sIdx) => {
          const n = noteByString.get(sIdx);
          const isCommon = n ? commonTones.has(n.pitchClass) : false;
          return (
            <div
              key={sIdx}
              style={{
                display: "grid",
                gridTemplateColumns: "32px 1fr 70px",
                alignItems: "center",
                fontSize: 13,
              }}
              className="studio-mono"
            >
              <span style={{ color: "var(--text-muted)" }}>
                {STANDARD_TUNING_NAMES[sIdx]}
              </span>
              {n ? (
                <span
                  style={{
                    color: isCommon ? "var(--accent-teal)" : "var(--accent-amber)",
                    fontWeight: 600,
                  }}
                >
                  ─── Fret {n.fret} ({n.pitchClass}) ───
                </span>
              ) : (
                <span style={{ color: "#4a4f57" }}>─── x ───</span>
              )}
              <span style={{ textAlign: "right", color: "var(--text-secondary)" }}>
                {n ? `deg ${n.degree}` : "muted"}
              </span>
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <button
          type="button"
          onClick={onStrum}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "7px 12px",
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
          <Play size={12} />
          Strum
        </button>
        <button
          type="button"
          onClick={onArp}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "7px 12px",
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
          <Play size={12} />
          Arpeggiate
        </button>
      </div>
    </div>
  );
}

export function VoicingTemplate({ content }: { content: SubchapterContent }) {
  const templates = useMemo(() => getAvailableVoicingTemplates(), []);

  const [rootA, setRootA] = useState<PitchClass>(
    content.defaultPreset.voicingA?.root ?? "C",
  );
  const [tplA, setTplA] = useState<string>(
    content.defaultPreset.voicingA?.templateId ?? templates[0].id,
  );
  const [rootB, setRootB] = useState<PitchClass>(
    content.defaultPreset.voicingB?.root ?? "A",
  );
  const [tplB, setTplB] = useState<string>(
    content.defaultPreset.voicingB?.templateId ?? templates[1].id,
  );

  const chordA = useMemo(() => buildGuitarVoicing(rootA, tplA), [rootA, tplA]);
  const chordB = useMemo(() => buildGuitarVoicing(rootB, tplB), [rootB, tplB]);
  const diff = useMemo(() => computeVoiceLeadingDiff(chordA, chordB), [chordA, chordB]);
  const commonSet = useMemo(() => new Set(diff.commonTones), [diff.commonTones]);

  const playTransition = () => {
    referenceEngine.strumChord(chordA.notes.map((n) => n.midi), false);
    setTimeout(() => {
      referenceEngine.strumChord(chordB.notes.map((n) => n.midi), false);
    }, 1100);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Chord A -> Chord B Selectors */}
      <div
        style={{
          padding: "12px 16px",
          borderRadius: "var(--radius-md)",
          background: "var(--bg-panel)",
          border: "1px solid var(--border-etch)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="studio-label" style={{ color: "var(--accent-amber)" }}>
            CHORD A
          </span>
          <select
            value={rootA}
            onChange={(e) => setRootA(e.target.value as PitchClass)}
            style={{ padding: "5px 8px", borderRadius: 4, background: "var(--bg-chassis)", color: "var(--text-primary)", border: "1px solid var(--border-etch)" }}
          >
            {PITCH_CLASSES.map((pc) => (
              <option key={pc} value={pc}>{pc}</option>
            ))}
          </select>
          <select
            value={tplA}
            onChange={(e) => setTplA(e.target.value)}
            style={{ padding: "5px 8px", borderRadius: 4, background: "var(--bg-chassis)", color: "var(--text-primary)", border: "1px solid var(--border-etch)" }}
          >
            {templates.map((t) => (
              <option key={t.id} value={t.id}>{t.quality} · {t.label}</option>
            ))}
          </select>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="studio-label" style={{ color: "var(--accent-teal)" }}>
            CHORD B
          </span>
          <select
            value={rootB}
            onChange={(e) => setRootB(e.target.value as PitchClass)}
            style={{ padding: "5px 8px", borderRadius: 4, background: "var(--bg-chassis)", color: "var(--text-primary)", border: "1px solid var(--border-etch)" }}
          >
            {PITCH_CLASSES.map((pc) => (
              <option key={pc} value={pc}>{pc}</option>
            ))}
          </select>
          <select
            value={tplB}
            onChange={(e) => setTplB(e.target.value)}
            style={{ padding: "5px 8px", borderRadius: 4, background: "var(--bg-chassis)", color: "var(--text-primary)", border: "1px solid var(--border-etch)" }}
          >
            {templates.map((t) => (
              <option key={t.id} value={t.id}>{t.quality} · {t.label}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={playTransition}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "7px 14px",
            borderRadius: 6,
            border: "none",
            background: "var(--accent-amber)",
            color: "#1c1e21",
            fontFamily: "var(--font-label)",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
        >
          <Play size={13} />
          Play A → B
        </button>
      </div>

      {/* Guitar Adaptation Banner (when applicable) */}
      {content.guitarAdaptationNote && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: "var(--radius-sm)",
            border: "1px solid var(--accent-coral)",
            background: "rgba(217, 93, 57, 0.12)",
            fontSize: 14,
            color: "var(--text-primary)",
          }}
        >
          <strong style={{ color: "var(--accent-coral)" }}>Guitar Adaptation: </strong>
          {content.guitarAdaptationNote}
        </div>
      )}

      {/* Side-by-Side Grips */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <ChordGripCard
          heading="CHORD A · STARTING VOICING"
          voicing={chordA}
          commonTones={commonSet}
          onStrum={() => referenceEngine.strumChord(chordA.notes.map((n) => n.midi), false)}
          onArp={() => referenceEngine.strumChord(chordA.notes.map((n) => n.midi), true)}
        />
        <ChordGripCard
          heading="CHORD B · VOICE-LEADING TARGET"
          voicing={chordB}
          commonTones={commonSet}
          onStrum={() => referenceEngine.strumChord(chordB.notes.map((n) => n.midi), false)}
          onArp={() => referenceEngine.strumChord(chordB.notes.map((n) => n.midi), true)}
        />
      </div>

      {/* Voice-Leading Diff Strip */}
      <div
        style={{
          padding: 16,
          borderRadius: "var(--radius-md)",
          background: "var(--bg-panel)",
          border: "1px solid var(--border-etch)",
          display: "flex",
          flexWrap: "wrap",
          gap: 24,
          alignItems: "center",
        }}
      >
        <div>
          <div className="studio-label" style={{ color: "var(--accent-teal)", marginBottom: 4 }}>
            COMMON TONES (STAY STATIONARY)
          </div>
          <div className="studio-mono" style={{ fontSize: 15 }}>
            {diff.commonTones.length > 0 ? diff.commonTones.join(" · ") : "None"}
          </div>
        </div>
        <div>
          <div className="studio-label" style={{ color: "var(--accent-amber)", marginBottom: 4 }}>
            MOVING VOICES (MINIMAL MOTION)
          </div>
          <div className="studio-mono" style={{ fontSize: 14, display: "flex", gap: 12, flexWrap: "wrap" }}>
            {diff.movingVoices.map((mv, i) => (
              <span key={i}>
                {mv.from} → {mv.to} ({mv.semitones > 0 ? `+${mv.semitones}` : mv.semitones} st)
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
