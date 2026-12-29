import { useEffect, useState } from "react";
import { Mic, Sliders, X } from "lucide-react";
import { pcmLooper } from "../audio/pcmLooperEngine";
import type { AudioInputDevice } from "../audio/pcmLooperEngine";

interface AudioSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInputConnected: (label: string) => void;
}

export function AudioSetupModal({
  isOpen,
  onClose,
  onInputConnected,
}: AudioSetupModalProps) {
  const [devices, setDevices] = useState<AudioInputDevice[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    void (async () => {
      try {
        // Trigger permission check if labels are blank
        const list = await pcmLooper.listInputDevices();
        setDevices(list);
        const current = pcmLooper.getSelectedDeviceId();
        if (current) {
          setSelectedId(current);
        } else {
          const loopback = list.find((d) => d.isLikelyLoopback);
          setSelectedId(loopback?.deviceId ?? list[0]?.deviceId ?? "");
        }
      } catch (err) {
        setError(String(err));
      }
    })();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleConnect = async () => {
    setConnecting(true);
    setError(null);
    try {
      await pcmLooper.connectInput(selectedId || undefined);
      const updated = await pcmLooper.listInputDevices();
      setDevices(updated);
      const picked = updated.find((d) => d.deviceId === selectedId) ?? updated[0];
      onInputConnected(picked?.label ?? "Default Input");
      onClose();
    } catch (err) {
      setError(`Could not open audio input: ${String(err)}`);
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 110,
        background: "rgba(12, 14, 16, 0.72)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="faceplate-card"
        style={{ width: 540, padding: 24, display: "flex", flexDirection: "column", gap: 16 }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Sliders size={18} color="var(--accent-teal)" />
            <span className="studio-label" style={{ color: "var(--text-on-cream)" }}>
              STUDIO AUDIO &amp; WET-TONE LOOPBACK SETUP
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ background: "transparent", border: "none", cursor: "pointer" }}
          >
            <X size={18} color="var(--text-on-cream-muted)" />
          </button>
        </div>

        <p style={{ margin: 0, fontSize: 14, color: "var(--text-on-cream-muted)" }}>
          To capture your processed <strong>Archetype: Cory Wong</strong> or{" "}
          <strong>UA Console</strong> tone inside the 1-button chord looper (instead of dry DI),
          select a loopback/virtual channel such as <strong>UA Console Virtual 1–2</strong> or{" "}
          <strong>BlackHole 2ch</strong>.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label className="studio-label" style={{ color: "var(--text-on-cream-muted)" }}>
            macOS Audio Input Device
          </label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            style={{
              padding: "10px 12px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border-etch-light)",
              background: "#fff",
              color: "var(--text-on-cream)",
              fontSize: 14,
              fontFamily: "var(--font-display)",
            }}
          >
            {devices.length === 0 && <option value="">System Default Input</option>}
            {devices.map((d) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label} {d.isLikelyLoopback ? "★ (Loopback / Interface)" : ""}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div style={{ fontSize: 13, color: "var(--accent-coral)" }}>{error}</div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "8px 14px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border-etch-light)",
              background: "transparent",
              color: "var(--text-on-cream)",
              cursor: "pointer",
            }}
          >
            Skip for Now
          </button>
          <button
            type="button"
            disabled={connecting}
            onClick={handleConnect}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 16px",
              borderRadius: "var(--radius-sm)",
              border: "none",
              background: "var(--bg-chassis)",
              color: "var(--text-primary)",
              fontFamily: "var(--font-label)",
              fontSize: 13,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            <Mic size={14} />
            {connecting ? "Connecting..." : "Arm Input"}
          </button>
        </div>
      </div>
    </div>
  );
}
