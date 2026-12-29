import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Play,
  Plus,
  Repeat,
  Square,
  X,
} from "lucide-react";
import type { SubchapterContent } from "../../data/contentLoader";
import { referenceEngine } from "../../audio/referenceEngine";
import { beatsForTimeSignature } from "../../audio/studioHostClient";
import { PITCH_CLASSES, pitchClassToIndex } from "../../music/theoryEngine";
import type { PitchClass } from "../../music/theoryEngine";
import { useStudioStore } from "../../store/useStudioStore";
import type {
  ApplicationChordSlot,
  TimeSignatureId,
} from "../../types/lesson";

type CadenceType =
  | "Full (V → I)"
  | "Half (→ V)"
  | "Deceptive (V → vi)"
  | "Plagal (IV → I)";
type SectionRole =
  | "Verse (Conversational)"
  | "Pre-Chorus (Lift)"
  | "Chorus (Arrival)"
  | "Bridge (Contrast)";

const TIME_SIGS: TimeSignatureId[] = ["4/4", "3/4", "6/8", "5/4"];

const DURATION_OPTIONS = [
  { beats: 1, label: "1 Beat" },
  { beats: 2, label: "2 Beats" },
  { beats: 3, label: "3 Beats" },
  { beats: 4, label: "4 Beats (1 Bar 4/4)" },
  { beats: 6, label: "6 Beats (1 Bar 6/8)" },
  { beats: 8, label: "8 Beats (2 Bars)" },
];

function normalizeNoteName(raw: string): PitchClass {
  const cleaned = raw
    .replace("Db", "C#")
    .replace("Gb", "F#")
    .replace("D#", "Eb")
    .replace("G#", "Ab")
    .replace("A#", "Bb")
    .replace("Cb", "B")
    .replace("Fb", "E") as PitchClass;
  return PITCH_CLASSES.includes(cleaned) ? cleaned : "C";
}

