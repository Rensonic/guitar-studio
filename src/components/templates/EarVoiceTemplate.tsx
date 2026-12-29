import { useEffect, useState } from "react";
import { Eye, EyeOff, Play, RefreshCw, Volume2 } from "lucide-react";
import {
  PITCH_CLASSES,
  pitchClassToIndex,
} from "../../music/theoryEngine";
import type { PitchClass } from "../../music/theoryEngine";
import type { SubchapterContent } from "../../data/contentLoader";
import { referenceEngine } from "../../audio/referenceEngine";
import { FretboardSvg } from "../FretboardSvg";

const INTERVAL_PROMPTS = [
  { label: "Minor 2nd (b2)", semitones: 1, song: "Jaws Theme" },
  { label: "Major 2nd (2)", semitones: 2, song: "Happy Birthday" },
  { label: "Minor 3rd (b3)", semitones: 3, song: "Smoke on the Water" },
  { label: "Major 3rd (3)", semitones: 4, song: "Oh When the Saints" },
  { label: "Perfect 4th (4)", semitones: 5, song: "Here Comes the Bride" },
  { label: "Tritone (b5 / #4)", semitones: 6, song: "The Simpsons" },
  { label: "Perfect 5th (5)", semitones: 7, song: "Star Wars Theme" },
  { label: "Minor 6th (b6)", semitones: 8, song: "The Entertainer" },
  { label: "Major 6th (6)", semitones: 9, song: "My Bonnie Lies Over the Ocean" },
  { label: "Minor 7th (b7)", semitones: 10, song: "Somewhere (West Side Story)" },
  { label: "Major 7th (7)", semitones: 11, song: "Take On Me" },
];

