import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { pitchClassToIndex } from "../music/theoryEngine";
import type { PitchClass } from "../music/theoryEngine";
import type {
  InputChannelMode,
  MetronomeSoundId,
} from "../store/useStudioStore";
import type { TimeSignatureId } from "../types/lesson";
import { referenceEngine } from "./referenceEngine";
import { pcmLooper } from "./pcmLooperEngine";

export interface CoreAudioDeviceInfo {
  uid: string;
  name: string;
  channels: number;
  isDefault: boolean;
}

export interface InstalledRigPlugin {
  id: string;
  name: string;
  manufacturer: string;
}

export interface HostEngineState {
  running: boolean;
  hasInput: boolean;
  sampleRate: number;
  inputUID: string;
  outputUID: string;
  rigId: string;
  rigName: string;
  error: string | null;
  latencyMs: number;
}

export type LooperPhase =
  | "idle"
  | "armed"
  | "countin"
  | "recording"
  | "playing"
  | "stopped";

export interface HostStatusTelemetry {
  inDb: number;
  outDb: number;
  phase: LooperPhase;
  beat: number;
  countInBeat: number;
  position: number;
  loopBars: number;
  targetBars: number;
  metronome: boolean;
  running: boolean;
}

export interface TunerReading {
  freq: number;
  midi?: number;
  note?: PitchClass;
  octave?: number;
  cents?: number;
  clarity?: number;
}

export interface PdfRenderResult {
  path: string;
  dataUrl: string;
  page: number;
  pageCount: number;
  label: string;
  width: number;
  height: number;
}

export function beatsForTimeSignature(ts: TimeSignatureId): number {
  switch (ts) {
    case "3/4":
      return 3;
    case "6/8":
      return 6;
    case "5/4":
      return 5;
    default:
      return 4;
  }
}

export function dbToMeterRatio(db: number): number {
  if (db <= -60) return 0;
  if (db >= 0) return 1;
  return (db + 60) / 60;
}

function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    ("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
  );
}

class StudioHostClient {
  private initialized = false;
  private nativeAvailable = false;

  private inputs: CoreAudioDeviceInfo[] = [];
  private outputs: CoreAudioDeviceInfo[] = [];
  private rigs: InstalledRigPlugin[] = [];
  private engineState: HostEngineState | null = null;
  private rigWindowVisible = false;

  private latestStatus: HostStatusTelemetry = {
    inDb: -100,
    outDb: -100,
    phase: "idle",
    beat: -1,
    countInBeat: -1,
    position: 0,
    loopBars: 0,
    targetBars: 0,
    metronome: false,
    running: false,
  };
  private latestTuner: TunerReading = { freq: 0 };

  private statusListeners = new Set<(s: HostStatusTelemetry) => void>();
  private tunerListeners = new Set<(t: TunerReading) => void>();
  private catalogListeners = new Set<() => void>();
  private rigWinListeners = new Set<(visible: boolean) => void>();

  // Browser Web-Audio fallback state when outside Tauri desktop runtime
  private fallbackTimer: number | null = null;

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    if (isTauriRuntime()) {
      try {
        await listen<Record<string, unknown>>("studio-host-event", (ev) => {
          const msg = ev.payload;
          if (!msg || typeof msg !== "object") return;
          const t = msg.type;
          if (t === "status") {
            this.latestStatus = {
              inDb: Number(msg.inDb ?? -100),
              outDb: Number(msg.outDb ?? -100),
              phase: (msg.phase as LooperPhase) ?? "idle",
              beat: Number(msg.beat ?? -1),
              countInBeat: Number(msg.countInBeat ?? -1),
              position: Number(msg.position ?? 0),
              loopBars: Number(msg.loopBars ?? 0),
              targetBars: Number(msg.targetBars ?? 0),
              metronome: Boolean(msg.metronome),
              running: Boolean(msg.running),
            };
            this.statusListeners.forEach((fn) => fn(this.latestStatus));
          } else if (t === "tuner") {
            this.latestTuner = {
              freq: Number(msg.freq ?? 0),
              midi: msg.midi !== undefined ? Number(msg.midi) : undefined,
              note: msg.note as PitchClass | undefined,
              octave: msg.octave !== undefined ? Number(msg.octave) : undefined,
              cents: msg.cents !== undefined ? Number(msg.cents) : undefined,
              clarity:
                msg.clarity !== undefined ? Number(msg.clarity) : undefined,
            };
            this.tunerListeners.forEach((fn) => fn(this.latestTuner));
          } else if (t === "rig_window") {
            this.rigWindowVisible = Boolean(msg.visible);
            this.rigWinListeners.forEach((fn) => fn(this.rigWindowVisible));
          }
        });

        await this.refreshCatalog();
        this.nativeAvailable = true;
        return;
      } catch {
        this.nativeAvailable = false;
      }
    }

