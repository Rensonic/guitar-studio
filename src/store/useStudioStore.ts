import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { MasteryState, NodeType } from "../types/curriculum";
import { MASTERY_ORDER } from "../types/curriculum";
import type { PitchClass } from "../music/theoryEngine";
import type { IntervalFilterMode } from "../components/FretboardSvg";
import type { TimeSignatureId } from "../types/lesson";

export type StudioView =
  | "skill-tree"
  | "index-list"
  | "arcade"
  | "song-vault"
  | "template";

export type LessonStep =
  | "theory"
  | "visual"
  | "quiz"
  | "exercise"
  | "application";

export type ThemeMode = "dark" | "light";
export type SkillTreeMode = "focused" | "full";
export type InputChannelMode = "ch1" | "ch2" | "stereo";
export type MetronomeSoundId = "wood" | "steel" | "rim" | "digital";
export type ArcadeDifficulty = "apprentice" | "studio" | "session_pro";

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

export interface CitationModalTarget {
  citation: string;
  page?: number;
}

interface StudioState {
  activeView: StudioView;
  selectedSubchapterId: string | null;
  lastVisitedSubchapterId: string | null;
  activeLessonStep: LessonStep;
  activeTemplateType: NodeType;

  /** Skill Tree Navigation & Exploration */
  skillTreeMode: SkillTreeMode;
  expandedModuleId: string | null;
  expandedChapterIds: Record<string, boolean>;
  showExperimentalVault: boolean;
  filterNodeType: NodeType | null;
  filterMasteryState: MasteryState | null;

  /** Global Modals & Drawers */
  isQuickJumpOpen: boolean;
  isSourcesDrawerOpen: boolean;
  isSettingsOpen: boolean;
  citationModal: CitationModalTarget | null;

  /** Persistent Global Bottom-Slide Fretboard Drawer (`Fret ON/OFF`) */
  isFretDrawerOpen: boolean;
  fretDrawerRoot: PitchClass;
  fretDrawerScaleId: string;
  fretDrawerFilter: IntervalFilterMode;
  fretDrawerLabels: "degrees" | "notes";
  fretCount: 15 | 22;

  /** Studio Theme & Room Ambience */
  themeMode: ThemeMode;
  backdropBlurPx: number;
  backdropDim: number;
  customBackdropUrl: string | null;

  /** Audio I/O, Rig, Drone, Metronome & Quantized Looper Settings */
  inputDeviceId: string;
  outputDeviceId: string;
  inputChannel: InputChannelMode;
  inputGainDb: number;
  directMonitorEnabled: boolean;
  selectedRigId: string;
  droneRoot: PitchClass;
  metronomeBpm: number;
  metronomeSound: MetronomeSoundId;
  metronomeVolume: number;
  timeSignature: TimeSignatureId;
  /** 0 = Free (manual quantized bar/beat stop), 1/2/3/4/8 = fixed bar turns */
  loopTurns: 0 | 1 | 2 | 3 | 4 | 8;

  /** Persisted Curriculum & Gamification Progress */
  masteryById: Record<string, MasteryState>;
  quizPassedById: Record<string, boolean>;
  notesById: Record<string, string>;
  songVaultTakes: PinnedTake[];
  arcadeStatsByMode: Record<string, ArcadeStats>;
  arcadeXp: number;
  arcadeDifficulty: ArcadeDifficulty;

  // Actions
  setActiveView: (view: StudioView) => void;
  selectConcept: (id: string | null) => void;
  selectSubchapter: (id: string | null) => void;
  openConceptTemplate: (
    id: string,
    preferredType?: NodeType,
    step?: LessonStep,
  ) => void;
  openSubchapterTemplate: (
    id: string,
    preferredType?: NodeType,
    step?: LessonStep,
  ) => void;
  setActiveLessonStep: (step: LessonStep) => void;
  setActiveTemplateType: (type: NodeType) => void;

  setSkillTreeMode: (mode: SkillTreeMode) => void;
  setExpandedModuleId: (id: string | null) => void;
  toggleChapterExpanded: (chapterId: string) => void;
  setChaptersExpanded: (chapterIds: string[], expanded: boolean) => void;
  toggleExperimentalVault: () => void;
  setFilterNodeType: (type: NodeType | null) => void;
  setFilterMasteryState: (state: MasteryState | null) => void;

  setQuickJumpOpen: (open: boolean) => void;
  setSourcesDrawerOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  openCitationModal: (citation: string, page?: number) => void;
  closeCitationModal: () => void;

  toggleFretDrawer: () => void;
  setFretDrawerOpen: (open: boolean) => void;
  setFretDrawerRoot: (root: PitchClass) => void;
  setFretDrawerScaleId: (scaleId: string) => void;
  setFretDrawerFilter: (filter: IntervalFilterMode) => void;
  setFretDrawerLabels: (mode: "degrees" | "notes") => void;
  setFretCount: (count: 15 | 22) => void;

