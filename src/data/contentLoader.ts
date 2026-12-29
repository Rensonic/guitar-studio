import rawContent from "./subchapter_content.json";
import type { PitchClass } from "../music/theoryEngine";
import type { SubchapterRef } from "../types/curriculum";

export interface SongAssociationAnchor {
  interval: string;
  song: string;
}

export interface WorkshopBar {
  bar: number;
  chord: string;
  roman: string;
  lyric: string;
}

export interface SubchapterPreset {
  key: PitchClass;
  scaleId?: string;
  onlyStringIndex?: number | null;
  songAssociationAnchors?: SongAssociationAnchor[];
  voicingA?: { root: PitchClass; templateId: string };
  voicingB?: { root: PitchClass; templateId: string };
  progression?: WorkshopBar[];
}

export interface SubchapterContent {
  coreTakeaway: string;
  guitarPrompt: string;
  guitarAdaptationNote?: string;
  chapterMilestoneCue: string;
  defaultPreset: SubchapterPreset;
  isCurated: boolean;
}

interface ContentFile {
  schemaVersion: string;
  entries: Record<string, Omit<SubchapterContent, "isCurated">>;
}

const contentFile = rawContent as ContentFile;

/**
 * Returns curated content for a subchapter when available, or synthesizes a
 * clean procedural fallback derived directly from `app_index_v2.json`.
 */
export function getSubchapterContent(ref: SubchapterRef): SubchapterContent {
  const curated = contentFile.entries[ref.subchapter.id];
  if (curated) {
    return { ...curated, isCurated: true };
  }

  const titleLower = ref.subchapter.title.toLowerCase();
  const inferredScale = titleLower.includes("dorian")
    ? "dorian"
    : titleLower.includes("lydian")
      ? "lydian"
      : titleLower.includes("mixolydian")
        ? "mixolydian"
        : titleLower.includes("phrygian")
          ? "phrygian"
          : titleLower.includes("minor")
            ? "aeolian"
            : titleLower.includes("pentatonic")
              ? "minor_pentatonic"
              : "ionian";

  return {
    coreTakeaway: ref.subchapter.highYieldFocus,
    guitarPrompt: `Explore "${ref.subchapter.title}" in at least two keys on your guitar, then record a short chord loop (R) to test it in a musical context.`,
    guitarAdaptationNote: ref.subchapter.guitarAdaptation
      ? "Adapted from keyboard/staff theory: prioritize 3- and 4-note grips across adjacent string sets (omitting the 5th when needed) for smooth 4-finger ergonomics."
      : undefined,
    chapterMilestoneCue: `Apply "${ref.subchapter.title}" intentionally inside an original phrase or chord progression and pin the take to your Song Vault.`,
    defaultPreset: {
      key: "C",
      scaleId: inferredScale,
      voicingA: { root: "C", templateId: "shell-maj7-6" },
      voicingB: { root: "A", templateId: "shell-min7-6" },
      progression: [
        { bar: 1, chord: "Cmaj7", roman: "Imaj7", lyric: "" },
        { bar: 2, chord: "Am7", roman: "vi7", lyric: "" },
        { bar: 3, chord: "Fmaj7", roman: "IVmaj7", lyric: "" },
        { bar: 4, chord: "G6", roman: "V6", lyric: "" },
      ],
    },
    isCurated: false,
  };
}