export function EarVoiceTemplate({ content }: { content: SubchapterContent }) {
  const [root, setRoot] = useState<PitchClass>(content.defaultPreset.key ?? "A");
  const [promptIdx, setPromptIdx] = useState(2); // start on Minor 3rd
  const [revealed, setRevealed] = useState(false);
  const [droneOn, setDroneOn] = useState(referenceEngine.isDronePlaying());

  const currentPrompt = INTERVAL_PROMPTS[promptIdx];
  const rootMidi = 52 + ((pitchClassToIndex(root) - 4 + 12) % 12); // guitar middle register
  const targetMidi = rootMidi + currentPrompt.semitones;

  // V reveals/hides fretboard; N advances to next prompt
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
      if (e.metaKey || e.ctrlKey) return;
      if (e.key.toLowerCase() === "v") {
        e.preventDefault();
        setRevealed((r) => !r);
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        setRevealed(false);
        setPromptIdx((i) => (i + 1) % INTERVAL_PROMPTS.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleDrone = () => {
    if (referenceEngine.isDronePlaying()) {
      referenceEngine.stopDrone();
      setDroneOn(false);
    } else {
      referenceEngine.startDrone(root);
      setDroneOn(true);
    }
  };

  const nextPrompt = () => {
    setRevealed(false);
    setPromptIdx((i) => (i + 1) % INTERVAL_PROMPTS.length);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Tonal Center & Drone Bar */}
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
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span className="studio-label" style={{ marginRight: 6 }}>
            TONAL CENTER
          </span>
          {PITCH_CLASSES.map((pc) => (
            <button
              key={pc}
              type="button"
              onClick={() => {
                setRoot(pc);
                if (droneOn) referenceEngine.startDrone(pc);
              }}
              className="studio-mono"
              style={{
                padding: "4px 8px",
                borderRadius: 4,
                border: `1px solid ${root === pc ? "var(--accent-blue)" : "var(--border-etch)"}`,
                background: root === pc ? "rgba(107,154,208,0.2)" : "transparent",
                color: "var(--text-primary)",
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              {pc}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={toggleDrone}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            padding: "7px 14px",
            borderRadius: 6,
            border: `1px solid ${droneOn ? "var(--accent-blue)" : "var(--border-etch)"}`,
            background: droneOn ? "rgba(107,154,208,0.22)" : "var(--bg-chassis)",
            color: droneOn ? "var(--accent-blue)" : "var(--text-primary)",
            fontFamily: "var(--font-label)",
            fontSize: 12,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
        >
          <Volume2 size={14} />
          {droneOn ? `Drone ${root} ON (D)` : `Start ${root} Drone (D)`}
        </button>
      </div>

      {/* Sing-Before-Reveal Prompt Card (Warm Cream Faceplate) */}
      <div
        className="faceplate-card"
        style={{
          padding: 24,
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div className="studio-label" style={{ color: "var(--text-on-cream-muted)" }}>
          SING-BEFORE-REVEAL GATE · EAR → VOICE → FRETBOARD
        </div>

        <div style={{ fontSize: 22, fontWeight: 600 }}>
          Target: {currentPrompt.label} above {root}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
          <div style={{ padding: 12, borderRadius: 6, background: "var(--bg-faceplate-muted)" }}>
            <div className="studio-label" style={{ color: "var(--text-on-cream-muted)" }}>
              STEP 1 · HEAR CENTER
            </div>
            <div style={{ fontSize: 14, marginTop: 4 }}>
              Play the {root} reference or sustain the drone.
            </div>
          </div>
          <div style={{ padding: 12, borderRadius: 6, background: "var(--bg-faceplate-muted)" }}>
            <div className="studio-label" style={{ color: "var(--text-on-cream-muted)" }}>
              STEP 2 · SING / HUM FIRST
            </div>
            <div style={{ fontSize: 14, marginTop: 4 }}>
              Sing the {currentPrompt.label} aloud before touching the neck.
            </div>
          </div>
          <div style={{ padding: 12, borderRadius: 6, background: "var(--bg-faceplate-muted)" }}>
            <div className="studio-label" style={{ color: "var(--text-on-cream-muted)" }}>
              STEP 3 · VERIFY ON GUITAR
            </div>
            <div style={{ fontSize: 14, marginTop: 4 }}>
              Find the pitch on one string, then press <strong>V</strong> to reveal.
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => referenceEngine.playNote(rootMidi, 1.1)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 14px",
              borderRadius: 6,
              border: "1px solid var(--border-etch-light)",
              background: "#fff",
              color: "var(--text-on-cream)",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Play size={14} />
            Play Root ({root})
          </button>

          <button
            type="button"
            onClick={() => referenceEngine.playInterval(rootMidi, targetMidi, false)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 14px",
              borderRadius: 6,
              border: "none",
              background: "var(--bg-chassis)",
              color: "var(--text-primary)",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Play size={14} />
            Hear Target Interval
          </button>

          <button
            type="button"
            onClick={() => setRevealed((r) => !r)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 14px",
              borderRadius: 6,
              border: "1px solid var(--accent-blue)",
              background: revealed ? "var(--accent-blue)" : "transparent",
              color: revealed ? "#1c1e21" : "var(--text-on-cream)",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {revealed ? <EyeOff size={14} /> : <Eye size={14} />}
            {revealed ? "Hide Fretboard (V)" : "Reveal on Fretboard (V)"}
          </button>

          <button
            type="button"
            onClick={nextPrompt}
            style={{
              marginLeft: "auto",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 14px",
              borderRadius: 6,
              border: "1px solid var(--border-etch-light)",
              background: "var(--bg-faceplate-muted)",
              color: "var(--text-on-cream)",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <RefreshCw size={14} />
            Next Interval (N)
          </button>
        </div>

        <div className="studio-mono" style={{ fontSize: 13, color: "var(--text-on-cream-muted)" }}>
          Song Association Anchor: <strong>{currentPrompt.song}</strong>
        </div>
      </div>

      {/* Hidden-Until-Revealed Verification Fretboard */}
      {revealed ? (
        <FretboardSvg
          root={root}
          scaleId="ionian"
          maxFret={12}
          labelMode="notes"
          highlightMidis={[rootMidi, targetMidi]}
        />
      ) : (
        <div
          style={{
            padding: 20,
            borderRadius: "var(--radius-md)",
            border: "1px dashed var(--border-etch)",
            textAlign: "center",
            color: "var(--text-muted)",
            fontSize: 14,
          }}
        >
          Fretboard hidden to protect ear-first recall — sing and locate on guitar, then press{" "}
          <strong style={{ color: "var(--text-primary)" }}>V</strong> to verify.
        </div>
      )}

      {/* Subchapter Prompt Footer */}
      <div
        style={{
          padding: 14,
          borderRadius: "var(--radius-sm)",
          background: "var(--bg-panel)",
          border: "1px solid var(--border-etch)",
          fontSize: 14,
          color: "var(--text-secondary)",
        }}
      >
        {content.guitarPrompt}
      </div>
    </div>
  );
}
