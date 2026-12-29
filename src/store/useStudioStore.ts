import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { MasteryState, NodeType } from "../types/curriculum";
import { MASTERY_ORDER } from "../types/curriculum";

export type StudioView =
  | "skill-tree"
  | "index-list"
  | "arcade"
  | "song-vault"
  | "template";

export type LessonStep = "theory" | "visual" | "quiz" | "exercise" | "application";

export interface PinnedTake {
  id: string;
  subchapterId: string;
  title: string;
  conceptTag: string;
  createdAt: string;
  audioFilePath?: string;
}

export interface ArcadeStats {
  highScore: number;
  bestStreak: number;
  roundsPlayed: number;
}

interface StudioState {
  activeView: StudioView;
  selectedSubchapterId: string | null;
  lastVisitedSubchapterId: string | null;
  activeLessonStep: LessonStep;
  activeTemplateType: NodeType;
  expandedModuleId: string | null;
  showExperimentalVault: boolean;
  filterNodeType: NodeType | null;
  filterMasteryState: MasteryState | null;
  isQuickJumpOpen: boolean;
  isSourcesDrawerOpen: boolean;

  /** Studio Room Ambience settings */
  backdropBlurPx: number;
  backdropDim: number;
  customBackdropUrl: string | null;

  masteryById: Record<string, MasteryState>;
  quizPassedById: Record<string, boolean>;
  notesById: Record<string, string>;
  songVaultTakes: PinnedTake[];
  arcadeStatsByMode: Record<string, ArcadeStats>;

  setActiveView: (view: StudioView) => void;
  selectSubchapter: (id: string | null) => void;
  openSubchapterTemplate: (
    id: string,
    preferredType?: NodeType,
    step?: LessonStep,
  ) => void;
  setActiveLessonStep: (step: LessonStep) => void;
  setActiveTemplateType: (type: NodeType) => void;
  setExpandedModuleId: (id: string | null) => void;
  toggleExperimentalVault: () => void;
  setFilterNodeType: (type: NodeType | null) => void;
  setFilterMasteryState: (state: MasteryState | null) => void;
  setQuickJumpOpen: (open: boolean) => void;
  setSourcesDrawerOpen: (open: boolean) => void;

  setBackdropBlurPx: (px: number) => void;
  setBackdropDim: (dim: number) => void;
  setCustomBackdropUrl: (url: string | null) => void;

  setMasteryState: (subchapterId: string, state: MasteryState) => void;
  markQuizPassed: (subchapterId: string) => void;
  setNote: (subchapterId: string, note: string) => void;
  addPinnedTake: (take: Omit<PinnedTake, "id" | "createdAt">) => void;
  removePinnedTake: (id: string) => void;
  recordArcadeRound: (modeId: string, score: number, streak: number) => void;
}

export const useStudioStore = create<StudioState>()(
  persist(
    (set) => ({
      activeView: "skill-tree",
      selectedSubchapterId: "five-basic-chord-forms-contiguous-caged-sequence",
      lastVisitedSubchapterId: "five-basic-chord-forms-contiguous-caged-sequence",
      activeLessonStep: "theory",
      activeTemplateType: "Map",
      expandedModuleId: "fretboard-architecture-navigation",
      showExperimentalVault: false,
      filterNodeType: null,
      filterMasteryState: null,
      isQuickJumpOpen: false,
      isSourcesDrawerOpen: false,

      backdropBlurPx: 14,
      backdropDim: 0.58,
      customBackdropUrl: null,

      masteryById: {},
      quizPassedById: {},
      notesById: {},
      songVaultTakes: [],
      arcadeStatsByMode: {},

      setActiveView: (view) => set({ activeView: view }),
      selectSubchapter: (id) => set({ selectedSubchapterId: id }),
      openSubchapterTemplate: (id, preferredType, step = "theory") =>
        set((state) => ({
          selectedSubchapterId: id,
          lastVisitedSubchapterId: id,
          activeView: "template",
          activeLessonStep: step,
          activeTemplateType: preferredType ?? state.activeTemplateType,
          isQuickJumpOpen: false,
        })),
      setActiveLessonStep: (step) => set({ activeLessonStep: step }),
      setActiveTemplateType: (type) => set({ activeTemplateType: type }),
      setExpandedModuleId: (id) => set({ expandedModuleId: id }),
      toggleExperimentalVault: () =>
        set((state) => ({ showExperimentalVault: !state.showExperimentalVault })),
      setFilterNodeType: (type) => set({ filterNodeType: type }),
      setFilterMasteryState: (mastery) => set({ filterMasteryState: mastery }),
      setQuickJumpOpen: (open) => set({ isQuickJumpOpen: open }),
      setSourcesDrawerOpen: (open) => set({ isSourcesDrawerOpen: open }),

      setBackdropBlurPx: (px) => set({ backdropBlurPx: px }),
      setBackdropDim: (dim) => set({ backdropDim: dim }),
      setCustomBackdropUrl: (url) => set({ customBackdropUrl: url }),

      setMasteryState: (subchapterId, masteryState) =>
        set((state) => ({
          masteryById: { ...state.masteryById, [subchapterId]: masteryState },
        })),
      markQuizPassed: (subchapterId) =>
        set((state) => {
          const current = state.masteryById[subchapterId] ?? "not_started";
          const curRank = MASTERY_ORDER.indexOf(current);
          const understoodRank = MASTERY_ORDER.indexOf("understood");
          const nextMastery =
            curRank < understoodRank ? "understood" : current;
          return {
            quizPassedById: { ...state.quizPassedById, [subchapterId]: true },
            masteryById: { ...state.masteryById, [subchapterId]: nextMastery },
          };
        }),
      setNote: (subchapterId, note) =>
        set((state) => ({
          notesById: { ...state.notesById, [subchapterId]: note },
        })),
      addPinnedTake: (take) =>
        set((state) => ({
          songVaultTakes: [
            {
              ...take,
              id: `take-${Date.now()}`,
              createdAt: new Date().toISOString(),
            },
            ...state.songVaultTakes,
          ],
          masteryById: {
            ...state.masteryById,
            [take.subchapterId]: "applied_in_a_song",
          },
        })),
      removePinnedTake: (id) =>
        set((state) => ({
          songVaultTakes: state.songVaultTakes.filter((t) => t.id !== id),
        })),
      recordArcadeRound: (modeId, score, streak) =>
        set((state) => {
          const prev = state.arcadeStatsByMode[modeId] ?? {
            highScore: 0,
            bestStreak: 0,
            roundsPlayed: 0,
          };
          return {
            arcadeStatsByMode: {
              ...state.arcadeStatsByMode,
              [modeId]: {
                highScore: Math.max(prev.highScore, score),
                bestStreak: Math.max(prev.bestStreak, streak),
                roundsPlayed: prev.roundsPlayed + 1,
              },
            },
          };
        }),
    }),
    {
      name: "guitar-studio-state-v1",
      partialize: (state) => ({
        lastVisitedSubchapterId: state.lastVisitedSubchapterId,
        selectedSubchapterId: state.selectedSubchapterId,
        showExperimentalVault: state.showExperimentalVault,
        backdropBlurPx: state.backdropBlurPx,
        backdropDim: state.backdropDim,
        customBackdropUrl: state.customBackdropUrl,
        masteryById: state.masteryById,
        quizPassedById: state.quizPassedById,
        notesById: state.notesById,
        songVaultTakes: state.songVaultTakes,
        arcadeStatsByMode: state.arcadeStatsByMode,
      }),
    },
  ),
);
