export type LooperStatus = "idle" | "recording" | "playing" | "stopped";

export interface AudioInputDevice {
  deviceId: string;
  label: string;
  isLikelyLoopback: boolean;
}

/**
 * Hardware-grade 1-button PCM Chord Looper using raw Float32Array capture
 * with an automatic 5ms crossfade at loop boundaries (zero MediaRecorder WebM seam lag).
 */
class PcmLooperEngine {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private processor: ScriptProcessorNode | null = null;

  private chunks: Float32Array[] = [];
  private isCapturing = false;
  private loopBuffer: AudioBuffer | null = null;
  private playbackSource: AudioBufferSourceNode | null = null;
  private playbackGain: GainNode | null = null;

  private status: LooperStatus = "idle";
  private selectedDeviceId: string | null = null;
  private vuData: Float32Array<ArrayBuffer> = new Float32Array(new ArrayBuffer(256 * 4));

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.playbackGain = this.ctx.createGain();
      this.playbackGain.gain.value = 0.85;
      this.playbackGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  async listInputDevices(): Promise<AudioInputDevice[]> {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter((d) => d.kind === "audioinput")
      .map((d, i) => {
        const label = d.label || `Audio Input ${i + 1}`;
        const lower = label.toLowerCase();
        const isLikelyLoopback =
          lower.includes("blackhole") ||
          lower.includes("virtual") ||
          lower.includes("loopback") ||
          lower.includes("apollo") ||
          lower.includes("universal audio");
        return { deviceId: d.deviceId, label, isLikelyLoopback };
      });
  }

  async connectInput(deviceId?: string): Promise<void> {
    const ctx = this.ensureContext();
    this.disconnectInput();

    const constraints: MediaStreamConstraints = {
      audio: {
        deviceId: deviceId ? { exact: deviceId } : undefined,
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    };

    this.stream = await navigator.mediaDevices.getUserMedia(constraints);
    this.selectedDeviceId = deviceId ?? null;
    this.sourceNode = ctx.createMediaStreamSource(this.stream);

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.vuData = new Float32Array(new ArrayBuffer(this.analyser.fftSize * 4));

    // Raw PCM capture node (muted output so we never double-monitor dry/wet guitar)
    this.processor = ctx.createScriptProcessor(2048, 1, 1);
    this.processor.onaudioprocess = (ev) => {
      if (!this.isCapturing) return;
      const input = ev.inputBuffer.getChannelData(0);
      this.chunks.push(new Float32Array(input));
    };

    const silentSink = ctx.createGain();
    silentSink.gain.value = 0;

    this.sourceNode.connect(this.analyser);
    this.sourceNode.connect(this.processor);
    this.processor.connect(silentSink);
    silentSink.connect(ctx.destination);
  }

  disconnectInput() {
    this.isCapturing = false;
    try {
      this.processor?.disconnect();
      this.analyser?.disconnect();
      this.sourceNode?.disconnect();
    } catch {
      // ignore
    }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.sourceNode = null;
    this.analyser = null;
    this.processor = null;
  }

  isInputConnected(): boolean {
    return this.stream !== null;
  }

  getSelectedDeviceId(): string | null {
    return this.selectedDeviceId;
  }

  /** Returns normalized RMS input level 0..1 for the live VU meter */
  getInputLevel(): number {
    if (!this.analyser) return 0;
    this.analyser.getFloatTimeDomainData(this.vuData);
    let sum = 0;
    for (let i = 0; i < this.vuData.length; i++) {
      sum += this.vuData[i] * this.vuData[i];
    }
    const rms = Math.sqrt(sum / this.vuData.length);
    return Math.min(1, rms * 3.8);
  }

  /** Starts recording raw PCM chunks */
  async startRecording(): Promise<LooperStatus> {
    if (!this.isInputConnected()) {
      await this.connectInput(this.selectedDeviceId ?? undefined);
    }
    this.stopPlayback();
    this.chunks = [];
    this.isCapturing = true;
    this.status = "recording";
    return this.status;
  }

  /** Closes recording, applies 5ms boundary crossfade, and immediately starts looping */
  stopRecordingAndLoop(): LooperStatus {
    this.isCapturing = false;
    const ctx = this.ensureContext();
    const totalSamples = this.chunks.reduce((acc, c) => acc + c.length, 0);

    if (totalSamples < ctx.sampleRate * 0.25) {
      this.status = this.loopBuffer ? "stopped" : "idle";
      return this.status;
    }

    const merged = new Float32Array(totalSamples);
    let offset = 0;
    for (const chunk of this.chunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }

    // Apply automatic 5ms crossfade at loop seam to eliminate boundary clicks
    const fadeSamples = Math.min(
      Math.floor(ctx.sampleRate * 0.005),
      Math.floor(totalSamples / 6),
    );
    const trimmedLen = totalSamples - fadeSamples;
    const seamless = new Float32Array(trimmedLen);
    seamless.set(merged.subarray(0, trimmedLen));

    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const head = merged[i];
      const tail = merged[trimmedLen + i];
      seamless[i] = head * t + tail * (1 - t);
    }

    const buffer = ctx.createBuffer(1, trimmedLen, ctx.sampleRate);
    buffer.copyToChannel(seamless, 0);
    this.loopBuffer = buffer;
    this.chunks = [];

    return this.startPlayback();
  }

  startPlayback(): LooperStatus {
    if (!this.loopBuffer) return "idle";
    const ctx = this.ensureContext();
    if (!this.playbackGain) return "idle";

    this.stopPlayback();
    const src = ctx.createBufferSource();
    src.buffer = this.loopBuffer;
    src.loop = true;
    src.connect(this.playbackGain);
    src.start(0);
    this.playbackSource = src;
    this.status = "playing";
    return this.status;
  }

  stopPlayback(): LooperStatus {
    if (this.playbackSource) {
      try {
        this.playbackSource.stop();
        this.playbackSource.disconnect();
      } catch {
        // ignore
      }
      this.playbackSource = null;
    }
    this.status = this.loopBuffer ? "stopped" : "idle";
    return this.status;
  }

  clearLoop(): LooperStatus {
    this.isCapturing = false;
    this.stopPlayback();
    this.chunks = [];
    this.loopBuffer = null;
    this.status = "idle";
    return this.status;
  }

  getStatus(): LooperStatus {
    return this.status;
  }

  getLoopDurationSec(): number {
    return this.loopBuffer ? this.loopBuffer.duration : 0;
  }

  /** Encodes the current seamless loop buffer as a standard 16-bit PCM WAV Data URL */
  exportLoopAsWavDataUrl(): string | null {
    if (!this.loopBuffer) return null;
    const samples = this.loopBuffer.getChannelData(0);
    const sampleRate = this.loopBuffer.sampleRate;
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);

    const writeStr = (off: number, str: string) => {
      for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
    };

    writeStr(0, "RIFF");
    view.setUint32(4, 36 + samples.length * 2, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, samples.length * 2, true);

    let offset = 44;
    for (let i = 0; i < samples.length; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }

    const bytes = new Uint8Array(buffer);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return `data:audio/wav;base64,${btoa(binary)}`;
  }
}

export const pcmLooper = new PcmLooperEngine();
