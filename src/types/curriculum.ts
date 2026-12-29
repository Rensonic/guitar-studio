export type NodeType = "Map" | "Ear / Voice" | "Voicing" | "Workshop";

export type MasteryState =
  | "not_started"
  | "understood"
  | "heard"
  | "on_the_fretboard"
  | "applied_in_a_song";

export const MASTERY_ORDER: readonly MasteryState[] = [
  "not_started",
  "understood",
  "heard",
  "on_the_fretboard",
  "applied_in_a_song",
] as const;

export const MASTERY_LABELS: Record<MasteryState, string> = {
  not_started: "Not Started",
  understood: "Understood",
  heard: "Heard",
  on_the_fretboard: "On the Fretboard",
  applied_in_a_song: "Applied in a Song",
};

/**
 * Canonical v2 Taxonomy: Module -> Chapter -> Concept
 * (Note: `app_index_v2.json` stores concepts under the JSON key `subchapters`;
 * TypeScript aliases preserve full JSON compatibility while enforcing Concept taxonomy.)
 */
export interface Concept {
  id: string;
  title: string;
  nodeTypes: NodeType[];
  guitarAdaptation: boolean;
  highYieldFocus: string;
  suggestedFoundation: string[];
  connectsTo: string[];
  sources: string[];
  masteryState: MasteryState;
}

export type Subchapter = Concept;

export interface Chapter {
  id: string;
  title: string;
  subchapters: Concept[];
}

export interface Module {
  id: string;
  title: string;
  tier: string;
  chapters: Chapter[];
}

export interface AnalyticalEntry {
  id: string;
  term: string;
  citations: string[];
}

export interface AppIndexMeta {
  title: string;
  nonLinear: boolean;
  numbered: boolean;
  bibliographyCount: number;
  moduleCount: number;
  chapterCount: number;
  subchapterCount: number;
  analyticalIndexCount: number;
  tiers: string[];
  nodeTypes: NodeType[];
  masteryStates: MasteryState[];
}

export interface AppIndex {
  schemaVersion: string;
  meta: AppIndexMeta;
  modules: Module[];
  analyticalIndex: AnalyticalEntry[];
}

export interface ConceptRef {
  concept: Concept;
  /** Legacy alias pointing to `concept` for smooth interop */
  subchapter: Concept;
  chapterId: string;
  chapterTitle: string;
  moduleId: string;
  moduleTitle: string;
  moduleTier: string;
  isVault: boolean;
}

export type SubchapterRef = ConceptRef;

export interface CurriculumFilters {
  tier?: string | null;
  nodeType?: NodeType | null;
  masteryState?: MasteryState | null;
  includeVault?: boolean;
  query?: string;
}
