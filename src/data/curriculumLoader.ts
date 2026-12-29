import rawIndex from "./app_index_v2.json";
import type {
  AnalyticalEntry,
  AppIndex,
  ConceptRef,
  CurriculumFilters,
  MasteryState,
  Module,
} from "../types/curriculum";

export const curriculum: AppIndex = rawIndex as AppIndex;

const conceptMap = new Map<string, ConceptRef>();
const allConcepts: ConceptRef[] = [];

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
    for (const concept of ch.subchapters) {
      const ref: ConceptRef = {
        concept,
        subchapter: concept,
        chapterId: ch.id,
        chapterTitle: ch.title,
        moduleId: mod.id,
        moduleTitle: mod.title,
        moduleTier: mod.tier,
        isVault,
      };
      conceptMap.set(concept.id, ref);
      allConcepts.push(ref);
    }
  }
}

export function isExperimentalVaultModule(mod: Module): boolean {
  return (
    mod.id.includes("experimental-vault") ||
    mod.tier.toLowerCase().includes("experimental vault")
  );
}

export function getAllModules(includeVault = false): Module[] {
  return curriculum.modules.filter((m) => {
    if (includeVault) return true;
    return !isExperimentalVaultModule(m);
  });
}

export function getExperimentalVaultModule(): Module | undefined {
  return curriculum.modules.find(isExperimentalVaultModule);
}

export function getAllConcepts(includeVault = true): ConceptRef[] {
  return includeVault
    ? allConcepts
    : allConcepts.filter((ref) => !ref.isVault);
}

export const getAllSubchapters = getAllConcepts;

export function getConceptById(id: string): ConceptRef | undefined {
  return conceptMap.get(id);
}

export const getSubchapterById = getConceptById;

/**
 * Resolves a human-readable `suggestedFoundation` or `connectsTo` label
 * from `app_index_v2.json` to the closest matching ConceptRef.
 */
export function resolveLinkLabel(label: string): ConceptRef | undefined {
  const needle = normalize(label);
  if (!needle) return undefined;

  for (const ref of allConcepts) {
    const titleNorm = normalize(ref.concept.title);
    if (
      titleNorm === needle ||
      titleNorm.includes(needle) ||
      needle.includes(titleNorm)
    ) {
      return ref;
    }
  }

  const needleTokens = new Set(needle.split(" ").filter((w) => w.length > 2));
  let bestRef: ConceptRef | undefined;
  let bestScore = 0;

  for (const ref of allConcepts) {
    const tokens = new Set(normalize(ref.concept.title).split(" "));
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

export function filterConcepts(
  filters: CurriculumFilters,
  masteryLookup: Record<string, MasteryState>,
): ConceptRef[] {
  const q = filters.query ? normalize(filters.query) : "";
  // Experimental Vault lives inside Workshop, so Workshop or includeVault surfaces it
  const allowVault =
    Boolean(filters.includeVault) || filters.nodeType === "Workshop";

  return allConcepts.filter((ref) => {
    if (!allowVault && ref.isVault) return false;
    if (
      filters.tier &&
      !ref.moduleTier.toLowerCase().includes(filters.tier.toLowerCase())
    ) {
      return false;
    }
    if (filters.nodeType) {
      // Inside Workshop, include all Experimental Vault concepts as Workshop expansions
      const matchesWorkshopVault =
        filters.nodeType === "Workshop" && ref.isVault;
      if (
        !matchesWorkshopVault &&
        !ref.concept.nodeTypes.includes(filters.nodeType)
      ) {
        return false;
      }
    }
    if (filters.masteryState) {
      const current =
        masteryLookup[ref.concept.id] ?? ref.concept.masteryState;
      if (current !== filters.masteryState) return false;
    }
    if (q) {
      const haystack = normalize(
        `${ref.concept.title} ${ref.chapterTitle} ${ref.moduleTitle} ${ref.concept.highYieldFocus}`,
      );
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export const filterSubchapters = filterConcepts;

export function searchAnalyticalIndex(query: string): AnalyticalEntry[] {
  const q = normalize(query);
  if (!q) return curriculum.analyticalIndex;
  return curriculum.analyticalIndex.filter((entry) =>
    normalize(`${entry.term} ${entry.citations.join(" ")}`).includes(q),
  );
}
