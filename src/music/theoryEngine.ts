export const PITCH_CLASSES = [
  "C",
  "C#",
  "D",
  "Eb",
  "E",
  "F",
  "F#",
  "G",
  "Ab",
  "A",
  "Bb",
  "B",
] as const;

export type PitchClass = (typeof PITCH_CLASSES)[number];

/** Standard guitar tuning MIDI numbers from String 6 (low E) to String 1 (high E) */
export const STANDARD_TUNING_MIDI = [40, 45, 50, 55, 59, 64] as const;
export const STANDARD_TUNING_NAMES = ["E", "A", "D", "G", "B", "e"] as const;

export const DEGREE_NAMES = [
  "1",
  "b2",
  "2",
  "b3",
  "3",
  "4",
  "b5",
  "5",
  "b6",
  "6",
  "b7",
  "7",
] as const;

export interface ScaleDefinition {
  id: string;
  name: string;
  intervals: number[];
  degreeLabels: string[];
  differentiatingDegree?: string;
  chordToneIndices: number[];
}

export const SCALES: Record<string, ScaleDefinition> = {
  ionian: {
    id: "ionian",
    name: "Major (Ionian)",
    intervals: [0, 2, 4, 5, 7, 9, 11],
    degreeLabels: ["1", "2", "3", "4", "5", "6", "7"],
    chordToneIndices: [0, 2, 4, 6],
  },
  dorian: {
    id: "dorian",
    name: "Dorian",
    intervals: [0, 2, 3, 5, 7, 9, 10],
    degreeLabels: ["1", "2", "b3", "4", "5", "6", "b7"],
    differentiatingDegree: "6",
    chordToneIndices: [0, 2, 4, 6],
  },
  phrygian: {
    id: "phrygian",
    name: "Phrygian",
    intervals: [0, 1, 3, 5, 7, 8, 10],
    degreeLabels: ["1", "b2", "b3", "4", "5", "b6", "b7"],
    differentiatingDegree: "b2",
    chordToneIndices: [0, 2, 4, 6],
  },
  lydian: {
    id: "lydian",
    name: "Lydian",
    intervals: [0, 2, 4, 6, 7, 9, 11],
    degreeLabels: ["1", "2", "3", "#4", "5", "6", "7"],
    differentiatingDegree: "#4",
    chordToneIndices: [0, 2, 4, 6],
  },
  mixolydian: {
    id: "mixolydian",
    name: "Mixolydian",
    intervals: [0, 2, 4, 5, 7, 9, 10],
    degreeLabels: ["1", "2", "3", "4", "5", "6", "b7"],
    differentiatingDegree: "b7",
    chordToneIndices: [0, 2, 4, 6],
  },
  aeolian: {
    id: "aeolian",
    name: "Natural Minor (Aeolian)",
    intervals: [0, 2, 3, 5, 7, 8, 10],
    degreeLabels: ["1", "2", "b3", "4", "5", "b6", "b7"],
    differentiatingDegree: "b6",
    chordToneIndices: [0, 2, 4, 6],
  },
  locrian: {
    id: "locrian",
    name: "Locrian",
    intervals: [0, 1, 3, 5, 6, 8, 10],
    degreeLabels: ["1", "b2", "b3", "4", "b5", "b6", "b7"],
    differentiatingDegree: "b5",
    chordToneIndices: [0, 2, 4, 6],
  },
  major_pentatonic: {
    id: "major_pentatonic",
    name: "Major Pentatonic",
    intervals: [0, 2, 4, 7, 9],
    degreeLabels: ["1", "2", "3", "5", "6"],
    chordToneIndices: [0, 2, 3],
  },
  minor_pentatonic: {
    id: "minor_pentatonic",
    name: "Minor Pentatonic",
    intervals: [0, 3, 5, 7, 10],
    degreeLabels: ["1", "b3", "4", "5", "b7"],
    chordToneIndices: [0, 1, 3],
  },
  harmonic_minor: {
    id: "harmonic_minor",
    name: "Harmonic Minor",
    intervals: [0, 2, 3, 5, 7, 8, 11],
    degreeLabels: ["1", "2", "b3", "4", "5", "b6", "7"],
    differentiatingDegree: "7",
    chordToneIndices: [0, 2, 4, 6],
  },
  melodic_minor: {
    id: "melodic_minor",
    name: "Melodic Minor",
    intervals: [0, 2, 3, 5, 7, 9, 11],
    degreeLabels: ["1", "2", "b3", "4", "5", "6", "7"],
    differentiatingDegree: "6",
    chordToneIndices: [0, 2, 4, 6],
  },
  hexatonic: {
    id: "hexatonic",
    name: "Major Hexatonic",
    intervals: [0, 2, 4, 5, 7, 9],
    degreeLabels: ["1", "2", "3", "4", "5", "6"],
    chordToneIndices: [0, 2, 4],
  },
  blues_minor: {
    id: "blues_minor",
    name: "Minor Blues",
    intervals: [0, 3, 5, 6, 7, 10],
    degreeLabels: ["1", "b3", "4", "b5", "5", "b7"],
    differentiatingDegree: "b5",
    chordToneIndices: [0, 1, 4],
  },
};

