import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Headphones,
  Moon,
  RefreshCw,
  Sliders,
  Sun,
  X,
} from "lucide-react";
import {
  dbToMeterRatio,
  studioHost,
} from "../audio/studioHostClient";
import type {
  CoreAudioDeviceInfo,
  HostStatusTelemetry,
} from "../audio/studioHostClient";
import { useStudioStore } from "../store/useStudioStore";
import type { InputChannelMode } from "../store/useStudioStore";

export function SettingsModal() {
  const {
    isSettingsOpen,
    setSettingsOpen,
    themeMode,
    setThemeMode,
    backdropBlurPx,
    setBackdropBlurPx,
    backdropDim,
    setBackdropDim,
    customBackdropUrl,
    setCustomBackdropUrl,
    fretCount,
    setFretCount,
    inputDeviceId,
    setInputDeviceId,
    outputDeviceId,
    setOutputDeviceId,
    inputChannel,
    setInputChannel,
    inputGainDb,
    setInputGainDb,
    directMonitorEnabled,
    setDirectMonitorEnabled,
  } = useStudioStore();

  const [tab, setTab] = useState<"audio" | "appearance">("audio");
  const [inputs, setInputs] = useState<CoreAudioDeviceInfo[]>([]);
  const [outputs, setOutputs] = useState<CoreAudioDeviceInfo[]>([]);
  const [status, setStatus] = useState<HostStatusTelemetry>(
    studioHost.getLatestStatus(),
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isSettingsOpen) return;
    void studioHost.init().then(() => {
      setInputs(studioHost.getInputs());
      setOutputs(studioHost.getOutputs());
    });
    const unsubCat = studioHost.subscribeCatalog(() => {
      setInputs(studioHost.getInputs());
      setOutputs(studioHost.getOutputs());
    });
    const unsubStat = studioHost.subscribeStatus(setStatus);
    return () => {
      unsubCat();
      unsubStat();
    };
  }, [isSettingsOpen]);

  if (!isSettingsOpen) return null;

  const handleInputChange = async (uid: string) => {
    setInputDeviceId(uid);
    await studioHost.configureIo({
      inputUID: uid,
      outputUID: outputDeviceId,
      channel: inputChannel,
      gainDb: inputGainDb,
      monitor: directMonitorEnabled,
    });
  };

  const handleOutputChange = async (uid: string) => {
    setOutputDeviceId(uid);
    await studioHost.configureIo({
      inputUID: inputDeviceId,
      outputUID: uid,
      channel: inputChannel,
      gainDb: inputGainDb,
      monitor: directMonitorEnabled,
    });
  };

  const handleChannelChange = async (ch: InputChannelMode) => {
    setInputChannel(ch);
    await studioHost.setChannel(ch);
  };

  const handleGainChange = async (db: number) => {
    setInputGainDb(db);
    await studioHost.setGainDb(db);
  };

  const handleMonitorChange = async (enabled: boolean) => {
    setDirectMonitorEnabled(enabled);
    await studioHost.setMonitor(enabled);
  };

  const handlePhotoUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCustomBackdropUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const inRatio = dbToMeterRatio(status.inDb);
  const outRatio = dbToMeterRatio(status.outDb);

  return createPortal(
    <div
      onClick={() => setSettingsOpen(false)}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9600,
        background: "var(--bg-modal-backdrop)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="portal-popover"
        style={{
          width: 660,
          maxHeight: "86vh",
          overflowY: "auto",
          borderRadius: "var(--radius-lg)",
          padding: 24,
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div
              className="studio-label"
              style={{ color: "var(--accent-amber)" }}
            >
              STUDIO PREFERENCES
            </div>
            <div style={{ fontSize: 20, fontWeight: 600 }}>
              Audio I/O, Focusrite Routing &amp; Appearance
            </div>
          </div>
          <button
            type="button"
            className="studio-btn"
            onClick={() => setSettingsOpen(false)}
            style={{ padding: "6px 10px" }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Section Tabs */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 6,
            padding: 4,
            borderRadius: 8,
            background: "var(--bg-control)",
            border: "1px solid var(--border-etch)",
          }}
        >
          <button
            type="button"
            onClick={() => setTab("audio")}
            className={`studio-btn ${tab === "audio" ? "studio-btn--primary" : ""}`}
            style={{ border: tab === "audio" ? undefined : "none" }}
          >
            <Headphones size={14} />
            Audio Interface &amp; Signal Routing
          </button>
          <button
            type="button"
            onClick={() => setTab("appearance")}
            className={`studio-btn ${tab === "appearance" ? "studio-btn--primary" : ""}`}
            style={{ border: tab === "appearance" ? undefined : "none" }}
          >
            <Sliders size={14} />
            Theme, Room &amp; Layout
          </button>
        </div>

        {tab === "audio" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Input & Output Device Selectors */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 14,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <label className="studio-label">
                    GUITAR INPUT DEVICE (SCARLETT)
                  </label>
                  <button
                    type="button"
                    onClick={() => void studioHost.refreshCatalog()}
                    className="studio-btn"
                    style={{ padding: "2px 7px", fontSize: 11 }}
                    title="Rescan connected USB audio interfaces"
                  >
                    <RefreshCw size={11} />
                    Rescan
                  </button>
                </div>
                <select
                  value={inputDeviceId}
                  onChange={(e) => void handleInputChange(e.target.value)}
                  className="studio-select"
                >
                  <option value="default">
                    Auto (Prefer Focusrite Scarlett / Default)
                  </option>
                  {inputs.map((dev) => (
                    <option key={dev.uid} value={dev.uid}>
                      {dev.name} ({dev.channels} ch)
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label className="studio-label">STUDIO OUTPUT DEVICE</label>
                <select
                  value={outputDeviceId}
                  onChange={(e) => void handleOutputChange(e.target.value)}
                  className="studio-select"
                >
                  <option value="default">
                    Auto (Prefer Focusrite Scarlett / Default)
                  </option>
                  {outputs.map((dev) => (
                    <option key={dev.uid} value={dev.uid}>
                      {dev.name} ({dev.channels} ch)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Focusrite Channel Selector: Ch 1 (Left) vs Ch 2 (Right) vs Stereo */}
            <div
              className="glass-panel"
              style={{
                padding: 16,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div className="studio-label" style={{ color: "var(--accent-teal)" }}>
                FOCUSRITE INPUT CHANNEL (CENTERED MONO → STEREO ROUTING)
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: 8,
                }}
              >
                {(
                  [
                    {
                      id: "ch1",
                      title: "Channel 1 (Left)",
                      sub: "Scarlett Input 1 → Centered L+R",
                    },
                    {
                      id: "ch2",
                      title: "Channel 2 (Right)",
                      sub: "Scarlett Input 2 → Centered L+R",
                    },
                    {
                      id: "stereo",
                      title: "Channels 1 + 2",
                      sub: "Dual-Input Summed",
                    },
                  ] as const
                ).map((opt) => {
                  const active = inputChannel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => void handleChannelChange(opt.id)}
                      className={`studio-btn ${active ? "studio-btn--primary" : ""}`}
                      style={{
                        flexDirection: "column",
                        alignItems: "flex-start",
                        padding: "10px 12px",
                        gap: 3,
                      }}
                    >
                      <span style={{ fontWeight: 600, fontSize: 13 }}>
                        {opt.title}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          color: "var(--text-muted)",
                          fontWeight: 400,
                        }}
                      >
                        {opt.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Guitar Input Gain Trim + Direct Monitoring */}
            <div
              className="glass-panel"
              style={{
                padding: 16,
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span className="studio-label">
                    GUITAR INPUT GAIN / VOLUME TRIM
                  </span>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span className="studio-mono" style={{ fontSize: 13 }}>
                      {inputGainDb > 0 ? `+${inputGainDb.toFixed(1)}` : inputGainDb.toFixed(1)} dB
                    </span>
                    {inputGainDb !== 0 && (
                      <button
                        type="button"
                        className="studio-btn"
                        style={{ padding: "2px 7px", fontSize: 11 }}
                        onClick={() => void handleGainChange(0)}
                      >
                        0 dB Unity
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="range"
                  min={-24}
                  max={18}
                  step={0.5}
                  value={inputGainDb}
                  onChange={(e) => void handleGainChange(Number(e.target.value))}
                  style={{ accentColor: "var(--accent-amber)" }}
                />
              </div>

              {/* Live Healthy Signal Calibration Meters */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 12,
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 11.5,
                      marginBottom: 4,
                    }}
                    className="studio-mono"
                  >
                    <span>INPUT SIGNAL (HEALTHY: -24 to -6 dB)</span>
                    <span>
                      {status.inDb <= -90 ? "-∞" : `${status.inDb.toFixed(1)} dB`}
                    </span>
                  </div>
                  <div
                    style={{
                      height: 9,
                      borderRadius: 4,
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

                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 11.5,
                      marginBottom: 4,
                    }}
                    className="studio-mono"
                  >
                    <span>MASTER OUTPUT SIGNAL</span>
                    <span>
                      {status.outDb <= -90 ? "-∞" : `${status.outDb.toFixed(1)} dB`}
                    </span>
                  </div>
                  <div
                    style={{
                      height: 9,
                      borderRadius: 4,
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

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: 13.5,
                  cursor: "pointer",
                }}
              >
                <span>
                  Live Guitar Monitoring (Direct Line when Rig is{" "}
                  <strong>None</strong>, or processed Rig output)
                </span>
                <input
                  type="checkbox"
                  checked={directMonitorEnabled}
                  onChange={(e) => void handleMonitorChange(e.target.checked)}
                  style={{ accentColor: "var(--accent-amber)", width: 16, height: 16 }}
                />
              </label>
            </div>
          </div>
        ) : (
          /* Appearance & Layout Tab */
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div
              className="glass-panel"
              style={{
                padding: 16,
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div className="studio-label">STUDIO THEME MODE</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setThemeMode("dark")}
                  className={`studio-btn ${themeMode === "dark" ? "studio-btn--primary" : ""}`}
                  style={{ padding: "10px 14px" }}
                >
                  <Moon size={15} />
                  Dark Studio (Analog Brick Room)
                </button>
                <button
                  type="button"
                  onClick={() => setThemeMode("light")}
                  className={`studio-btn ${themeMode === "light" ? "studio-btn--primary" : ""}`}
                  style={{ padding: "10px 14px" }}
                >
                  <Sun size={15} />
                  Light Studio (Sunlit Live Room)
                </button>
              </div>
            </div>

            <div
              className="glass-panel"
              style={{
                padding: 16,
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div className="studio-label">BACKDROP AMBIENCE &amp; FRETBOARD LAYOUT</div>

              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                  <span>Backdrop Depth Blur</span>
                  <span className="studio-mono">{backdropBlurPx}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={28}
                  value={backdropBlurPx}
                  onChange={(e) => setBackdropBlurPx(Number(e.target.value))}
                  style={{ accentColor: "var(--accent-amber)" }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                  <span>Backdrop Dimmer</span>
                  <span className="studio-mono">{Math.round(backdropDim * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.12}
                  max={0.88}
                  step={0.02}
                  value={backdropDim}
                  onChange={(e) => setBackdropDim(Number(e.target.value))}
                  style={{ accentColor: "var(--accent-amber)" }}
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 6 }}>
                <span style={{ fontSize: 13.5 }}>Default Fretboard Span</span>
                <div style={{ display: "flex", gap: 6 }}>
                  {([15, 22] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setFretCount(cnt)}
                      className={`studio-btn studio-mono ${fretCount === cnt ? "studio-btn--primary" : ""}`}
                    >
                      {cnt} Frets
                    </button>
                  ))}
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
              />
              <div style={{ display: "flex", gap: 8, paddingTop: 4 }}>
                <button
                  type="button"
                  className="studio-btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Upload Custom Backdrop Photo
                </button>
                {customBackdropUrl && (
                  <button
                    type="button"
                    className="studio-btn"
                    onClick={() => setCustomBackdropUrl(null)}
                  >
                    Reset to Default Studio Photo
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
