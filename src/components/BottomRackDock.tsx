import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Activity,
  AppWindow,
  ChevronUp,
  Circle,
  Gauge,
  Pin,
  Play,
  Sliders,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import {
  dbToMeterRatio,
  studioHost,
} from "../audio/studioHostClient";
import type {
  CoreAudioDeviceInfo,
  HostStatusTelemetry,
  InstalledRigPlugin,
  TunerReading,
} from "../audio/studioHostClient";
import { PITCH_CLASSES } from "../music/theoryEngine";
import type { PitchClass } from "../music/theoryEngine";
import { useStudioStore } from "../store/useStudioStore";
import type {
  InputChannelMode,
  MetronomeSoundId,
} from "../store/useStudioStore";
import type { TimeSignatureId } from "../types/lesson";
import { getConceptById } from "../data/curriculumLoader";

const TIME_SIGNATURES: TimeSignatureId[] = ["4/4", "3/4", "6/8", "5/4"];
const LOOP_TURN_OPTIONS: Array<{ value: 0 | 1 | 2 | 3 | 4 | 8; label: string }> = [
  { value: 1, label: "1 Turn" },
  { value: 2, label: "2 Turns" },
  { value: 3, label: "3 Turns" },
  { value: 4, label: "4 Turns" },
  { value: 8, label: "8 Turns" },
  { value: 0, label: "Free" },
];
const METRONOME_SOUNDS: Array<{ id: MetronomeSoundId; label: string }> = [
  { id: "wood", label: "Wood" },
  { id: "steel", label: "Steel" },
  { id: "rim", label: "Rim" },
  { id: "digital", label: "Digital" },
];