export interface FretNote {
  /** 0 = String 6 (Low E), 5 = String 1 (High e) */
  stringIndex: number;
  fret: number;
  midi: number;
  frequency: number;
  pitchClass: PitchClass;
  pitchIndex: number;
  intervalFromRoot: number;
  inScale: boolean;
  degreeLabel: string | null;
  isRoot: boolean;
  isChordTone: boolean;
  isDifferentiating: boolean;
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function pitchClassToIndex(pc: PitchClass): number {
  return PITCH_CLASSES.indexOf(pc);
}

export function indexToPitchClass(idx: number): PitchClass {
  return PITCH_CLASSES[((idx % 12) + 12) % 12];
}

export function getScaleNotes(root: PitchClass, scaleId: string): PitchClass[] {
  const scale = SCALES[scaleId] ?? SCALES.ionian;
  const rootIdx = pitchClassToIndex(root);
  return scale.intervals.map((semi) => indexToPitchClass(rootIdx + semi));
}

/**
 * Generates the complete 6-string × N-fret matrix for any root & scale.
 * Supports optional single-string (Unitar) isolation (`onlyStringIndex`).
 */
export function buildFretboardMatrix(
  root: PitchClass,
  scaleId: string,
  maxFret = 15,
  onlyStringIndex?: number | null,
): FretNote[][] {
  const scale = SCALES[scaleId] ?? SCALES.ionian;
  const rootIdx = pitchClassToIndex(root);

  const intervalToScaleIdx = new Map<number, number>();
  scale.intervals.forEach((semi, idx) => intervalToScaleIdx.set(semi, idx));

  return STANDARD_TUNING_MIDI.map((openMidi, stringIndex) => {
    const row: FretNote[] = [];
    for (let fret = 0; fret <= maxFret; fret++) {
      const midi = openMidi + fret;
      const pitchIndex = midi % 12;
      const intervalFromRoot = (pitchIndex - rootIdx + 12) % 12;
      const scaleIdx = intervalToScaleIdx.get(intervalFromRoot);
      const stringAllowed =
        onlyStringIndex === undefined ||
        onlyStringIndex === null ||
        onlyStringIndex === stringIndex;
      const inScale = stringAllowed && scaleIdx !== undefined;
      const degreeLabel =
        scaleIdx !== undefined ? scale.degreeLabels[scaleIdx] : null;

      row.push({
        stringIndex,
        fret,
        midi,
        frequency: midiToFrequency(midi),
        pitchClass: indexToPitchClass(pitchIndex),
        pitchIndex,
        intervalFromRoot,
        inScale,
        degreeLabel,
        isRoot: inScale && intervalFromRoot === 0,
        isChordTone:
          inScale &&
          scaleIdx !== undefined &&
          scale.chordToneIndices.includes(scaleIdx),
        isDifferentiating:
          inScale &&
          degreeLabel !== null &&
          scale.differentiatingDegree === degreeLabel,
      });
    }
    return row;
  });
}

/** Movable Guitar Voicing Templates (frets relative to root fret on anchor string) */
export interface VoicingNote {
  /** 0 = Low E (String 6) .. 5 = High e (String 1) */
  stringIndex: number;
  fret: number;
  midi: number;
  pitchClass: PitchClass;
  degree: string;
}

export interface GuitarVoicing {
  id: string;
  label: string;
  category: "Open Triad" | "Closed Triad" | "3-Note Shell" | "Drop 2" | "Color Chord";
  root: PitchClass;
  quality: string;
  notes: VoicingNote[];
}

interface VoicingOffsetTemplate {
  id: string;
  label: string;
  category: GuitarVoicing["category"];
  quality: string;
  anchorString: number;
  /** [stringIndex, fretDeltaFromAnchor, degreeLabel] */
  offsets: Array<[number, number, string]>;
}

const VOICING_TEMPLATES: VoicingOffsetTemplate[] = [
  {
    id: "open-triad-maj-root",
    label: "Open Triad (Root Pos, 5–3–2)",
    category: "Open Triad",
    quality: "Major",
    anchorString: 1, // A string
    offsets: [
      [1, 0, "1"],
      [3, 2, "5"],
      [4, 2, "3"],
    ],
  },
  {
    id: "open-triad-min-root",
    label: "Open Triad (Root Pos, 5–3–2)",
    category: "Open Triad",
    quality: "Minor",
    anchorString: 1,
    offsets: [
      [1, 0, "1"],
      [3, 2, "5"],
      [4, 1, "b3"],
    ],
  },
  {
    id: "shell-maj7-6",
    label: "3-Note Shell (1–7–3, Root on 6)",
    category: "3-Note Shell",
    quality: "Maj7",
    anchorString: 0,
    offsets: [
      [0, 0, "1"],
      [2, 1, "7"],
      [3, 1, "3"],
    ],
  },
  {
    id: "shell-min7-6",
    label: "3-Note Shell (1–b7–b3, Root on 6)",
    category: "3-Note Shell",
    quality: "Min7",
    anchorString: 0,
    offsets: [
      [0, 0, "1"],
      [2, 0, "b7"],
      [3, 0, "b3"],
    ],
  },
  {
    id: "shell-dom7-5",
    label: "3-Note Shell (1–3–b7, Root on 5)",
    category: "3-Note Shell",
    quality: "Dom7",
    anchorString: 1,
    offsets: [
      [1, 0, "1"],
      [2, -1, "3"],
      [3, 0, "b7"],
    ],
  },
  {
    id: "add9-5",
    label: "Add9 Voicing (Root on 5)",
    category: "Color Chord",
    quality: "Add9",
    anchorString: 1,
    offsets: [
      [1, 0, "1"],
      [2, -1, "3"],
      [3, 2, "9"],
      [4, 0, "5"],
    ],
  },
  {
    id: "sus2-5",
    label: "Sus2 Voicing (Root on 5)",
    category: "Color Chord",
    quality: "Sus2",
    anchorString: 1,
    offsets: [
      [1, 0, "1"],
      [2, 2, "5"],
      [3, 2, "1"],
      [4, 0, "2"],
    ],
  },
];

export function buildGuitarVoicing(
  root: PitchClass,
  templateId: string,
): GuitarVoicing {
  const tpl =
    VOICING_TEMPLATES.find((t) => t.id === templateId) ?? VOICING_TEMPLATES[0];
  const rootIdx = pitchClassToIndex(root);
  const openMidi = STANDARD_TUNING_MIDI[tpl.anchorString];
  let anchorFret = (rootIdx - (openMidi % 12) + 12) % 12;
  if (anchorFret < 2) anchorFret += 12; // keep movable shapes cleanly fretted

  const notes: VoicingNote[] = tpl.offsets.map(([stringIndex, delta, degree]) => {
    const fret = Math.max(0, anchorFret + delta);
    const midi = STANDARD_TUNING_MIDI[stringIndex] + fret;
    return {
      stringIndex,
      fret,
      midi,
      pitchClass: indexToPitchClass(midi),
      degree,
    };
  });

  return {
    id: `${root}-${tpl.id}`,
    label: `${root} ${tpl.quality} · ${tpl.label}`,
    category: tpl.category,
    root,
    quality: tpl.quality,
    notes,
  };
}

export function getAvailableVoicingTemplates(): Array<{
  id: string;
  label: string;
  category: GuitarVoicing["category"];
  quality: string;
}> {
  return VOICING_TEMPLATES.map(({ id, label, category, quality }) => ({
    id,
    label,
    category,
    quality,
  }));
}

export interface VoiceLeadingDiff {
  commonTones: PitchClass[];
  movingVoices: Array<{
    from: PitchClass;
    to: PitchClass;
    semitones: number;
  }>;
}

/**
 * Computes common tones (teal) and minimal voice movement (amber)
 * between two guitar voicings for the `[Voicing]` template.
 */
export function computeVoiceLeadingDiff(
  chordA: GuitarVoicing,
  chordB: GuitarVoicing,
): VoiceLeadingDiff {
  const setA = new Set(chordA.notes.map((n) => n.pitchClass));
  const setB = new Set(chordB.notes.map((n) => n.pitchClass));

  const commonTones = [...setA].filter((pc) => setB.has(pc));
  const onlyA = [...setA].filter((pc) => !setB.has(pc));
  const onlyB = [...setB].filter((pc) => !setA.has(pc));

  const movingVoices: VoiceLeadingDiff["movingVoices"] = [];
  const remainingB = [...onlyB];

  for (const pcA of onlyA) {
    if (remainingB.length === 0) break;
    const idxA = pitchClassToIndex(pcA);
    let bestIdx = 0;
    let bestDist = 99;
    remainingB.forEach((pcB, i) => {
      const idxB = pitchClassToIndex(pcB);
      const raw = (idxB - idxA + 12) % 12;
      const dist = raw <= 6 ? raw : raw - 12;
      if (Math.abs(dist) < Math.abs(bestDist)) {
        bestDist = dist;
        bestIdx = i;
      }
    });
    const [matchedB] = remainingB.splice(bestIdx, 1);
    movingVoices.push({ from: pcA, to: matchedB, semitones: bestDist });
  }

  return { commonTones, movingVoices };
}