  setThemeMode: (mode: ThemeMode) => void;
  setBackdropBlurPx: (px: number) => void;
  setBackdropDim: (dim: number) => void;
  setCustomBackdropUrl: (url: string | null) => void;

  setInputDeviceId: (id: string) => void;
  setOutputDeviceId: (id: string) => void;
  setInputChannel: (ch: InputChannelMode) => void;
  setInputGainDb: (db: number) => void;
  setDirectMonitorEnabled: (enabled: boolean) => void;
  setSelectedRigId: (rigId: string) => void;
  setDroneRoot: (root: PitchClass) => void;
  setMetronomeBpm: (bpm: number) => void;
  setMetronomeSound: (sound: MetronomeSoundId) => void;
  setMetronomeVolume: (vol: number) => void;
  setTimeSignature: (ts: TimeSignatureId) => void;
  setLoopTurns: (turns: 0 | 1 | 2 | 3 | 4 | 8) => void;

  setMasteryState: (conceptId: string, state: MasteryState) => void;
  markQuizPassed: (conceptId: string) => void;
  setNote: (conceptId: string, note: string) => void;
  addPinnedTake: (take: Omit<PinnedTake, "id" | "createdAt">) => void;
  removePinnedTake: (id: string) => void;
  recordArcadeRound: (
    modeId: string,
    score: number,
    streak: number,
    xpEarned?: number,
  ) => void;
  setArcadeDifficulty: (diff: ArcadeDifficulty) => void;
}

