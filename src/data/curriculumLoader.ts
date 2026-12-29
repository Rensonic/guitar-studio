import rawIndex from "./app_index_v2.json";
import type {
  AnalyticalEntry,
  AppIndex,
  CurriculumFilters,
  MasteryState,
  Module,
  SubchapterRef,
} from "../types/curriculum";

export const curriculum: AppIndex = rawIndex as AppIndex;

const subchapterMap = new Map<string, SubchapterRef>();
const allSubchapters: SubchapterRef[] = [];

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9#]+/g, " ")
    .trim();
}

for (const mod of curriculum.modules) {
  const isVault =
    mod.id.includes("experimental-vault") ||
    mod.tier.toLowerCase().includes("experimental vault");
  for (const ch of mod.chapters) {
    for (const sub of ch.subchapters) {
      const ref: SubchapterRef = {
        subchapter: sub,
        chapterId: ch.id,
        chapterTitle: ch.title,
        moduleId: mod.id,
        moduleTitle: mod.title,
        moduleTier: mod.tier,
        isVault,
      };
      subchapterMap.set(sub.id, ref);
      allSubchapters.push(ref);
    }
  }
}

export function getAllModules(includeVault = false): Module[] {
  return curriculum.modules.filter((m) => {
    if (includeVault) return true;
    return (
      !m.id.includes("experimental-vault") &&
      !m.tier.toLowerCase().includes("experimental vault")
    );
  });
}

export function getAllSubchapters(includeVault = true): SubchapterRef[] {
  return includeVault
    ? allSubchapters
    : allSubchapters.filter((ref) => !ref.isVault);
}

export function getSubchapterById(id: string): SubchapterRef | undefined {
  return subchapterMap.get(id);
}

/**
 * Resolves a human-readable `suggestedFoundation` or `connectsTo` label
 * from `app_index_v2.json` to the closest matching SubchapterRef.
 */
export function resolveLinkLabel(label: string): SubchapterRef | undefined {
  const needle = normalize(label);
  if (!needle) return undefined;

  // 1. Exact title or substring match
  for (const ref of allSubchapters) {
    const titleNorm = normalize(ref.subchapter.title);
    if (titleNorm === needle || titleNorm.includes(needle) || needle.includes(titleNorm)) {
      return ref;
    }
  }

  // 2. Best token-overlap match
  const needleTokens = new Set(needle.split(" ").filter((w) => w.length > 2));
  let bestRef: SubchapterRef | undefined;
  let bestScore = 0;

  for (const ref of allSubchapters) {
    const tokens = new Set(normalize(ref.subchapter.title).split(" "));
    let score = 0;
    for (const t of needleTokens) {
      if (tokens.has(t)) score += t.length >= 5 ? 2 : 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestRef = ref;
    }
  }

  return bestScore >= 2 ? bestRef : undefined;
}

export function filterSubchapters(
  filters: CurriculumFilters,
  masteryLookup: Record<string, MasteryState>,
): SubchapterRef[] {
  const q = filters.query ? normalize(filters.query) : "";
  return allSubchapters.filter((ref) => {
    if (!filters.includeVault && ref.isVault) return false;
    if (
      filters.tier &&
      !ref.moduleTier.toLowerCase().includes(filters.tier.toLowerCase())
    ) {
      return false;
    }
    if (filters.nodeType && !ref.subchapter.nodeTypes.includes(filters.nodeType)) {
      return false;
    }
    if (filters.masteryState) {
      const current = masteryLookup[ref.subchapter.id] ?? ref.subchapter.masteryState;
      if (current !== filters.masteryState) return false;
    }
    if (q) {
      const haystack = normalize(
        `${ref.subchapter.title} ${ref.chapterTitle} ${ref.moduleTitle} ${ref.subchapter.highYieldFocus}`,
      );
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function searchAnalyticalIndex(query: string): AnalyticalEntry[] {
  const q = normalize(query);
  if (!q) return curriculum.analyticalIndex;
  return curriculum.analyticalIndex.filter((entry) =>
    normalize(`${entry.term} ${entry.citations.join(" ")}`).includes(q),
  );
}
