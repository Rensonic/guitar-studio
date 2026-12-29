import { midiToFrequency, pitchClassToIndex } from "../music/theoryEngine";
import type { PitchClass } from "../music/theoryEngine";

/**
 * Clean Web Audio reference engine for single notes, chord strums/arpeggios,
 * a warm non-fatiguing Root Drone (D), and an optional Metronome Click (M).
 */
class ReferenceAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private volume = 0.55;

  // Drone state
  private droneOscs: OscillatorNode[] = [];
  private droneGain: GainNode | null = null;
  private droneRoot: PitchClass | null = null;

  // Metronome state
  private clickTimer: number | null = null;
  private bpm = 92;
  private beatsPerBar = 4;
  private clickSound: "wood" | "steel" | "rim" | "digital" = "wood";
  private clickVolume = 0.65;
  private beatCounter = 0;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  setVolume(next: number) {
    this.volume = Math.max(0, Math.min(1, next));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  getVolume(): number {
    return this.volume;
  }

  /** Warm electric-piano / clean-pluck hybrid note */
  playNote(midi: number, durationSec = 1.1, delaySec = 0) {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const start = ctx.currentTime + delaySec;
    const freq = midiToFrequency(midi);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = "triangle";
    osc2.type = "sine";
    osc1.frequency.setValueAtTime(freq, start);
    osc2.frequency.setValueAtTime(freq * 2, start);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(2600, freq * 5), start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(450, freq * 1.8), start + durationSec);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(0.28, start + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0008, start + durationSec);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.14;

    osc1.connect(filter);
    osc2.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc1.start(start);
    osc2.start(start);
    osc1.stop(start + durationSec + 0.04);
    osc2.stop(start + durationSec + 0.04);
  }

  strumChord(midis: number[], arpeggiate = false) {
    const sorted = [...midis].sort((a, b) => a - b);
    const step = arpeggiate ? 0.18 : 0.032;
    const dur = arpeggiate ? 1.3 : 1.7;
    sorted.forEach((m, i) => this.playNote(m, dur, i * step));
  }

  playInterval(rootMidi: number, targetMidi: number, harmonic = false) {
    this.playNote(rootMidi, 1.1, 0);
    this.playNote(targetMidi, 1.2, harmonic ? 0 : 0.45);
  }

  /** Musical reward audio feedback for Arcade v2 */
  playRewardSound(kind: "correct" | "milestone" | "wrong", streak = 1) {
    if (kind === "wrong") {
      this.playNote(45, 0.22, 0);
      this.playNote(44, 0.26, 0.09);
      return;
    }
    const lift = Math.min(7, Math.floor(streak / 2));
    const base = 60 + lift;
    if (kind === "milestone") {
      // Shimmering Lydian / Maj9 fanfare
      [0, 4, 7, 11, 14].forEach((semi, idx) => {
        this.playNote(base + semi, 0.85, idx * 0.065);
      });
    } else {
      // Warm major-add9 two-note chime
      this.playNote(base, 0.48, 0);
      this.playNote(base + 4, 0.52, 0.055);
      this.playNote(base + 7, 0.62, 0.11);
    }
  }

  /** Warm low-passed Root + subtle 5th drone for `[Ear / Voice]` and `[Map]` */
  startDrone(root: PitchClass) {
    this.stopDrone();
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const rootMidi = 48 + pitchClassToIndex(root); // C3..B3 range
    const rootFreq = midiToFrequency(rootMidi);
    const fifthFreq = midiToFrequency(rootMidi + 7);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 520;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 0.35);

    const oscRoot = ctx.createOscillator();
    oscRoot.type = "sawtooth";
    oscRoot.frequency.value = rootFreq;

    const oscSub = ctx.createOscillator();
    oscSub.type = "sine";
    oscSub.frequency.value = rootFreq / 2;

    const oscFifth = ctx.createOscillator();
    oscFifth.type = "sine";
    oscFifth.frequency.value = fifthFreq;

    const fifthGain = ctx.createGain();
    fifthGain.gain.value = 0.25;

    oscRoot.connect(filter);
    oscSub.connect(filter);
    oscFifth.connect(fifthGain);
    fifthGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    oscRoot.start();
    oscSub.start();
    oscFifth.start();

    this.droneOscs = [oscRoot, oscSub, oscFifth];
    this.droneGain = gain;
    this.droneRoot = root;
  }

  stopDrone() {
    if (this.droneGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.droneGain.gain.cancelScheduledValues(now);
      this.droneGain.gain.setTargetAtTime(0.0001, now, 0.08);
    }
    const oscs = this.droneOscs;
    this.droneOscs = [];
    this.droneGain = null;
    this.droneRoot = null;
    setTimeout(() => {
      oscs.forEach((o) => {
        try {
          o.stop();
          o.disconnect();
        } catch {
          // ignore already stopped
        }
      });
    }, 260);
  }

  isDronePlaying(): boolean {
    return this.droneRoot !== null;
  }

  getDroneRoot(): PitchClass | null {
    return this.droneRoot;
  }

  setClickSound(sound: "wood" | "steel" | "rim" | "digital") {
    this.clickSound = sound;
  }

  setClickVolume(vol: number) {
    this.clickVolume = Math.max(0, Math.min(1, vol));
  }

  setBeatsPerBar(bpb: number) {
    this.beatsPerBar = Math.max(1, bpb);
  }

  /** Studio metronome click supporting Wood, Steel, Rim, and Digital timbres */
  private triggerClick(accent: boolean) {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    const baseFreq =
      this.clickSound === "steel"
        ? 1950
        : this.clickSound === "rim"
          ? 1520
          : this.clickSound === "digital"
            ? 1000
            : 880;
    osc.type =
      this.clickSound === "digital"
        ? "square"
        : this.clickSound === "rim"
          ? "triangle"
          : "sine";
    osc.frequency.setValueAtTime(accent ? baseFreq * 1.42 : baseFreq, now);
    const amp = (accent ? 0.42 : 0.24) * this.clickVolume;
    env.gain.setValueAtTime(Math.max(0.0001, amp), now);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);
    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  startMetronome(bpm = this.bpm) {
    this.stopMetronome();
    this.bpm = Math.max(40, Math.min(240, bpm));
    this.beatCounter = 0;
    const intervalMs = Math.round((60 / this.bpm) * 1000);
    this.triggerClick(true);
    this.beatCounter = 1;
    this.clickTimer = window.setInterval(() => {
      this.triggerClick(this.beatCounter % this.beatsPerBar === 0);
      this.beatCounter += 1;
    }, intervalMs);
  }

  stopMetronome() {
    if (this.clickTimer !== null) {
      window.clearInterval(this.clickTimer);
      this.clickTimer = null;
    }
  }

  setBpm(nextBpm: number) {
    this.bpm = Math.max(40, Math.min(220, nextBpm));
    if (this.clickTimer !== null) {
      this.startMetronome(this.bpm);
    }
  }

  isMetronomeRunning(): boolean {
    return this.clickTimer !== null;
  }
}

export const referenceEngine = new ReferenceAudioEngine();