    // Fallback telemetry loop for plain browser preview
    this.startBrowserFallbackTelemetry();
  }

  private async cmd<T = Record<string, unknown>>(
    payload: Record<string, unknown>,
  ): Promise<T> {
    return invoke<T>("studio_host_cmd", { payload });
  }

  isNative(): boolean {
    return this.nativeAvailable;
  }

  getInputs(): CoreAudioDeviceInfo[] {
    return this.inputs;
  }

  getOutputs(): CoreAudioDeviceInfo[] {
    return this.outputs;
  }

  getRigs(): InstalledRigPlugin[] {
    return this.rigs;
  }

  getEngineState(): HostEngineState | null {
    return this.engineState;
  }

  getLatestStatus(): HostStatusTelemetry {
    return this.latestStatus;
  }

  getLatestTuner(): TunerReading {
    return this.latestTuner;
  }

  isRigWindowVisible(): boolean {
    return this.rigWindowVisible;
  }

  subscribeStatus(fn: (s: HostStatusTelemetry) => void): () => void {
    this.statusListeners.add(fn);
    fn(this.latestStatus);
    return () => this.statusListeners.delete(fn);
  }

  subscribeTuner(fn: (t: TunerReading) => void): () => void {
    this.tunerListeners.add(fn);
    fn(this.latestTuner);
    return () => this.tunerListeners.delete(fn);
  }

  subscribeCatalog(fn: () => void): () => void {
    this.catalogListeners.add(fn);
    return () => this.catalogListeners.delete(fn);
  }

  subscribeRigWindow(fn: (visible: boolean) => void): () => void {
    this.rigWinListeners.add(fn);
    fn(this.rigWindowVisible);
    return () => this.rigWinListeners.delete(fn);
  }

  async refreshCatalog(): Promise<void> {
    if (!isTauriRuntime()) {
      const webDevs = await pcmLooper.listInputDevices();
      this.inputs = webDevs.map((d, idx) => ({
        uid: d.deviceId,
        name: d.label,
        channels: 2,
        isDefault: idx === 0,
      }));
      this.outputs = [
        {
          uid: "default",
          name: "System Default Output",
          channels: 2,
          isDefault: true,
        },
      ];
      this.catalogListeners.forEach((fn) => fn());
      return;
    }

    const res = await this.cmd<{
      devices: {
        inputs: CoreAudioDeviceInfo[];
        outputs: CoreAudioDeviceInfo[];
      };
      rigs: InstalledRigPlugin[];
      state: HostEngineState;
    }>({ cmd: "hello" });

    this.inputs = res.devices?.inputs ?? [];
    this.outputs = res.devices?.outputs ?? [];
    this.rigs = res.rigs ?? [];
    this.engineState = res.state ?? null;
    this.nativeAvailable = true;
    this.catalogListeners.forEach((fn) => fn());
  }

  async configureIo(opts: {
    inputUID?: string;
    outputUID?: string;
    channel?: InputChannelMode;
    gainDb?: number;
    monitor?: boolean;
  }): Promise<void> {
    if (this.nativeAvailable) {
      this.engineState = await this.cmd<HostEngineState>({
        cmd: "set_io",
        ...opts,
      });
      this.catalogListeners.forEach((fn) => fn());
    } else if (opts.inputUID) {
      await pcmLooper.connectInput(
        opts.inputUID === "default" ? undefined : opts.inputUID,
      );
    }
  }

  async setChannel(channel: InputChannelMode): Promise<void> {
    if (this.nativeAvailable) {
      await this.cmd({ cmd: "set_channel", channel });
    }
  }

  async setGainDb(gainDb: number): Promise<void> {
    if (this.nativeAvailable) {
      await this.cmd({ cmd: "set_gain", gainDb });
    }
  }

  async setMonitor(monitor: boolean): Promise<void> {
    if (this.nativeAvailable) {
      await this.cmd({ cmd: "set_monitor", monitor });
    }
  }

  async loadRig(rigId: string): Promise<void> {
    if (this.nativeAvailable) {
      this.engineState = await this.cmd<HostEngineState>({
        cmd: "load_rig",
        rigId,
      });
      this.rigWindowVisible = rigId !== "none";
      this.rigWinListeners.forEach((fn) => fn(this.rigWindowVisible));
      this.catalogListeners.forEach((fn) => fn());
    }
  }

  async showRigWindow(): Promise<void> {
    if (this.nativeAvailable) {
      await this.cmd({ cmd: "show_rig" });
    }
  }

  async hideRigWindow(): Promise<void> {
    if (this.nativeAvailable) {
      await this.cmd({ cmd: "hide_rig" });
    }
  }

  async setMetronome(opts: {
    enabled?: boolean;
    bpm?: number;
    timeSignature?: TimeSignatureId;
    sound?: MetronomeSoundId;
    volume?: number;
  }): Promise<void> {
    const beatsPerBar = opts.timeSignature
      ? beatsForTimeSignature(opts.timeSignature)
      : undefined;

    if (this.nativeAvailable) {
      await this.cmd({
        cmd: "metronome",
        enabled: opts.enabled,
        bpm: opts.bpm,
        beatsPerBar,
        sound: opts.sound,
        volume: opts.volume,
      });
    } else {
      if (opts.bpm !== undefined) referenceEngine.setBpm(opts.bpm);
      if (opts.sound !== undefined) referenceEngine.setClickSound(opts.sound);
      if (opts.volume !== undefined) referenceEngine.setClickVolume(opts.volume);
      if (beatsPerBar !== undefined)
        referenceEngine.setBeatsPerBar(beatsPerBar);
      if (opts.enabled !== undefined) {
        if (opts.enabled) referenceEngine.startMetronome(opts.bpm);
        else referenceEngine.stopMetronome();
      }
    }
  }

  async setDrone(enabled: boolean, root: PitchClass): Promise<void> {
    const midi = 48 + pitchClassToIndex(root);
    if (this.nativeAvailable) {
      await this.cmd({ cmd: "drone", enabled, midi });
    } else {
      if (enabled) referenceEngine.startDrone(root);
      else referenceEngine.stopDrone();
    }
  }

  async setTunerEnabled(enabled: boolean): Promise<void> {
    if (this.nativeAvailable) {
      await this.cmd({ cmd: "tuner", enabled });
    }
  }

  async looperRecord(turns: number): Promise<void> {
    if (this.nativeAvailable) {
      await this.cmd({ cmd: "looper_record", turns });
    } else {
      if (pcmLooper.getStatus() === "recording") {
        pcmLooper.stopRecordingAndLoop();
      } else {
        await pcmLooper.startRecording();
      }
    }
  }

  async looperSpace(): Promise<void> {
    if (this.nativeAvailable) {
      await this.cmd({ cmd: "looper_space" });
    } else {
      const st = pcmLooper.getStatus();
      if (st === "recording") pcmLooper.stopRecordingAndLoop();
      else if (st === "playing") pcmLooper.stopPlayback();
      else if (st === "stopped") pcmLooper.startPlayback();
    }
  }

  async looperClear(): Promise<void> {
    if (this.nativeAvailable) {
      await this.cmd({ cmd: "looper_clear" });
    } else {
      pcmLooper.clearLoop();
    }
  }

  async looperExportWav(): Promise<{ path?: string; dataUrl: string } | null> {
    if (this.nativeAvailable) {
      try {
        const res = await this.cmd<{ path: string; dataUrl: string }>({
          cmd: "looper_export",
        });
        return res;
      } catch {
        return null;
      }
    } else {
      const dataUrl = pcmLooper.exportLoopAsWavDataUrl();
      return dataUrl ? { dataUrl } : null;
    }
  }

  async renderPdfPage(opts: {
    path: string;
    page: number;
    width?: number;
    cropBox?: [number, number, number, number];
  }): Promise<PdfRenderResult | null> {
    if (!isTauriRuntime()) return null;
    try {
      return await this.cmd<PdfRenderResult>({
        cmd: "render_pdf",
        path: opts.path,
        page: opts.page,
        width: opts.width ?? 1300,
        cropBox: opts.cropBox,
      });
    } catch {
      return null;
    }
  }

  async listEpubChapters(path: string): Promise<string[]> {
    if (!isTauriRuntime()) return [];
    try {
      return await this.cmd<string[]>({ cmd: "epub_chapters", path });
    } catch {
      return [];
    }
  }

  async readEpubChapter(path: string, entry: string): Promise<string> {
    if (!isTauriRuntime()) return "";
    try {
      const res = await this.cmd<{ text: string }>({
        cmd: "epub_read",
        path,
        entry,
      });
      return res.text ?? "";
    } catch {
      return "";
    }
  }

  private startBrowserFallbackTelemetry() {
    if (this.fallbackTimer !== null) return;
    this.fallbackTimer = window.setInterval(() => {
      const lvl = pcmLooper.getInputLevel();
      const inDb = lvl <= 0.001 ? -100 : 20 * Math.log10(lvl);
      const st = pcmLooper.getStatus();
      this.latestStatus = {
        inDb,
        outDb: st === "playing" ? -14 : inDb,
        phase: st,
        beat: -1,
        countInBeat: -1,
        position: 0,
        loopBars: pcmLooper.getLoopDurationSec() > 0 ? 2 : 0,
        targetBars: 0,
        metronome: referenceEngine.isMetronomeRunning(),
        running: true,
      };
      this.statusListeners.forEach((fn) => fn(this.latestStatus));
    }, 70);
  }
}

export const studioHost = new StudioHostClient();
