import type { PitchClass } from "../music/theoryEngine";

export type TimeSignatureId = "4/4" | "3/4" | "6/8" | "5/4";

export interface TheoryHighlight {
  /** Key canonical term highlighted for interactive inspection */
  term: string;
  /** Deep guitar/musical explanation shown when inspected */
  explanation: string;
  /** Exact sentence-end citation, e.g. "[Edwards · Fretboard Logic, p. 14]" */
  citation: string;
}

export interface TheoryAudioExample {
  /** Button label, e.g. "Hear G–B Major 3rd vs. P4 Shift" */
  label: string;
  /** Short caption explaining what to listen for */
  caption: string;
  /** Playback style */
  playback: "melodic" | "chord" | "sequence";
  /** Either single chord/melody MIDI notes or sequence of chords/notes */
  midiGroups: number[][];
}

export interface BookFigureCapture {
  /** Canonical book match key from bibliographyMap, e.g. "Edwards · Fretboard Logic" */
  bookMatch: string;
  /** 1-based PDF page number in the local Bibliography PDF */
  pdfPage: number;
  /** Human-readable citation label, e.g. "Edwards · Fretboard Logic, p. 18" */
  citationLabel: string;
  /** Pedagogical caption explaining what the diagram/figure shows */
  caption: string;
  /** Optional normalized crop box [x, y, width, height] in 0..1 top-left coordinates */
  cropBox?: [number, number, number, number];
  /** Optional pre-rendered static PNG path under /book-figures/... */
  staticImageUrl?: string;
}

export interface VisualAidTable {
  title: string;
  caption: string;
  /** Concept-specific human-readable column headers (3 to 5 columns) */
  columns: string[];
  /** Rows matching `columns.length` */
  rows: string[][];
}

export interface ConceptQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GuidedBookExercise {
  /** Authentic exercise title from the cited book */
  title: string;
  /** Exact book citation with page, e.g. "[Tagliarino · Workbook, Ch. 2, p. 10]" */
  sourceCitation: string;
  /** 1-based PDF page for one-click preview of the original exercise */
  pdfPage?: number;
  /** Setup context (key, tuning, drone, tempo feel) */
  setup: string;
  /** 3–4 concrete step-by-step practice instructions taken from the book's drill */
  steps: string[];
  /** Interactive workspace tool preset matching the book exercise */
  preset?: {
    key: PitchClass;
    scaleId?: string;
    onlyStringIndex?: number | null;
    voicingA?: { root: PitchClass; templateId: string };
    voicingB?: { root: PitchClass; templateId: string };
  };
}

export interface ApplicationChordSlot {
  chord: string;
  roman: string;
  /** Duration in beats (e.g. 4 = 1 bar in 4/4, 2 = half-bar, 1 = 1 beat, 8 = 2 bars) */
  beats: number;
  lyric?: string;
}

export interface ConceptApplicationSpec {
  challenge: string;
  milestoneCue: string;
  timeSignature: TimeSignatureId;
  recommendedBpm: number;
  progression: ApplicationChordSlot[];
}

export interface ConceptLesson {
  conceptId: string;
  /**
   * 3–4 rich, unique paragraphs. Wrap key terms in **bold** and end sentences
   * grounded in a book with an inline clickable citation like `[Kolb · Theory, p. 16]`.
   */
  theoryParagraphs: string[];
  /** 3–4 interactive expandable highlight cards */
  highlights: TheoryHighlight[];
  /** 1–3 inline playable audio demonstrations inside Step 1 Theory */
  audioExamples: TheoryAudioExample[];
  /** Step 2 Visual Aid custom table (human-readable columns tailored to this concept) */
  visualTable: VisualAidTable;
  /** Step 2 Real book page/figure captures */
  bookFigures: BookFigureCapture[];
  /** Step 3 Reviewed 3-question musical quiz */
  quiz: ConceptQuizQuestion[];
  /** Step 4 Authentic book-sourced guided exercise */
  guidedExercise: GuidedBookExercise;
  /** Step 5 Tempo-synced looping songwriting application */
  application: ConceptApplicationSpec;
}

export interface ModuleLessonsPack {
  moduleId: string;
  schemaVersion: "2.0.0";
  lessons: Record<string, ConceptLesson>;
}