function chordSymbolToMidis(symbol: string): number[] {
  const [chordPart, slashBassRaw] = symbol.trim().split("/");
  const m = chordPart.trim().match(/^([A-G](?:#|b)?)(.*)$/);
  if (!m) return [48, 52, 55, 59];

  const rootPc = normalizeNoteName(m[1]);
  const rootIdx = pitchClassToIndex(rootPc);
  const rest = m[2].toLowerCase();
  const baseMidi = 48 + rootIdx;

  let intervals = [0, 4, 7, 11]; // maj7 default
  if (rest.includes("m7b5") || rest.includes("ø")) {
    intervals = [0, 3, 6, 10];
  } else if (rest.includes("dim7") || rest.includes("°7")) {
    intervals = [0, 3, 6, 9];
  } else if (rest.includes("dim") || rest.includes("°")) {
    intervals = [0, 3, 6];
  } else if (rest.includes("sus2")) {
    intervals = [0, 2, 7, 12];
  } else if (rest.includes("sus4") || rest.includes("sus")) {
    intervals = [0, 5, 7, 12];
  } else if (rest.includes("add9")) {
    intervals = [0, 4, 7, 14];
  } else if (rest.startsWith("m") && !rest.startsWith("maj")) {
    if (rest.includes("9")) intervals = [0, 3, 7, 10, 14];
    else if (rest.includes("6")) intervals = [0, 3, 7, 9];
    else if (rest.includes("7")) intervals = [0, 3, 7, 10];
    else intervals = [0, 3, 7, 12];
  } else if (rest.includes("maj9")) {
    intervals = [0, 4, 7, 11, 14];
  } else if (rest.includes("maj7")) {
    intervals = [0, 4, 7, 11];
  } else if (rest.includes("9")) {
    intervals = [0, 4, 7, 10, 14];
  } else if (rest.includes("6")) {
    intervals = [0, 4, 7, 9];
  } else if (rest.includes("7")) {
    intervals = [0, 4, 7, 10];
  } else if (rest.includes("5")) {
    intervals = [0, 7, 12];
  } else {
    intervals = [0, 4, 7, 12];
  }

  const notes = intervals.map((i) => baseMidi + i);
  if (slashBassRaw) {
    const bassMatch = slashBassRaw.trim().match(/^([A-G](?:#|b)?)/);
    if (bassMatch) {
      const bassIdx = pitchClassToIndex(normalizeNoteName(bassMatch[1]));
      notes.unshift(36 + bassIdx);
    }
  }
  return notes;
}

interface WorkshopTemplateProps {
  content: SubchapterContent;
  initialProgression?: ApplicationChordSlot[];
  initialTimeSignature?: TimeSignatureId;
  recommendedBpm?: number;
}

export function WorkshopTemplate({
  content,
  initialProgression,
  initialTimeSignature,
}: WorkshopTemplateProps) {
  const metronomeBpm = useStudioStore((s) => s.metronomeBpm);
  const setMetronomeBpm = useStudioStore((s) => s.setMetronomeBpm);
  const globalTimeSig = useStudioStore((s) => s.timeSignature);
  const setGlobalTimeSig = useStudioStore((s) => s.setTimeSignature);

  const defaultBeats = beatsForTimeSignature(
    initialTimeSignature ?? globalTimeSig,
  );

  const buildStarterSlots = (): ApplicationChordSlot[] => {
    if (initialProgression && initialProgression.length > 0) {
      return initialProgression.map((s) => ({
        chord: s.chord,
        roman: s.roman,
        beats: s.beats || defaultBeats,
        lyric: s.lyric ?? "",
      }));
    }
    if (content.defaultPreset.progression) {
      return content.defaultPreset.progression.map((b) => ({
        chord: b.chord,
        roman: b.roman,
        beats: defaultBeats,
        lyric: b.lyric,
      }));
    }
    return [
      { chord: "Dm7", roman: "i7", beats: defaultBeats, lyric: "" },
      { chord: "G7", roman: "IV7", beats: defaultBeats, lyric: "" },
      { chord: "Dm7", roman: "i7", beats: defaultBeats, lyric: "" },
      { chord: "Cadd9", roman: "bVIIadd9", beats: defaultBeats, lyric: "" },
    ];
  };

  const [versions, setVersions] = useState<
    Record<string, ApplicationChordSlot[]>
  >(() => ({
    "Version A (Loop)": buildStarterSlots(),
  }));
  const [activeVersion, setActiveVersion] = useState("Version A (Loop)");
  const [sectionRole, setSectionRole] = useState<SectionRole>(
    "Verse (Conversational)",
  );
  const [cadence, setCadence] = useState<CadenceType>("Half (→ V)");
  const [localTimeSig, setLocalTimeSig] = useState<TimeSignatureId>(
    initialTimeSignature ?? globalTimeSig,
  );
  const [withClick, setWithClick] = useState(true);

  // Continuous Tempo-Synced Loop Audition Engine
  const [isAuditioning, setIsAuditioning] = useState(false);
  const [activeSlotIdx, setActiveSlotIdx] = useState<number | null>(null);
  const [activeBeatInSlot, setActiveBeatInSlot] = useState(0);

  const slots = versions[activeVersion] ?? buildStarterSlots();
  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const bpmRef = useRef(metronomeBpm);
  bpmRef.current = metronomeBpm;
  const clickRef = useRef(withClick);
  clickRef.current = withClick;
  const timeSigRef = useRef(localTimeSig);
  timeSigRef.current = localTimeSig;

  // Reset progression cleanly when switching to a new Concept
  useEffect(() => {
    setIsAuditioning(false);
    setActiveSlotIdx(null);
    const fresh = buildStarterSlots();
    setVersions({ "Version A (Loop)": fresh });
    setActiveVersion("Version A (Loop)");
    if (initialTimeSignature) setLocalTimeSig(initialTimeSignature);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content.coreTakeaway, initialProgression]);

  // Continuous Beat-Locked Audition Scheduler
  useEffect(() => {
    if (!isAuditioning) {
      setActiveSlotIdx(null);
      setActiveBeatInSlot(0);
      return;
    }

    let cancelled = false;
    let slotIdx = 0;
    let beatInSlot = 0;
    let globalBeat = 0;
    let timerId: number | null = null;

    const tick = () => {
      if (cancelled) return;
      const curSlots = slotsRef.current;
      if (curSlots.length === 0) {
        setIsAuditioning(false);
        return;
      }
      if (slotIdx >= curSlots.length) slotIdx = 0;
      const slot = curSlots[slotIdx];
      const slotBeats = Math.max(1, slot.beats);
      const beatSec = 60 / Math.max(40, bpmRef.current);

      setActiveSlotIdx(slotIdx);
      setActiveBeatInSlot(beatInSlot);

      if (beatInSlot === 0) {
        referenceEngine.strumChord(chordSymbolToMidis(slot.chord), false);
      }

      if (clickRef.current) {
        const bpb = beatsForTimeSignature(timeSigRef.current);
        const isDownbeat = globalBeat % bpb === 0;
        referenceEngine.playNote(isDownbeat ? 84 : 79, 0.04, 0);
      }

      globalBeat += 1;
      beatInSlot += 1;
      if (beatInSlot >= slotBeats) {
        beatInSlot = 0;
        slotIdx = (slotIdx + 1) % curSlots.length;
      }

      timerId = window.setTimeout(tick, Math.round(beatSec * 1000));
    };

    tick();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [isAuditioning]);

  const updateSlot = (
    index: number,
    patch: Partial<ApplicationChordSlot>,
  ) => {
    setVersions((prev) => ({
      ...prev,
      [activeVersion]: slots.map((s, i) =>
        i === index ? { ...s, ...patch } : s,
      ),
    }));
  };

  const moveSlot = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= slots.length) return;
    const copy = [...slots];
    const [picked] = copy.splice(index, 1);
    copy.splice(target, 0, picked);
    setVersions((prev) => ({ ...prev, [activeVersion]: copy }));
  };

  const removeSlot = (index: number) => {
    if (slots.length <= 1) return;
    setVersions((prev) => ({
      ...prev,
      [activeVersion]: slots.filter((_, i) => i !== index),
    }));
  };

  const applyOperation = (op: "subtract" | "add" | "replace" | "pedal") => {
    const bpb = beatsForTimeSignature(localTimeSig);
    let nextSlots: ApplicationChordSlot[] = [];
    let label = "";

    if (op === "subtract") {
      label = "Version B (Subtract)";
      nextSlots = slots.map((s, i) =>
        i === Math.min(2, slots.length - 1)
          ? { ...s, chord: slots[0].chord, roman: `${slots[0].roman} (hold)` }
          : s,
      );
    } else if (op === "add") {
      label = "Version B (Add Chord)";
      nextSlots = [
        ...slots,
        {
          chord: "BbMaj7",
          roman: "bVI (borrowed)",
          beats: bpb,
          lyric: "",
        },
      ];
    } else if (op === "replace") {
      label = "Version B (Stand-In)";
      nextSlots = slots.map((s, i) =>
        i === slots.length - 1
          ? { ...s, chord: "Fmaj7", roman: "IV / bIII (stand-in)" }
          : s,
      );
    } else {
      label = "Version B (Pedal Point)";
      const pedalNote = content.defaultPreset.key ?? "D";
      nextSlots = slots.map((s) => ({
        ...s,
        chord: s.chord.includes("/") ? s.chord : `${s.chord}/${pedalNote}`,
        roman: `${s.roman} (ped ${pedalNote})`,
      }));
    }

    setVersions((prev) => ({ ...prev, [label]: nextSlots }));
    setActiveVersion(label);
  };

  const totalLoopBeats = slots.reduce((acc, s) => acc + Math.max(1, s.beats), 0);
  const bpb = beatsForTimeSignature(localTimeSig);
  const totalBarsDisplay = (totalLoopBeats / bpb).toFixed(
    totalLoopBeats % bpb === 0 ? 0 : 1,
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Top Loop Transport, Time Signature & Tempo-Synced Audition Bar */}
      <div
        className="glass-panel"
        style={{
          padding: "12px 16px",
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
              className={`studio-btn ${
                activeVersion === ver ? "studio-btn--primary" : ""
              }`}
              style={{ fontSize: 12, padding: "5px 11px" }}
            >
              {ver}
            </button>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          {/* Time Signature Selector */}
          <div style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <span className="studio-label">METER</span>
            <select
              value={localTimeSig}
              onChange={(e) => {
                const ts = e.target.value as TimeSignatureId;
                setLocalTimeSig(ts);
                setGlobalTimeSig(ts);
              }}
              className="studio-select studio-mono"
              style={{ padding: "5px 8px", fontSize: 12.5 }}
            >
              {TIME_SIGS.map((ts) => (
                <option key={ts} value={ts}>
                  {ts}
                </option>
              ))}
            </select>
          </div>

          {/* Synced Metronome BPM Control */}
          <div style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <span className="studio-label">BPM</span>
            <input
              type="number"
              min={40}
              max={240}
              value={metronomeBpm}
              onChange={(e) => setMetronomeBpm(Number(e.target.value) || 92)}
              className="studio-input studio-mono"
              style={{
                width: 58,
                padding: "4px 6px",
                textAlign: "center",
                fontSize: 12.5,
              }}
            />
          </div>

          <select
            value={sectionRole}
            onChange={(e) => setSectionRole(e.target.value as SectionRole)}
            className="studio-select"
            style={{ padding: "5px 8px", fontSize: 12 }}
          >
            <option>Verse (Conversational)</option>
            <option>Pre-Chorus (Lift)</option>
            <option>Chorus (Arrival)</option>
            <option>Bridge (Contrast)</option>
          </select>

          <select
            value={cadence}
            onChange={(e) => setCadence(e.target.value as CadenceType)}
            className="studio-select"
            style={{ padding: "5px 8px", fontSize: 12 }}
          >
            <option>Full (V → I)</option>
            <option>Half (→ V)</option>
            <option>Deceptive (V → vi)</option>
            <option>Plagal (IV → I)</option>
          </select>

          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              fontSize: 12,
              color: "var(--text-secondary)",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={withClick}
              onChange={(e) => setWithClick(e.target.checked)}
              style={{ accentColor: "var(--accent-amber)" }}
            />
            Pulse
          </label>

          {/* Continuous Tempo-Synced Loop Audition Button */}
          <button
            type="button"
            onClick={() => setIsAuditioning((v) => !v)}
            className="studio-btn studio-btn--primary"
            style={{
              padding: "7px 14px",
              borderColor: isAuditioning
                ? "var(--accent-coral)"
                : "var(--accent-amber)",
            }}
          >
            {isAuditioning ? (
              <>
                <Square size={13} />
                Stop Loop ({metronomeBpm} BPM)
              </>
            ) : (
              <>
                <Repeat size={13} />
                Audition Loop ({totalBarsDisplay} Bars)
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive Chord Loop Sequence Grid (Per-Chord Duration & Ordering) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${Math.min(4, Math.max(2, slots.length))}, minmax(0, 1fr))`,
          gap: 12,
        }}
      >
        {slots.map((slot, idx) => {
          const isPlayingThis = isAuditioning && activeSlotIdx === idx;
          return (
            <div
              key={`${activeVersion}-${idx}`}
              className="faceplate-card"
              style={{
                padding: 14,
                display: "flex",
                flexDirection: "column",
                gap: 8,
                borderColor: isPlayingThis
                  ? "var(--led-green)"
                  : "var(--border-etch-strong)",
                boxShadow: isPlayingThis
                  ? "0 0 0 1px var(--led-green), var(--shadow-faceplate)"
                  : undefined,
                transition: "border-color 90ms ease",
              }}
            >
              {/* Card Top Row: Order Controls + Single Strum + Remove */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <span className="studio-label">CHORD {idx + 1}</span>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSlot(idx, -1)}
                    className="studio-btn"
                    style={{ padding: "2px 5px" }}
                    title="Move chord earlier in loop"
                  >
                    <ArrowLeft size={11} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === slots.length - 1}
                    onClick={() => moveSlot(idx, 1)}
                    className="studio-btn"
                    style={{ padding: "2px 5px" }}
                    title="Move chord later in loop"
                  >
                    <ArrowRight size={11} />
                  </button>
                </div>

                <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <button
                    type="button"
                    onClick={() =>
                      referenceEngine.strumChord(
                        chordSymbolToMidis(slot.chord),
                        false,
                      )
                    }
                    className="studio-btn"
                    style={{ padding: "3px 6px" }}
                    title="Strum this chord once"
                  >
                    <Play size={11.5} color="var(--accent-amber)" />
                  </button>
                  {slots.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSlot(idx)}
                      className="studio-btn"
                      style={{ padding: "3px 6px" }}
                      title="Remove chord from loop"
                    >
                      <X size={11.5} />
                    </button>
                  )}
                </div>
              </div>

              {/* Chord Symbol Input */}
              <input
                value={slot.chord}
                onChange={(e) => updateSlot(idx, { chord: e.target.value })}
                className="studio-input studio-mono"
                style={{ fontSize: 18, fontWeight: 700 }}
              />

              {/* Roman Numeral + Per-Chord Beat Duration Selector */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 6,
                }}
              >
                <input
                  value={slot.roman}
                  onChange={(e) => updateSlot(idx, { roman: e.target.value })}
                  className="studio-mono"
                  placeholder="Roman..."
                  style={{
                    fontSize: 12,
                    border: "none",
                    background: "transparent",
                    color: "var(--text-muted)",
                    width: "45%",
                    outline: "none",
                  }}
                />

                <select
                  value={slot.beats}
                  onChange={(e) =>
                    updateSlot(idx, { beats: Number(e.target.value) })
                  }
                  className="studio-select studio-mono"
                  title="Assign chord duration in beats"
                  style={{ padding: "3px 6px", fontSize: 11.5 }}
                >
                  {DURATION_OPTIONS.map((d) => (
                    <option key={d.beats} value={d.beats}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Beat Progress Dots when Auditioning */}
              <div style={{ display: "flex", gap: 4, minHeight: 6 }}>
                {Array.from({ length: Math.max(1, slot.beats) }).map((_, bIdx) => {
                  const lit = isPlayingThis && activeBeatInSlot === bIdx;
                  return (
                    <div
                      key={bIdx}
                      style={{
                        flex: 1,
                        height: 5,
                        borderRadius: 3,
                        background: lit
                          ? "var(--led-green)"
                          : "var(--bg-control)",
                        border: "1px solid var(--border-etch)",
                      }}
                    />
                  );
                })}
              </div>

              <input
                value={slot.lyric ?? ""}
                onChange={(e) => updateSlot(idx, { lyric: e.target.value })}
                placeholder="Lyric / melodic cue..."
                className="studio-input"
                style={{
                  fontSize: 12.5,
                  borderStyle: "dashed",
                  padding: "5px 8px",
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Loop-Breaker Operations Bar (Kachulis · Harmony) */}
      <div
        className="glass-panel"
        style={{
          padding: "13px 16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <span
            className="studio-label"
            style={{ color: "var(--accent-coral)", marginRight: 6 }}
          >
            LOOP-BREAKER OPERATIONS
          </span>
          {[
            { id: "subtract", label: "− Subtract" },
            { id: "add", label: "+ Add Borrowed" },
            { id: "replace", label: "⇄ Stand-In" },
            { id: "pedal", label: "━ Pedal Point" },
          ].map((op) => (
            <button
              key={op.id}
              type="button"
              className="studio-btn"
              style={{ fontSize: 12 }}
              onClick={() =>
                applyOperation(
                  op.id as "subtract" | "add" | "replace" | "pedal",
                )
              }
            >
              {op.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="studio-btn"
          onClick={() =>
            setVersions((prev) => ({
              ...prev,
              [activeVersion]: [
                ...slots,
                {
                  chord: slots[0]?.chord ?? "Cmaj7",
                  roman: slots[0]?.roman ?? "Imaj7",
                  beats: bpb,
                  lyric: "",
                },
              ],
            }))
          }
        >
          <Plus size={13} />
          Add Chord to Loop
        </button>
      </div>
    </div>
  );
}