export const useStudioStore = create<StudioState>()(
  persist(
    (set) => ({
      activeView: "skill-tree",
      selectedSubchapterId: "five-basic-chord-forms-contiguous-caged-sequence",
      lastVisitedSubchapterId:
        "five-basic-chord-forms-contiguous-caged-sequence",
      activeLessonStep: "theory",
      activeTemplateType: "Map",

      skillTreeMode: "focused",
      expandedModuleId: "fretboard-architecture-navigation",
      expandedChapterIds: {},
      showExperimentalVault: false,
      filterNodeType: null,
      filterMasteryState: null,

      isQuickJumpOpen: false,
      isSourcesDrawerOpen: false,
      isSettingsOpen: false,
      citationModal: null,

      isFretDrawerOpen: false,
      fretDrawerRoot: "C",
      fretDrawerScaleId: "ionian",
      fretDrawerFilter: "all",
      fretDrawerLabels: "degrees",
      fretCount: 15,

      themeMode: "dark",
      backdropBlurPx: 14,
      backdropDim: 0.56,
      customBackdropUrl: null,

      inputDeviceId: "default",
      outputDeviceId: "default",
      inputChannel: "ch1",
      inputGainDb: 0,
      directMonitorEnabled: true,
      selectedRigId: "none",
      droneRoot: "A",
      metronomeBpm: 92,
      metronomeSound: "wood",
      metronomeVolume: 0.65,
      timeSignature: "4/4",
      loopTurns: 2,

      masteryById: {},
      quizPassedById: {},
      notesById: {},
      songVaultTakes: [],
      arcadeStatsByMode: {},
      arcadeXp: 0,
      arcadeDifficulty: "studio",

      setActiveView: (view) => set({ activeView: view }),
      selectConcept: (id) => set({ selectedSubchapterId: id }),
      selectSubchapter: (id) => set({ selectedSubchapterId: id }),
      openConceptTemplate: (id, preferredType, step = "theory") =>
        set((state) => ({
          selectedSubchapterId: id,
          lastVisitedSubchapterId: id,
          activeView: "template",
          activeLessonStep: step,
          activeTemplateType: preferredType ?? state.activeTemplateType,
          isQuickJumpOpen: false,
        })),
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

      setSkillTreeMode: (mode) => set({ skillTreeMode: mode }),
      setExpandedModuleId: (id) => set({ expandedModuleId: id }),
      toggleChapterExpanded: (chapterId) =>
        set((state) => ({
          expandedChapterIds: {
            ...state.expandedChapterIds,
            [chapterId]: !state.expandedChapterIds[chapterId],
          },
        })),
      setChaptersExpanded: (chapterIds, expanded) =>
        set((state) => {
          const next = { ...state.expandedChapterIds };
          for (const cid of chapterIds) next[cid] = expanded;
          return { expandedChapterIds: next };
        }),
      toggleExperimentalVault: () =>
        set((state) => ({
          showExperimentalVault: !state.showExperimentalVault,
        })),
      setFilterNodeType: (type) => set({ filterNodeType: type }),
      setFilterMasteryState: (mastery) => set({ filterMasteryState: mastery }),

      setQuickJumpOpen: (open) => set({ isQuickJumpOpen: open }),
      setSourcesDrawerOpen: (open) => set({ isSourcesDrawerOpen: open }),
      setSettingsOpen: (open) => set({ isSettingsOpen: open }),
      openCitationModal: (citation, page) =>
        set({ citationModal: { citation, page } }),
      closeCitationModal: () => set({ citationModal: null }),

      toggleFretDrawer: () =>
        set((state) => ({ isFretDrawerOpen: !state.isFretDrawerOpen })),
      setFretDrawerOpen: (open) => set({ isFretDrawerOpen: open }),
      setFretDrawerRoot: (root) => set({ fretDrawerRoot: root }),
      setFretDrawerScaleId: (scaleId) => set({ fretDrawerScaleId: scaleId }),
      setFretDrawerFilter: (filter) => set({ fretDrawerFilter: filter }),
      setFretDrawerLabels: (mode) => set({ fretDrawerLabels: mode }),
      setFretCount: (count) => set({ fretCount: count }),

      setThemeMode: (mode) =>
        set((state) => ({
          themeMode: mode,
          backdropDim:
            mode === "light"
              ? Math.min(state.backdropDim, 0.36)
              : Math.max(state.backdropDim, 0.48),
        })),
      setBackdropBlurPx: (px) => set({ backdropBlurPx: px }),
      setBackdropDim: (dim) => set({ backdropDim: dim }),
      setCustomBackdropUrl: (url) => set({ customBackdropUrl: url }),

      setInputDeviceId: (id) => set({ inputDeviceId: id }),
      setOutputDeviceId: (id) => set({ outputDeviceId: id }),
      setInputChannel: (ch) => set({ inputChannel: ch }),
      setInputGainDb: (db) => set({ inputGainDb: db }),
      setDirectMonitorEnabled: (enabled) =>
        set({ directMonitorEnabled: enabled }),
      setSelectedRigId: (rigId) => set({ selectedRigId: rigId }),
      setDroneRoot: (root) => set({ droneRoot: root }),
      setMetronomeBpm: (bpm) =>
        set({ metronomeBpm: Math.max(40, Math.min(240, bpm)) }),
      setMetronomeSound: (sound) => set({ metronomeSound: sound }),
      setMetronomeVolume: (vol) =>
        set({ metronomeVolume: Math.max(0, Math.min(1, vol)) }),
      setTimeSignature: (ts) => set({ timeSignature: ts }),
      setLoopTurns: (turns) => set({ loopTurns: turns }),

      setMasteryState: (conceptId, masteryState) =>
        set((state) => ({
          masteryById: { ...state.masteryById, [conceptId]: masteryState },
        })),
      markQuizPassed: (conceptId) =>
        set((state) => {
          const current = state.masteryById[conceptId] ?? "not_started";
          const curRank = MASTERY_ORDER.indexOf(current);
          const understoodRank = MASTERY_ORDER.indexOf("understood");
          const nextMastery =
            curRank < understoodRank ? "understood" : current;
          return {
            quizPassedById: { ...state.quizPassedById, [conceptId]: true },
            masteryById: { ...state.masteryById, [conceptId]: nextMastery },
          };
        }),
      setNote: (conceptId, note) =>
        set((state) => ({
          notesById: { ...state.notesById, [conceptId]: note },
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
      recordArcadeRound: (modeId, score, streak, xpEarned = 0) =>
        set((state) => {
          const prev = state.arcadeStatsByMode[modeId] ?? {
            highScore: 0,
            bestStreak: 0,
            roundsPlayed: 0,
          };
          return {
            arcadeXp: state.arcadeXp + xpEarned,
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
      setArcadeDifficulty: (diff) => set({ arcadeDifficulty: diff }),
    }),
    {
      name: "guitar-studio-state-v1",
      partialize: (state) => ({
        lastVisitedSubchapterId: state.lastVisitedSubchapterId,
        selectedSubchapterId: state.selectedSubchapterId,
        skillTreeMode: state.skillTreeMode,
        expandedModuleId: state.expandedModuleId,
        expandedChapterIds: state.expandedChapterIds,
        showExperimentalVault: state.showExperimentalVault,
        fretDrawerRoot: state.fretDrawerRoot,
        fretDrawerScaleId: state.fretDrawerScaleId,
        fretDrawerFilter: state.fretDrawerFilter,
        fretDrawerLabels: state.fretDrawerLabels,
        fretCount: state.fretCount,
        themeMode: state.themeMode,
        backdropBlurPx: state.backdropBlurPx,
        backdropDim: state.backdropDim,
        customBackdropUrl: state.customBackdropUrl,
        inputDeviceId: state.inputDeviceId,
        outputDeviceId: state.outputDeviceId,
        inputChannel: state.inputChannel,
        inputGainDb: state.inputGainDb,
        directMonitorEnabled: state.directMonitorEnabled,
        droneRoot: state.droneRoot,
        metronomeBpm: state.metronomeBpm,
        metronomeSound: state.metronomeSound,
        metronomeVolume: state.metronomeVolume,
        timeSignature: state.timeSignature,
        loopTurns: state.loopTurns,
        masteryById: state.masteryById,
        quizPassedById: state.quizPassedById,
        notesById: state.notesById,
        songVaultTakes: state.songVaultTakes,
        arcadeStatsByMode: state.arcadeStatsByMode,
        arcadeXp: state.arcadeXp,
        arcadeDifficulty: state.arcadeDifficulty,
      }),
    },
  ),
);
