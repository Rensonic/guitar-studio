import { useState } from "react";
import { Play, Plus } from "lucide-react";
import type { SubchapterContent, WorkshopBar } from "../../data/contentLoader";
import { referenceEngine } from "../../audio/referenceEngine";
import { PITCH_CLASSES, pitchClassToIndex } from "../../music/theoryEngine";
import type { PitchClass } from "../../music/theoryEngine";

type CadenceType = "Full (V → I)" | "Half (→ V)" | "Deceptive (V → vi)" | "Plagal (IV → I)";
type SectionRole = "Verse (Static)" | "Pre-Chorus (Ramp)" | "Chorus (Peak)" | "Bridge (Away/Away)";

const CHORD_MIDI_OFFSETS: Record<string, number[]> = {
  m: [0, 3, 7, 10],
  maj: [0, 4, 7, 11],
  dom: [0, 4, 7, 10],
  add9: [0, 4, 7, 14],
};

function chordSymbolToMidis(symbol: string): number[] {
  const m = symbol.trim().match(/^([A-G](?:#|b)?)(.*)$/);
  if (!m) return [48, 52, 55];
  const rootRaw = m[1].replace("Db", "C#").replace("Gb", "F#").replace("D#", "Eb").replace("G#", "Ab").replace("A#", "Bb") as PitchClass;
  const idx = pitchClassToIndex(PITCH_CLASSES.includes(rootRaw) ? rootRaw : "C");
  const rest = m[2].toLowerCase();
  const baseMidi = 48 + idx;
  const intervals = rest.includes("add9")
    ? CHORD_MIDI_OFFSETS.add9
    : rest.startsWith("m") && !rest.startsWith("maj")
      ? CHORD_MIDI_OFFSETS.m
      : rest.includes("7") && !rest.includes("maj")
        ? CHORD_MIDI_OFFSETS.dom
        : CHORD_MIDI_OFFSETS.maj;
  return intervals.map((i) => baseMidi + i);
}

export function WorkshopTemplate({ content }: { content: SubchapterContent }) {
  const starterBars: WorkshopBar[] = content.defaultPreset.progression ?? [
    { bar: 1, chord: "Dm7", roman: "i7", lyric: "" },
    { bar: 2, chord: "G7", roman: "IV7", lyric: "" },
    { bar: 3, chord: "Dm7", roman: "i7", lyric: "" },
    { bar: 4, chord: "Cadd9", roman: "bVIIadd9", lyric: "" },
  ];

  const [versions, setVersions] = useState<Record<string, WorkshopBar[]>>({
    "Version A (Loop)": starterBars,
  });
  const [activeVersion, setActiveVersion] = useState("Version A (Loop)");
  const [sectionRole, setSectionRole] = useState<SectionRole>("Verse (Static)");
  const [cadence, setCadence] = useState<CadenceType>("Half (→ V)");

  const bars = versions[activeVersion] ?? starterBars;

  const updateBar = (index: number, patch: Partial<WorkshopBar>) => {
    setVersions((prev) => ({
      ...prev,
      [activeVersion]: bars.map((b, i) => (i === index ? { ...b, ...patch } : b)),
    }));
  };

  /** Non-destructive Kachulis Loop-Breaker Operations */
  const applyOperation = (op: "subtract" | "add" | "replace" | "pedal") => {
    let nextBars: WorkshopBar[] = [];
    let label = "";

    if (op === "subtract") {
      label = "Version B (Subtract)";
      nextBars = bars.map((b, i) =>
        i === 2 ? { ...b, chord: bars[0].chord, roman: `${bars[0].roman} (hold)` } : b,
      );
    } else if (op === "add") {
      label = "Version B (Add Chord)";
      nextBars = [
        ...bars,
        { bar: bars.length + 1, chord: "BbMaj7", roman: "bVI (borrowed)", lyric: "" },
      ];
    } else if (op === "replace") {
      label = "Version B (Replace Family)";
      nextBars = bars.map((b, i) =>
        i === bars.length - 1
          ? { ...b, chord: "Fmaj7", roman: "bIII (stand-in)" }
          : b,
      );
    } else {
      label = "Version B (Pedal Tone)";
      const pedalNote = content.defaultPreset.key ?? "D";
      nextBars = bars.map((b) => ({
        ...b,
        chord: b.chord.includes("/") ? b.chord : `${b.chord}/${pedalNote}`,
        roman: `${b.roman} (ped ${pedalNote})`,
      }));
    }

    setVersions((prev) => ({ ...prev, [label]: nextBars }));
    setActiveVersion(label);
  };

  const auditionProgression = () => {
    bars.forEach((b, idx) => {
      setTimeout(() => {
        referenceEngine.strumChord(chordSymbolToMidis(b.chord), false);
      }, idx * 1050);
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Section Role, Cadence & Version Switcher */}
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
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {Object.keys(versions).map((ver) => (
            <button
              key={ver}
              type="button"
              onClick={() => setActiveVersion(ver)}
              style={{
                padding: "6px 11px",
                borderRadius: 5,
                border: `1px solid ${activeVersion === ver ? "var(--accent-coral)" : "var(--border-etch)"}`,
                background: activeVersion === ver ? "rgba(217,93,57,0.2)" : "var(--bg-chassis)",
                color: "var(--text-primary)",
                fontFamily: "var(--font-label)",
                fontSize: 12,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              {ver}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <select
            value={sectionRole}
            onChange={(e) => setSectionRole(e.target.value as SectionRole)}
            style={{ padding: "5px 8px", borderRadius: 4, background: "var(--bg-chassis)", color: "var(--text-primary)", border: "1px solid var(--border-etch)" }}
          >
            <option>Verse (Static)</option>
            <option>Pre-Chorus (Ramp)</option>
            <option>Chorus (Peak)</option>
            <option>Bridge (Away/Away)</option>
          </select>

          <select
            value={cadence}
            onChange={(e) => setCadence(e.target.value as CadenceType)}
            style={{ padding: "5px 8px", borderRadius: 4, background: "var(--bg-chassis)", color: "var(--text-primary)", border: "1px solid var(--border-etch)" }}
          >
            <option>Full (V → I)</option>
            <option>Half (→ V)</option>
            <option>Deceptive (V → vi)</option>
            <option>Plagal (IV → I)</option>
          </select>

          <button
            type="button"
            onClick={auditionProgression}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 14px",
              borderRadius: 6,
              border: "none",
              background: "var(--accent-coral)",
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
            Audition
          </button>
        </div>
      </div>

      {/* Interactive 4/8-Bar Progression & Lyric Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${Math.min(4, bars.length)}, minmax(0, 1fr))`,
          gap: 12,
        }}
      >
        {bars.map((b, idx) => (
          <div
            key={`${activeVersion}-${idx}`}
            className="faceplate-card"
            style={{ padding: 14, display: "flex", flexDirection: "column", gap: 8 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="studio-label" style={{ color: "var(--text-on-cream-muted)" }}>
                BAR {b.bar}
              </span>
              <button
                type="button"
                onClick={() => referenceEngine.strumChord(chordSymbolToMidis(b.chord), false)}
                style={{
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  color: "var(--accent-coral)",
                }}
                title="Audition this bar"
              >
                <Play size={13} />
              </button>
            </div>

            <input
              value={b.chord}
              onChange={(e) => updateBar(idx, { chord: e.target.value })}
              className="studio-mono"
              style={{
                fontSize: 20,
                fontWeight: 700,
                border: "1px solid var(--border-etch-light)",
                borderRadius: 4,
                padding: "4px 8px",
                background: "#fff",
                color: "var(--text-on-cream)",
              }}
            />
            <input
              value={b.roman}
              onChange={(e) => updateBar(idx, { roman: e.target.value })}
              className="studio-mono"
              style={{
                fontSize: 12,
                border: "none",
                background: "transparent",
                color: "var(--text-on-cream-muted)",
              }}
            />
            <input
              value={b.lyric}
              onChange={(e) => updateBar(idx, { lyric: e.target.value })}
              placeholder="Lyric / vocal cue..."
              style={{
                fontSize: 13,
                border: "1px dashed var(--border-etch-light)",
                borderRadius: 4,
                padding: "5px 8px",
                background: "var(--bg-faceplate-muted)",
                color: "var(--text-on-cream)",
              }}
            />
          </div>
        ))}
      </div>

      {/* Loop-Breaker Operations Bar (Kachulis · Harmony) */}
      <div
        style={{
          padding: 16,
          borderRadius: "var(--radius-md)",
          background: "var(--bg-panel)",
          border: "1px solid var(--border-etch)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span className="studio-label" style={{ color: "var(--accent-coral)", marginRight: 6 }}>
            LOOP-BREAKER OPERATIONS
          </span>
          {[
            { id: "subtract", label: "− Subtract" },
            { id: "add", label: "+ Add Chord" },
            { id: "replace", label: "⇄ Replace" },
            { id: "pedal", label: "━ Add Pedal Tone" },
          ].map((op) => (
            <button
              key={op.id}
              type="button"
              onClick={() => applyOperation(op.id as "subtract" | "add" | "replace" | "pedal")}
              style={{
                padding: "7px 12px",
                borderRadius: 5,
                border: "1px solid var(--border-etch)",
                background: "var(--bg-chassis)",
                color: "var(--text-primary)",
                fontFamily: "var(--font-label)",
                fontSize: 12,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                cursor: "pointer",
              }}
            >
              {op.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            setVersions((prev) => ({
              ...prev,
              [activeVersion]: [
                ...bars,
                { bar: bars.length + 1, chord: bars[0].chord, roman: bars[0].roman, lyric: "" },
              ],
            }))
          }
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "6px 10px",
            borderRadius: 5,
            border: "1px solid var(--border-etch)",
            background: "transparent",
            color: "var(--text-secondary)",
            fontSize: 12,
            cursor: "pointer",
          }}
        >
          <Plus size={13} />
          Add Bar
        </button>
      </div>

      {/* Prompt Footer */}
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
        <strong style={{ color: "var(--accent-coral)" }}>Workshop Prompt: </strong>
        {content.guitarPrompt} — Press <strong>R</strong> in the Bottom Rack Dock to record your
        guitar version and pin it to your Song Vault.
      </div>
    </div>
  );
}
