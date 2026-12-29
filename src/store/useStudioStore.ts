import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { MasteryState, NodeType } from "../types/curriculum";

export type StudioView = "skill-tree" | "index-list" | "song-vault" | "template";

export interface PinnedTake {
  id: string;
  subchapterId: string;
  title: string;
  conceptTag: string;
  createdAt: string;
  audioFilePath?: string;
}

interface StudioState {
  activeView: StudioView;
  selectedSubchapterId: string | null;
  lastVisitedSubchapterId: string | null;
  activeTemplateType: NodeType;
  expandedModuleId: string | null;
  showExperimentalVault: boolean;
  filterNodeType: NodeType | null;
  filterMasteryState: MasteryState | null;
  isQuickJumpOpen: boolean;
  isSourcesDrawerOpen: boolean;

  masteryById: Record<string, MasteryState>;
  notesById: Record<string, string>;
  songVaultTakes: PinnedTake[];

  setActiveView: (view: StudioView) => void;
  selectSubchapter: (id: string | null) => void;
  openSubchapterTemplate: (id: string, preferredType?: NodeType) => void;
  setActiveTemplateType: (type: NodeType) => void;
  setExpandedModuleId: (id: string | null) => void;
  toggleExperimentalVault: () => void;
  setFilterNodeType: (type: NodeType | null) => void;
  setFilterMasteryState: (state: MasteryState | null) => void;
  setQuickJumpOpen: (open: boolean) => void;
  setSourcesDrawerOpen: (open: boolean) => void;

  setMasteryState: (subchapterId: string, state: MasteryState) => void;
  setNote: (subchapterId: string, note: string) => void;
  addPinnedTake: (take: Omit<PinnedTake, "id" | "createdAt">) => void;
  removePinnedTake: (id: string) => void;
}

export const useStudioStore = create<StudioState>()(
  persist(
    (set) => ({
      activeView: "skill-tree",
      selectedSubchapterId: "five-basic-chord-forms-contiguous-caged-sequence",
      lastVisitedSubchapterId: "five-basic-chord-forms-contiguous-caged-sequence",
      activeTemplateType: "Map",
      expandedModuleId: "fretboard-architecture-navigation",
      showExperimentalVault: false,
      filterNodeType: null,
      filterMasteryState: null,
      isQuickJumpOpen: false,
      isSourcesDrawerOpen: false,

      masteryById: {},
      notesById: {},
      songVaultTakes: [],

      setActiveView: (view) => set({ activeView: view }),
      selectSubchapter: (id) => set({ selectedSubchapterId: id }),
      openSubchapterTemplate: (id, preferredType) =>
        set((state) => ({
          selectedSubchapterId: id,
          lastVisitedSubchapterId: id,
          activeView: "template",
          activeTemplateType: preferredType ?? state.activeTemplateType,
          isQuickJumpOpen: false,
        })),
      setActiveTemplateType: (type) => set({ activeTemplateType: type }),
      setExpandedModuleId: (id) => set({ expandedModuleId: id }),
      toggleExperimentalVault: () =>
        set((state) => ({ showExperimentalVault: !state.showExperimentalVault })),
      setFilterNodeType: (type) => set({ filterNodeType: type }),
      setFilterMasteryState: (mastery) => set({ filterMasteryState: mastery }),
      setQuickJumpOpen: (open) => set({ isQuickJumpOpen: open }),
      setSourcesDrawerOpen: (open) => set({ isSourcesDrawerOpen: open }),

      setMasteryState: (subchapterId, masteryState) =>
        set((state) => ({
          masteryById: { ...state.masteryById, [subchapterId]: masteryState },
        })),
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
    }),
    {
      name: "guitar-studio-state-v1",
      partialize: (state) => ({
        lastVisitedSubchapterId: state.lastVisitedSubchapterId,
        selectedSubchapterId: state.selectedSubchapterId,
        showExperimentalVault: state.showExperimentalVault,
        masteryById: state.masteryById,
        notesById: state.notesById,
        songVaultTakes: state.songVaultTakes,
      }),
    },
  ),
);
