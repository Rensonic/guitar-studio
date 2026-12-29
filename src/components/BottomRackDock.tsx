import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  Circle,
  ExternalLink,
  Pin,
  Play,
  Sliders,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { referenceEngine } from "../audio/referenceEngine";
import { pcmLooper } from "../audio/pcmLooperEngine";
import type { LooperStatus } from "../audio/pcmLooperEngine";
import { useStudioStore } from "../store/useStudioStore";
import { getSubchapterById } from "../data/curriculumLoader";
import { AudioSetupModal } from "./AudioSetupModal";

const RIG_OPTIONS = [
  "Archetype John Mayer X",
  "Archetype Cory Wong",
  "Console",
  "Logic Pro",
  "Ableton Live",
];

export function BottomRackDock() {
  const selectedSubchapterId = useStudioStore((s) => s.selectedSubchapterId);
  const addPinnedTake = useStudioStore((s) => s.addPinnedTake);

  const [selectedRig, setSelectedRig] = useState(RIG_OPTIONS[0]);
  const [rigStatus, setRigStatus] = useState<string | null>(null);
  const [inputLabel, setInputLabel] = useState<string>("Unarmed");
  const [vuLevel, setVuLevel] = useState(0);
  const [isAudioSetupOpen, setAudioSetupOpen] = useState(false);

  const [refVol, setRefVol] = useState(referenceEngine.getVolume());
  const [bpm, setBpm] = useState(92);
  const [clickOn, setClickOn] = useState(false);
  const [droneOn, setDroneOn] = useState(false);

  const [looperStatus, setLooperStatus] = useState<LooperStatus>("idle");
  const [loopDuration, setLoopDuration] = useState(0);
  const [showPinPrompt, setShowPinPrompt] = useState(false);
  const [conceptTag, setConceptTag] = useState("");

  // Smooth VU meter polling when audio input is connected
  useEffect(() => {
    const id = window.setInterval(() => {
      setVuLevel(pcmLooper.getInputLevel());
    }, 65);
    return () => window.clearInterval(id);
  }, []);

  const handleLaunchRig = async () => {
    try {
      await invoke("launch_external_rig", { appName: selectedRig });
      setRigStatus(`Focused ${selectedRig}`);
    } catch {
      setRigStatus(`Desktop Tauri mode required to launch ${selectedRig}`);
    }
    setTimeout(() => setRigStatus(null), 3000);
  };

  const handleRecordToggle = useCallback(async () => {
    const cur = pcmLooper.getStatus();
    if (cur === "recording") {
      const next = pcmLooper.stopRecordingAndLoop();
      setLooperStatus(next);
      setLoopDuration(pcmLooper.getLoopDurationSec());
    } else {
      try {
        const next = await pcmLooper.startRecording();
        setLooperStatus(next);
        setInputLabel("Armed");
      } catch {
        setAudioSetupOpen(true);
      }
    }
  }, []);

  const handlePlayPause = useCallback(() => {
    const cur = pcmLooper.getStatus();
    if (cur === "recording") {
      const next = pcmLooper.stopRecordingAndLoop();
      setLooperStatus(next);
      setLoopDuration(pcmLooper.getLoopDurationSec());
    } else if (cur === "playing") {
      setLooperStatus(pcmLooper.stopPlayback());
    } else if (cur === "stopped") {
      setLooperStatus(pcmLooper.startPlayback());
    }
  }, []);

  const handleClear = useCallback(() => {
    setLooperStatus(pcmLooper.clearLoop());
    setLoopDuration(0);
    setShowPinPrompt(false);
  }, []);

  const handleToggleClick = useCallback(() => {
    if (referenceEngine.isMetronomeRunning()) {
      referenceEngine.stopMetronome();
      setClickOn(false);
    } else {
      referenceEngine.startMetronome(bpm);
      setClickOn(true);
    }
  }, [bpm]);

  const handleToggleDrone = useCallback(() => {
    if (referenceEngine.isDronePlaying()) {
      referenceEngine.stopDrone();
      setDroneOn(false);
    } else {
      referenceEngine.startDrone("A");
      setDroneOn(true);
    }
  }, []);

  // Global hands-free keyboard shortcuts (Space, R, Shift+R, M, D)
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
        handlePlayPause();
      } else if (e.key.toLowerCase() === "r" && e.shiftKey) {
        e.preventDefault();
        handleClear();
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        void handleRecordToggle();
      } else if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        handleToggleClick();
      } else if (e.key.toLowerCase() === "d") {
        e.preventDefault();
        handleToggleDrone();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handlePlayPause, handleClear, handleRecordToggle, handleToggleClick, handleToggleDrone]);

  const handleSavePinnedTake = () => {
    if (!selectedSubchapterId) return;
    const ref = getSubchapterById(selectedSubchapterId);
    const wavUrl = pcmLooper.exportLoopAsWavDataUrl();
    addPinnedTake({
      subchapterId: selectedSubchapterId,
      title: ref ? `${ref.subchapter.title} Loop` : "Chord Loop",
      conceptTag: conceptTag.trim() || "Chord progression practice take",
      audioFilePath: wavUrl ?? undefined,
    });
    setConceptTag("");
    setShowPinPrompt(false);
  };

  return (
    <>
      <footer
        className="hardware-grain"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 20px",
          gap: 20,
          borderTop: "1px solid var(--border-etch)",
          background: "rgba(15, 17, 21, 0.82)",
          backdropFilter: "var(--blur-glass)",
          WebkitBackdropFilter: "var(--blur-glass)",
          boxShadow: "var(--shadow-rack)",
          position: "relative",
        }}
      >
        {/* LEFT HALF: External Signal Rig (Companion Mode) + VU + Reference Trim */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span
            className={`studio-led ${
              pcmLooper.isInputConnected() ? "studio-led--green" : "studio-led--amber"
            }`}
          />
          <select
            value={selectedRig}
            onChange={(e) => setSelectedRig(e.target.value)}
            style={{
              background: "var(--bg-chassis)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-etch)",
              borderRadius: 5,
              padding: "5px 8px",
              fontSize: 13,
              fontFamily: "var(--font-display)",
            }}
          >
            {RIG_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleLaunchRig}
            title="Launch or focus external guitar rig on macOS"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "6px 10px",
              borderRadius: 5,
              border: "1px solid var(--border-etch)",
              background: "var(--bg-chassis)",
              color: "var(--text-primary)",
              fontFamily: "var(--font-label)",
              fontSize: 11,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            <ExternalLink size={12} />
            Open Rig
          </button>

          <button
            type="button"
            onClick={() => setAudioSetupOpen(true)}
            title="Configure audio interface / wet-tone loopback input"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "6px 10px",
              borderRadius: 5,
              border: "1px solid var(--border-etch)",
              background: "transparent",
              color: "var(--text-secondary)",
              fontFamily: "var(--font-label)",
              fontSize: 11,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            <Sliders size={12} />
            {inputLabel}
          </button>

          {/* Live Input VU Meter */}
          <div style={{ display: "flex", flexDirection: "column", gap: 3, width: 76 }}>
            <span className="studio-label" style={{ fontSize: 10 }}>
              IN VU
            </span>
            <div
              style={{
                height: 7,
                background: "var(--bg-chassis)",
                border: "1px solid var(--border-etch)",
                borderRadius: 3,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${Math.round(vuLevel * 100)}%`,
                  background:
                    vuLevel > 0.82
                      ? "var(--accent-coral)"
                      : vuLevel > 0.55
                        ? "var(--accent-amber)"
                        : "var(--led-green)",
                  transition: "width 60ms linear",
                }}
              />
            </div>
          </div>

          {/* Reference Audio Trim + Quick Drone */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: 4 }}>
            <Volume2 size={14} color="var(--text-muted)" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={refVol}
              onChange={(e) => {
                const v = Number(e.target.value);
                setRefVol(v);
                referenceEngine.setVolume(v);
              }}
              title="Built-in Reference Synth / Drone / Click Level"
              style={{ width: 64, accentColor: "var(--accent-teal)" }}
            />
            <button
              type="button"
              onClick={handleToggleDrone}
              style={{
                padding: "4px 8px",
                borderRadius: 4,
                border: `1px solid ${droneOn ? "var(--accent-blue)" : "var(--border-etch)"}`,
                background: droneOn ? "rgba(107, 154, 208, 0.2)" : "transparent",
                color: droneOn ? "var(--accent-blue)" : "var(--text-muted)",
                fontFamily: "var(--font-label)",
                fontSize: 11,
                letterSpacing: "0.08em",
                cursor: "pointer",
              }}
            >
              DRONE (D)
            </button>
          </div>

          {rigStatus && (
            <span className="studio-mono" style={{ fontSize: 11, color: "var(--accent-teal)" }}>
              {rigStatus}
            </span>
          )}
        </div>

        {/* RIGHT HALF: 1-Button Hardware PCM Chord Looper */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Metronome BPM + Click */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <input
              type="number"
              min={40}
              max={220}
              value={bpm}
              onChange={(e) => {
                const next = Number(e.target.value) || 92;
                setBpm(next);
                referenceEngine.setBpm(next);
              }}
              className="studio-mono"
              style={{
                width: 54,
                padding: "4px 6px",
                borderRadius: 4,
                border: "1px solid var(--border-etch)",
                background: "var(--bg-chassis)",
                color: "var(--text-primary)",
                fontSize: 12,
                textAlign: "center",
              }}
            />
            <button
              type="button"
              onClick={handleToggleClick}
              style={{
                padding: "5px 8px",
                borderRadius: 4,
                border: `1px solid ${clickOn ? "var(--accent-amber)" : "var(--border-etch)"}`,
                background: clickOn ? "rgba(224, 159, 62, 0.18)" : "transparent",
                color: clickOn ? "var(--accent-amber)" : "var(--text-muted)",
                fontFamily: "var(--font-label)",
                fontSize: 11,
                letterSpacing: "0.08em",
                cursor: "pointer",
              }}
            >
              CLICK (M)
            </button>
          </div>

          {/* 1-Button Record / Loop Pedal */}
          <button
            type="button"
            onClick={() => void handleRecordToggle()}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 12px",
              borderRadius: 6,
              border: `1px solid ${
                looperStatus === "recording" ? "var(--accent-coral)" : "var(--border-etch)"
              }`,
              background:
                looperStatus === "recording"
                  ? "rgba(217, 93, 57, 0.25)"
                  : "var(--bg-chassis)",
              color:
                looperStatus === "recording"
                  ? "var(--accent-coral)"
                  : "var(--text-primary)",
              fontFamily: "var(--font-label)",
              fontSize: 12,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            <Circle
              size={12}
              fill={looperStatus === "recording" ? "var(--accent-coral)" : "none"}
            />
            {looperStatus === "recording" ? "LOOP (R)" : "REC (R)"}
          </button>

          <button
            type="button"
            disabled={looperStatus === "idle"}
            onClick={handlePlayPause}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "7px 10px",
              borderRadius: 6,
              border: `1px solid ${
                looperStatus === "playing" ? "var(--led-green)" : "var(--border-etch)"
              }`,
              background: "var(--bg-chassis)",
              color:
                looperStatus === "idle"
                  ? "var(--text-muted)"
                  : looperStatus === "playing"
                    ? "var(--led-green)"
                    : "var(--text-primary)",
              fontFamily: "var(--font-label)",
              fontSize: 12,
              letterSpacing: "0.08em",
              cursor: looperStatus === "idle" ? "not-allowed" : "pointer",
            }}
          >
            {looperStatus === "playing" ? <Square size={12} /> : <Play size={12} />}
            {loopDuration > 0 ? `${loopDuration.toFixed(1)}s` : "SPACE"}
          </button>

          <button
            type="button"
            disabled={looperStatus === "idle"}
            onClick={handleClear}
            title="Clear current loop (Shift+R)"
            style={{
              padding: "7px 8px",
              borderRadius: 6,
              border: "1px solid var(--border-etch)",
              background: "transparent",
              color: looperStatus === "idle" ? "var(--text-muted)" : "var(--text-secondary)",
              cursor: looperStatus === "idle" ? "not-allowed" : "pointer",
            }}
          >
            <Trash2 size={13} />
          </button>

          <button
            type="button"
            disabled={looperStatus === "idle" || looperStatus === "recording"}
            onClick={() => setShowPinPrompt((v) => !v)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "7px 11px",
              borderRadius: 6,
              border: "none",
              background:
                looperStatus === "playing" || looperStatus === "stopped"
                  ? "var(--accent-teal)"
                  : "var(--border-etch)",
              color: "var(--bg-chassis)",
              fontFamily: "var(--font-label)",
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              cursor:
                looperStatus === "playing" || looperStatus === "stopped"
                  ? "pointer"
                  : "not-allowed",
            }}
          >
            <Pin size={12} />
            Pin Take
          </button>
        </div>

        {/* Inline Reflection Popover for Pinning to Song Vault */}
        {showPinPrompt && (
          <div
            className="faceplate-card"
            style={{
              position: "absolute",
              right: 20,
              bottom: 84,
              width: 360,
              padding: 16,
              zIndex: 80,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div className="studio-label" style={{ color: "var(--text-on-cream)" }}>
              PIN TO SONG VAULT · WHAT CONCEPT DID YOU USE?
            </div>
            <input
              value={conceptTag}
              onChange={(e) => setConceptTag(e.target.value)}
              placeholder='e.g. "Open Triad 1st Inv. + Pedal A"'
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSavePinnedTake();
              }}
              style={{
                padding: "8px 10px",
                borderRadius: 5,
                border: "1px solid var(--border-etch-light)",
                fontSize: 14,
                fontFamily: "var(--font-display)",
              }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                type="button"
                onClick={() => setShowPinPrompt(false)}
                style={{
                  padding: "6px 10px",
                  borderRadius: 4,
                  border: "1px solid var(--border-etch-light)",
                  background: "transparent",
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePinnedTake}
                style={{
                  padding: "6px 12px",
                  borderRadius: 4,
                  border: "none",
                  background: "var(--bg-chassis)",
                  color: "var(--text-primary)",
                  fontFamily: "var(--font-label)",
                  fontSize: 12,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  cursor: "pointer",
                }}
              >
                Save &amp; Mark Applied
              </button>
            </div>
          </div>
        )}
      </footer>

      <AudioSetupModal
        isOpen={isAudioSetupOpen}
        onClose={() => setAudioSetupOpen(false)}
        onInputConnected={(lbl) => setInputLabel(lbl.slice(0, 16))}
      />
    </>
  );
}
