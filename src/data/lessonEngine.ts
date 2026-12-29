import type { ConceptRef } from "../types/curriculum";
import type {
  ConceptLesson,
  ModuleLessonsPack,
} from "../types/lesson";
import { resolveCitationToFilePath } from "./bibliographyMap";

const rawLessonPacks = import.meta.glob("./lessons/*.json", {
  eager: true,
}) as Record<string, { default?: ModuleLessonsPack } | ModuleLessonsPack>;

const curatedLessonsById = new Map<string, ConceptLesson>();

for (const modExport of Object.values(rawLessonPacks)) {
  const pack = (
    "default" in modExport && modExport.default ? modExport.default : modExport
  ) as ModuleLessonsPack;
  if (pack && pack.lessons) {
    for (const [cid, lesson] of Object.entries(pack.lessons)) {
      curatedLessonsById.set(cid, lesson);
    }
  }
}

export function getLoadedCuratedLessonCount(): number {
  return curatedLessonsById.size;
}

/**
 * Returns the canonical book-grounded `ConceptLesson` for any of the 78 concepts
 * from `src/data/lessons/m1.json` .. `m9.json`, with a safe structured fallback
 * if a module pack is still loading.
 */
export function buildConceptLesson(ref: ConceptRef): ConceptLesson {
  const curated = curatedLessonsById.get(ref.concept.id);
  if (curated) {
    return curated;
  }

  const { concept } = ref;
  const primaryCite = concept.sources[0] ?? "[Kolb · Theory, p. 6]";
  const secondaryCite = concept.sources[1] ?? primaryCite;
  const resolvedFig =
    concept.sources
      .map((s) => ({ cite: s, res: resolveCitationToFilePath(s) }))
      .find((x) => x.res && x.res.format === "pdf") ?? null;

  return {
    conceptId: concept.id,
    theoryParagraphs: [
      `**${concept.title}** addresses a core guitar and songwriting skill: ${concept.highYieldFocus} ${primaryCite}.`,
      `Within **${ref.moduleTitle}** (*${ref.chapterTitle}*), approaching this concept by ear and interval function prevents mechanical shape-playing and keeps every note connected to harmonic context ${secondaryCite}.`,
    ],
    highlights: [
      {
        term: concept.title,
        explanation: concept.highYieldFocus,
        citation: primaryCite,
      },
    ],
    audioExamples: [
      {
        label: "Audition Reference Harmony",
        caption: "Listen to the harmonic color before fretting on guitar.",
        playback: "chord",
        midiGroups: [[48, 52, 55, 59]],
      },
    ],
    visualTable: {
      title: `${concept.title} — Reference Breakdown`,
      caption: concept.highYieldFocus,
      columns: ["Element", "Structure", "Musical Role"],
      rows: [
        [
          concept.title,
          concept.nodeTypes.join(" · "),
          concept.highYieldFocus,
        ],
      ],
    },
    bookFigures: resolvedFig?.res
      ? [
          {
            bookMatch: resolvedFig.res.match,
            pdfPage: resolvedFig.res.pdfPage,
            citationLabel: resolvedFig.cite,
            caption: `Reference page from ${resolvedFig.res.label} covering ${concept.title}.`,
          },
        ]
      : [],
    quiz: [
      {
        id: `${concept.id}-fallback-q1`,
        question: `In musical application, how does "${concept.title}" guide your playing?`,
        options: [
          concept.highYieldFocus,
          "By ignoring harmonic context and playing random chromatic notes",
          "By avoiding rhythmic phrasing altogether",
          "By muting every chord tone on strong beats",
        ],
        correctIndex: 0,
        explanation: `${concept.highYieldFocus} (${primaryCite}).`,
      },
    ],
    guidedExercise: {
      title: `${concept.title} — Canonical Practice Drill`,
      sourceCitation: primaryCite,
      pdfPage: resolvedFig?.res?.pdfPage ?? 6,
      setup: "Set a comfortable tempo on the Metronome or engage the Root Drone.",
      steps: [
        `Review the source diagram in ${primaryCite}.`,
        "Sing or hum the target sound first, then play it cleanly in two positions on your guitar.",
        "Test recall without visual labels before moving into creative application.",
      ],
      preset: {
        key: "C",
        scaleId: "ionian",
      },
    },
    application: {
      challenge: `Compose and record a 4-bar guitar phrase or progression applying "${concept.title}".`,
      milestoneCue:
        "Record your take in the synchronized Looper (press R) and Pin it to your Song Vault.",
      timeSignature: "4/4",
      recommendedBpm: 92,
      progression: [
        { chord: "Cmaj7", roman: "Imaj7", beats: 4, lyric: "" },
        { chord: "Am7", roman: "vi7", beats: 4, lyric: "" },
        { chord: "Fmaj7", roman: "IVmaj7", beats: 4, lyric: "" },
        { chord: "G7", roman: "V7", beats: 4, lyric: "" },
      ],
    },
  };
}

export const buildSubchapterLesson = buildConceptLesson;