export function BottomRackDock() {
  const {
    selectedSubchapterId,
    addPinnedTake,
    setSettingsOpen,
    inputDeviceId,
    setInputDeviceId,
    outputDeviceId,
    inputChannel,
    setInputChannel,
    inputGainDb,
    directMonitorEnabled,
    selectedRigId,
    setSelectedRigId,
    droneRoot,
    setDroneRoot,
    metronomeBpm,
    setMetronomeBpm,
    metronomeSound,
    setMetronomeSound,
    metronomeVolume,
    setMetronomeVolume,
    timeSignature,
    setTimeSignature,
    loopTurns,
    setLoopTurns,
  } = useStudioStore();

  const [inputs, setInputs] = useState<CoreAudioDeviceInfo[]>([]);
  const [rigs, setRigs] = useState<InstalledRigPlugin[]>([]);
  const [rigLoading, setRigLoading] = useState(false);
  const [rigWinVisible, setRigWinVisible] = useState(false);

  const [status, setStatus] = useState<HostStatusTelemetry>(
    studioHost.getLatestStatus(),
  );
  const [tunerOn, setTunerOn] = useState(false);
  const [tuner, setTuner] = useState<TunerReading>({ freq: 0 });
  const [droneOn, setDroneOn] = useState(false);

  const [showMetPopover, setShowMetPopover] = useState(false);
  const [metAnchorRect, setMetAnchorRect] = useState<DOMRect | null>(null);
  const metBtnRef = useRef<HTMLButtonElement>(null);

  const [showPinPrompt, setShowPinPrompt] = useState(false);
  const [conceptTag, setConceptTag] = useState("");

  // Initialize native Swift CoreAudio/AU host & push persisted preferences
  useEffect(() => {
    let mounted = true;
    void studioHost.init().then(async () => {
      if (!mounted) return;
      setInputs(studioHost.getInputs());
      setRigs(studioHost.getRigs());
      await studioHost.configureIo({
        inputUID: inputDeviceId,
        outputUID: outputDeviceId,
        channel: inputChannel,
        gainDb: inputGainDb,
        monitor: directMonitorEnabled,
      });
      await studioHost.setMetronome({
        bpm: metronomeBpm,
        timeSignature,
        sound: metronomeSound,
        volume: metronomeVolume,
      });
    });

    const unsubCat = studioHost.subscribeCatalog(() => {
      setInputs(studioHost.getInputs());
      setRigs(studioHost.getRigs());
    });
    const unsubStatus = studioHost.subscribeStatus(setStatus);
    const unsubTuner = studioHost.subscribeTuner(setTuner);
    const unsubRigWin = studioHost.subscribeRigWindow(setRigWinVisible);

    return () => {
      mounted = false;
      unsubCat();
      unsubStatus();
      unsubTuner();
      unsubRigWin();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectInput = async (uid: string) => {
    setInputDeviceId(uid);
    await studioHost.configureIo({
      inputUID: uid,
      outputUID: outputDeviceId,
      channel: inputChannel,
      gainDb: inputGainDb,
      monitor: directMonitorEnabled,
    });
  };

  const handleCycleChannel = async () => {
    const next: InputChannelMode =
      inputChannel === "ch1"
        ? "ch2"
        : inputChannel === "ch2"
          ? "stereo"
          : "ch1";
    setInputChannel(next);
    await studioHost.setChannel(next);
  };

  const handleToggleTuner = async () => {
    const next = !tunerOn;
    setTunerOn(next);
    await studioHost.setTunerEnabled(next);
  };

  const handleRigChange = async (nextRigId: string) => {
    setSelectedRigId(nextRigId);
    setRigLoading(true);
    try {
      await studioHost.loadRig(nextRigId);
    } finally {
      setRigLoading(false);
    }
  };

  const handleToggleRigWindow = async () => {
    if (selectedRigId === "none") return;
    if (rigWinVisible) {
      await studioHost.hideRigWindow();
    } else {
      await studioHost.showRigWindow();
    }
  };

  const handleToggleDrone = useCallback(async () => {
    const next = !droneOn;
    setDroneOn(next);
    await studioHost.setDrone(next, droneRoot);
  }, [droneOn, droneRoot]);

  const handleDroneRootChange = async (root: PitchClass) => {
    setDroneRoot(root);
    if (droneOn) {
      await studioHost.setDrone(true, root);
    }
  };

  const handleToggleMetronome = useCallback(async () => {
    const next = !status.metronome;
    await studioHost.setMetronome({
      enabled: next,
      bpm: metronomeBpm,
      timeSignature,
      sound: metronomeSound,
      volume: metronomeVolume,
    });
  }, [
    status.metronome,
    metronomeBpm,
    timeSignature,
    metronomeSound,
    metronomeVolume,
  ]);

  const handleBpmChange = async (nextBpm: number) => {
    const clamped = Math.max(40, Math.min(240, nextBpm || 92));
    setMetronomeBpm(clamped);
    await studioHost.setMetronome({ bpm: clamped });
  };

  const handleTimeSigChange = async (ts: TimeSignatureId) => {
    setTimeSignature(ts);
    await studioHost.setMetronome({ timeSignature: ts });
  };

  const handleSoundChange = async (sound: MetronomeSoundId) => {
    setMetronomeSound(sound);
    await studioHost.setMetronome({ sound });
  };

  const handleMetVolChange = async (vol: number) => {
    setMetronomeVolume(vol);
    await studioHost.setMetronome({ volume: vol });
  };

  // Locked Looper Transport Rules:
  // R -> starts Recording Mode (1-bar count-in -> records on Beat 1 -> auto-closes at loopTurns)
  // Space -> starts loop playback, or stops recording at closest sensible bar boundary
  const handleRecordMode = useCallback(async () => {
    if (status.phase === "recording" || status.phase === "countin") {
      await studioHost.looperSpace();
    } else {
      await studioHost.looperRecord(loopTurns);
    }
  }, [status.phase, loopTurns]);

  const handleSpaceTransport = useCallback(async () => {
    await studioHost.looperSpace();
  }, []);

  const handleClearLoop = useCallback(async () => {
    await studioHost.looperClear();
    setShowPinPrompt(false);
  }, []);

  // Global Keyboard Shortcuts: R (Record Mode), Space (Start/Quantized Stop), Shift+R (Clear), M (Metronome), D (Drone)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (inInput || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.code === "Space") {
        e.preventDefault();
        void handleSpaceTransport();
      } else if (e.key.toLowerCase() === "r" && e.shiftKey) {
        e.preventDefault();
        void handleClearLoop();
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        void handleRecordMode();
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        void handleToggleMetronome();
      } else if (e.key.toLowerCase() === "d") {
        e.preventDefault();
        void handleToggleDrone();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    handleSpaceTransport,
    handleClearLoop,
    handleRecordMode,
    handleToggleMetronome,
    handleToggleDrone,
  ]);

  const handleSavePinnedTake = async () => {
    if (!selectedSubchapterId) return;
    const ref = getConceptById(selectedSubchapterId);
    const exported = await studioHost.looperExportWav();
    addPinnedTake({
      subchapterId: selectedSubchapterId,
      title: ref
        ? `${ref.concept.title} (${metronomeBpm} BPM ${timeSignature})`
        : "Chord Loop",
      conceptTag: conceptTag.trim() || "Chord progression loop take",
      audioFilePath: exported?.dataUrl,
    });
    setConceptTag("");
    setShowPinPrompt(false);
  };

  const inRatio = dbToMeterRatio(status.inDb);
  const outRatio = dbToMeterRatio(status.outDb);
  const hasRecordedLoop =
    status.phase === "playing" || status.phase === "stopped";
  const isCountingOrRecording =
    status.phase === "countin" ||
    status.phase === "armed" ||
    status.phase === "recording";

  const cents = tuner.cents ?? 0;
  const inTune = tuner.freq > 0 && Math.abs(cents) <= 5;

  return (
    <>
      <footer
        className="hardware-grain"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 14px",
          gap: 10,
          borderTop: "1px solid var(--border-etch)",
          background: "var(--bg-dock)",
          backdropFilter: "var(--blur-glass)",
          WebkitBackdropFilter: "var(--blur-glass)",
          boxShadow: "var(--shadow-rack)",
          position: "relative",
          overflowX: "auto",
        }}
      >
        {/* ==================================================================
            ZONE 1 (FAR LEFT): FOCUSRITE DIRECT INPUT + IN/OUT HEALTHY METERS
           ================================================================== */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            paddingRight: 10,
            borderRight: "1px solid var(--border-etch)",
            flexShrink: 0,
          }}
        >
          <span
            className={`studio-led ${
              status.running ? "studio-led--green" : "studio-led--amber"
            }`}
            title={
              selectedRigId === "none"
                ? "Direct Line Active (Unprocessed Input)"
                : "Audio Unit Rig Active"
            }
          />

          <select
            value={inputDeviceId}
            onChange={(e) => void handleSelectInput(e.target.value)}
            className="studio-select"
            title="Select Guitar Audio Input Interface (Default: Direct Line)"
            style={{ width: 142, padding: "4px 6px", fontSize: 12 }}
          >
            <option value="default">Direct · Scarlett / Auto</option>
            {inputs.map((d) => (
              <option key={d.uid} value={d.uid}>
                {d.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void handleCycleChannel()}
            className="studio-btn studio-mono"
            title="Click to switch Focusrite Channel 1 (Left), Channel 2 (Right), or Stereo"
            style={{ padding: "4px 7px", fontSize: 11 }}
          >
            {inputChannel === "ch1"
              ? "CH 1 (L)"
              : inputChannel === "ch2"
                ? "CH 2 (R)"
                : "CH 1+2"}
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="studio-btn"
            title="Open Focusrite Input Gain & Audio I/O Settings"
            style={{ padding: "4px 6px" }}
          >
            <Sliders size={12.5} />
          </button>

          {/* Dual Calibrated IN & OUT Healthy-Signal Meters */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 4,
              width: 82,
            }}
            title={`IN: ${status.inDb <= -90 ? "-∞" : status.inDb.toFixed(1)} dB | OUT: ${status.outDb <= -90 ? "-∞" : status.outDb.toFixed(1)} dB`}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span
                className="studio-mono"
                style={{ fontSize: 9.5, width: 22, color: "var(--text-muted)" }}
              >
                IN
              </span>
              <div
                style={{
                  flex: 1,
                  height: 6,
                  borderRadius: 3,
                  background: "var(--bg-control)",
                  border: "1px solid var(--border-etch)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${Math.round(inRatio * 100)}%`,
                    background:
                      status.inDb > -1.5
                        ? "var(--accent-coral)"
                        : status.inDb > -6
                          ? "var(--accent-amber)"
                          : "var(--led-green)",
                    transition: "width 45ms linear",
                  }}
                />
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <span
                className="studio-mono"
                style={{ fontSize: 9.5, width: 22, color: "var(--text-muted)" }}
              >
                OUT
              </span>
              <div
                style={{
                  flex: 1,
                  height: 6,
                  borderRadius: 3,
                  background: "var(--bg-control)",
                  border: "1px solid var(--border-etch)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${Math.round(outRatio * 100)}%`,
                    background:
                      status.outDb > -1.5
                        ? "var(--accent-coral)"
                        : status.outDb > -6
                          ? "var(--accent-amber)"
                          : "var(--led-green)",
                    transition: "width 45ms linear",
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ==================================================================
            ZONE 2: SIMPLE CHROMATIC TUNER (READS FOCUSRITE GUITAR INPUT)
           ================================================================== */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 7,
            paddingRight: 10,
            borderRight: "1px solid var(--border-etch)",
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={() => void handleToggleTuner()}
            className={`studio-btn ${tunerOn ? "studio-btn--primary" : ""}`}
            style={{ padding: "5px 9px", fontSize: 11.5 }}
            title="Toggle live chromatic guitar tuner"
          >
            <Gauge size={13} />
            Tuner
          </button>

          {tunerOn && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
                padding: "3px 9px",
                borderRadius: 5,
                background: "var(--bg-control)",
                border: `1px solid ${
                  inTune ? "var(--led-green)" : "var(--border-etch)"
                }`,
                minWidth: 126,
              }}
            >
              <span
                className="studio-mono"
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  width: 30,
                  color:
                    tuner.freq > 0
                      ? inTune
                        ? "var(--led-green)"
                        : "var(--accent-amber)"
                      : "var(--text-muted)",
                }}
              >
                {tuner.freq > 0 && tuner.note
                  ? `${tuner.note}${tuner.octave ?? ""}`
                  : "--"}
              </span>

              {/* Visual Cent Meter (-50 .. 0 .. +50) */}
              <div
                style={{
                  position: "relative",
                  width: 54,
                  height: 8,
                  borderRadius: 4,
                  background: "rgba(128,128,128,0.16)",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: 0,
                    bottom: 0,
                    width: 1.5,
                    background: "var(--text-muted)",
                  }}
                />
                {tuner.freq > 0 && (
                  <div
                    style={{
                      position: "absolute",
                      top: 1,
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      left: `calc(${Math.max(
                        6,
                        Math.min(94, 50 + cents),
                      )}% - 3px)`,
                      background: inTune
                        ? "var(--led-green)"
                        : "var(--accent-amber)",
                      transition: "left 60ms linear",
                    }}
                  />
                )}
              </div>

              <span
                className="studio-mono"
                style={{ fontSize: 10.5, color: "var(--text-muted)", width: 28 }}
              >
                {tuner.freq > 0
                  ? `${cents > 0 ? "+" : ""}${Math.round(cents)}c`
                  : "Hz"}
              </span>
            </div>
          )}
        </div>

        {/* ==================================================================
            ZONE 3: SELECT RIG (IN-APP AUDIO UNIT HOST · NONE = DIRECT LINE)
           ================================================================== */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            paddingRight: 10,
            borderRight: "1px solid var(--border-etch)",
            flexShrink: 0,
          }}
        >
          <span className="studio-label" style={{ fontSize: 10.5 }}>
            RIG
          </span>
          <select
            value={selectedRigId}
            disabled={rigLoading}
            onChange={(e) => void handleRigChange(e.target.value)}
            className="studio-select"
            title="Host installed guitar Audio Units inside Guitar Studio. Choose 'None' to close plugin and return to Direct Line."
            style={{ width: 178, padding: "4px 7px", fontSize: 12.5 }}
          >
            <option value="none">None (Direct Line)</option>
            {rigs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>

          {selectedRigId !== "none" && (
            <button
              type="button"
              onClick={() => void handleToggleRigWindow()}
              className={`studio-btn ${rigWinVisible ? "studio-btn--primary" : ""}`}
              title={
                rigWinVisible
                  ? "Minimize plugin window (audio stays active)"
                  : "Restore minimized plugin window"
              }
              style={{ padding: "4px 8px", fontSize: 11.5 }}
            >
              <AppWindow size={12.5} />
              {rigLoading ? "..." : rigWinVisible ? "Hide" : "Show"}
            </button>
          )}
        </div>

        {/* ==================================================================
            ZONE 4: SUSTAINED ROOT DRONE + NOTE SELECTOR (C–B)
           ================================================================== */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            paddingRight: 10,
            borderRight: "1px solid var(--border-etch)",
            flexShrink: 0,
          }}
        >
          <button
            type="button"
            onClick={() => void handleToggleDrone()}
            className="studio-btn"
            style={{
              padding: "4px 8px",
              fontSize: 11.5,
              borderColor: droneOn ? "var(--accent-blue)" : "var(--border-etch)",
              color: droneOn ? "var(--accent-blue)" : "var(--text-secondary)",
            }}
            title="Toggle sustained root drone (Shortcut: D)"
          >
            <Volume2 size={12.5} />
            Drone
          </button>

          <select
            value={droneRoot}
            onChange={(e) =>
              void handleDroneRootChange(e.target.value as PitchClass)
            }
            className="studio-select studio-mono"
            title="Select Drone Root Note"
            style={{ padding: "4px 6px", fontSize: 12, width: 54 }}
          >
            {PITCH_CLASSES.map((pc) => (
              <option key={pc} value={pc}>
                {pc}
              </option>
            ))}
          </select>
        </div>

        {/* ==================================================================
            ZONE 5 (FAR RIGHT): METRONOME + TIME SIG + TURNS + QUANTIZED LOOPER
           ================================================================== */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            flexShrink: 0,
          }}
        >
          {/* Metronome Toggle + BPM + Sound/Vol Popover */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              borderRadius: 6,
              border: `1px solid ${
                status.metronome ? "var(--accent-amber)" : "var(--border-etch)"
              }`,
              background: "var(--bg-control)",
              overflow: "hidden",
            }}
          >
            <button
              type="button"
              onClick={() => void handleToggleMetronome()}
              title="Start/Stop Metronome (Shortcut: M)"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "5px 8px",
                border: "none",
                background: status.metronome
                  ? "var(--btn-primary-bg)"
                  : "transparent",
                color: status.metronome
                  ? "var(--text-primary)"
                  : "var(--text-secondary)",
                fontSize: 11.5,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Activity
                size={12.5}
                color={
                  status.metronome && status.beat === 0
                    ? "var(--led-green)"
                    : "var(--accent-amber)"
                }
              />
              Metronome
            </button>

            <input
              type="number"
              min={40}
              max={240}
              value={metronomeBpm}
              onChange={(e) => void handleBpmChange(Number(e.target.value))}
              className="studio-mono"
              title="Metronome & Looper Tempo (BPM)"
              style={{
                width: 46,
                padding: "4px 4px",
                border: "none",
                borderLeft: "1px solid var(--border-etch)",
                borderRight: "1px solid var(--border-etch)",
                background: "transparent",
                color: "var(--text-primary)",
                fontSize: 12,
                textAlign: "center",
                outline: "none",
              }}
            />

            <button
              ref={metBtnRef}
              type="button"
              onClick={() => {
                if (!showMetPopover && metBtnRef.current) {
                  setMetAnchorRect(metBtnRef.current.getBoundingClientRect());
                }
                setShowMetPopover((v) => !v);
              }}
              title="Configure Metronome Sound (Wood, Steel, Rim, Digital) & Volume"
              style={{
                padding: "5px 6px",
                border: "none",
                background: "transparent",
                color: "var(--text-muted)",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              <ChevronUp size={12.5} />
            </button>
          </div>

          {/* Time Signature (4/4, 3/4, 6/8, 5/4) */}
          <select
            value={timeSignature}
            onChange={(e) =>
              void handleTimeSigChange(e.target.value as TimeSignatureId)
            }
            className="studio-select studio-mono"
            title="Looper & Metronome Time Signature"
            style={{ padding: "4px 6px", fontSize: 12, width: 58 }}
          >
            {TIME_SIGNATURES.map((ts) => (
              <option key={ts} value={ts}>
                {ts}
              </option>
            ))}
          </select>

          {/* Loop Turns (1, 2, 3, 4, 8 Turns or Free) */}
          <select
            value={loopTurns}
            onChange={(e) =>
              setLoopTurns(Number(e.target.value) as 0 | 1 | 2 | 3 | 4 | 8)
            }
            className="studio-select"
            title="Auto-close recording after N bars/turns (or Free for manual quantized stop)"
            style={{ padding: "4px 6px", fontSize: 12, width: 82 }}
          >
            {LOOP_TURN_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* R: Enter Recording Mode (1-bar Count-In -> Quantized Record) */}
          <button
            type="button"
            onClick={() => void handleRecordMode()}
            className="studio-btn"
            title="Press R for 1-bar count-in and bar-synced loop recording"
            style={{
              padding: "5px 10px",
              fontSize: 11.5,
              fontWeight: 600,
              borderColor: isCountingOrRecording
                ? "var(--accent-coral)"
                : "var(--border-etch)",
              background: isCountingOrRecording
                ? "rgba(201, 100, 83, 0.24)"
                : "var(--bg-control)",
              color: isCountingOrRecording
                ? "var(--accent-coral)"
                : "var(--text-primary)",
            }}
          >
            <Circle
              size={11}
              fill={isCountingOrRecording ? "var(--accent-coral)" : "none"}
            />
            {status.phase === "countin" || status.phase === "armed"
              ? `Count ${Math.max(1, status.countInBeat + 1)}`
              : status.phase === "recording"
                ? `Rec ${Math.floor(status.position) + 1}${
                    status.targetBars > 0 ? `/${Math.round(status.targetBars)}` : ""
                  }`
                : "Rec (R)"}
          </button>

          {/* SPACE: Start Loop / Quantized Stop */}
          <button
            type="button"
            disabled={status.phase === "idle"}
            onClick={() => void handleSpaceTransport()}
            className="studio-btn studio-mono"
            title="Space: stop recording at nearest sensible bar boundary, or play/stop recorded loop"
            style={{
              padding: "5px 9px",
              fontSize: 11.5,
              borderColor:
                status.phase === "playing"
                  ? "var(--led-green)"
                  : "var(--border-etch)",
              color:
                status.phase === "playing"
                  ? "var(--led-green)"
                  : "var(--text-primary)",
            }}
          >
            {status.phase === "playing" || status.phase === "recording" ? (
              <Square size={11} />
            ) : (
              <Play size={11} />
            )}
            {status.loopBars > 0
              ? `${Math.round(status.loopBars)} Bar${
                  Math.round(status.loopBars) === 1 ? "" : "s"
                }`
              : "Space"}
          </button>

          <button
            type="button"
            disabled={status.phase === "idle"}
            onClick={() => void handleClearLoop()}
            className="studio-btn"
            title="Clear loop (Shift+R)"
            style={{ padding: "5px 7px" }}
          >
            <Trash2 size={12.5} />
          </button>

          <button
            type="button"
            disabled={!hasRecordedLoop}
            onClick={() => setShowPinPrompt((v) => !v)}
            className={`studio-btn ${hasRecordedLoop ? "studio-btn--primary" : ""}`}
            style={{ padding: "5px 10px", fontSize: 11.5 }}
            title="Save loop WAV to Song Vault & mark concept Applied"
          >
            <Pin size={12} />
            Pin
          </button>
        </div>
      </footer>

      {/* Portal Metronome Sound & Volume Popover */}
      {showMetPopover &&
        createPortal(
          <>
            <div
              onClick={() => setShowMetPopover(false)}
              style={{ position: "fixed", inset: 0, zIndex: 9980 }}
            />
            <div
              className="portal-popover"
              style={{
                position: "fixed",
                bottom:
                  window.innerHeight - (metAnchorRect?.top ?? window.innerHeight - 82) + 10,
                right: Math.max(
                  16,
                  window.innerWidth - (metAnchorRect?.right ?? window.innerWidth - 180),
                ),
                width: 268,
                padding: 15,
                zIndex: 9995,
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div
                className="studio-label"
                style={{ color: "var(--accent-amber)" }}
              >
                METRONOME SOUND &amp; LEVEL
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 6,
                }}
              >
                {METRONOME_SOUNDS.map((snd) => (
                  <button
                    key={snd.id}
                    type="button"
                    onClick={() => void handleSoundChange(snd.id)}
                    className={`studio-btn ${
                      metronomeSound === snd.id ? "studio-btn--primary" : ""
                    }`}
                    style={{ fontSize: 12, padding: "6px 10px" }}
                  >
                    {snd.label}
                  </button>
                ))}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12.5,
                  }}
                >
                  <span>Click Volume</span>
                  <span className="studio-mono">
                    {Math.round(metronomeVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={metronomeVolume}
                  onChange={(e) => void handleMetVolChange(Number(e.target.value))}
                  style={{ accentColor: "var(--accent-amber)" }}
                />
              </div>
            </div>
          </>,
          document.body,
        )}

      {/* Portal Pin-to-Song-Vault Reflection Popover */}
      {showPinPrompt &&
        createPortal(
          <>
            <div
              onClick={() => setShowPinPrompt(false)}
              style={{ position: "fixed", inset: 0, zIndex: 9980 }}
            />
            <div
              className="portal-popover"
              style={{
                position: "fixed",
                right: 18,
                bottom: "calc(var(--dock-height) + 10px)",
                width: 360,
                padding: 16,
                zIndex: 9995,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div
                className="studio-label"
                style={{ color: "var(--accent-amber)" }}
              >
                PIN LOOP TO SONG VAULT · CONCEPT NOTE
              </div>
              <input
                value={conceptTag}
                onChange={(e) => setConceptTag(e.target.value)}
                placeholder='e.g. "Open Triad 1st Inv. + A Pedal (92 BPM)"'
                onKeyDown={(e) => {
                  if (e.key === "Enter") void handleSavePinnedTake();
                }}
                className="studio-input"
              />
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button
                  type="button"
                  className="studio-btn"
                  onClick={() => setShowPinPrompt(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="studio-btn studio-btn--primary"
                  onClick={() => void handleSavePinnedTake()}
                >
                  Save WAV &amp; Mark Applied
                </button>
              </div>
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
