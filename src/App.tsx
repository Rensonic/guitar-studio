import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Compass,
  Disc3,
  Gamepad2,
  Image as ImageIcon,
  List,
  Search,
  Sparkles,
} from "lucide-react";
import {
  curriculum,
  getSubchapterById,
  resolveLinkLabel,
} from "./data/curriculumLoader";
import { getSubchapterContent } from "./data/contentLoader";
import { useStudioStore } from "./store/useStudioStore";
import { MasteryRing } from "./components/MasteryRing";
import { QuickJumpModal } from "./components/QuickJumpModal";
import { SkillTreeView } from "./components/SkillTreeView";
import { IndexListView } from "./components/IndexListView";
import { ArcadeView } from "./components/ArcadeView";
import { SourcesDrawer } from "./components/SourcesDrawer";
import { BottomRackDock } from "./components/BottomRackDock";
import { TemplateWorkspace } from "./components/TemplateWorkspace";
import { SongVaultView } from "./components/SongVaultView";
import type { NodeType } from "./types/curriculum";

const NODE_TYPES: NodeType[] = ["Map", "Ear / Voice", "Voicing", "Workshop"];

function accentForNodeType(type: NodeType): string {
  switch (type) {
    case "Map":
      return "var(--accent-teal)";
    case "Ear / Voice":
      return "var(--accent-blue)";
    case "Voicing":
      return "var(--accent-amber)";
    case "Workshop":
      return "var(--accent-coral)";
  }
}

export default function App() {
  const {
    activeView,
    setActiveView,
    selectedSubchapterId,
    selectSubchapter,
    lastVisitedSubchapterId,
    openSubchapterTemplate,
    showExperimentalVault,
    toggleExperimentalVault,
    filterNodeType,
    setFilterNodeType,
    setQuickJumpOpen,
    isSourcesDrawerOpen,
    setSourcesDrawerOpen,
    backdropBlurPx,
    setBackdropBlurPx,
    backdropDim,
    setBackdropDim,
    customBackdropUrl,
    setCustomBackdropUrl,
    masteryById,
    setMasteryState,
    songVaultTakes,
  } = useStudioStore();

  const [showRoomPopover, setShowRoomPopover] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickJumpOpen(true);
        return;
      }
      if (inInput) return;

      if (e.key === "Escape") {
        if (isSourcesDrawerOpen) {
          setSourcesDrawerOpen(false);
        } else if (showRoomPopover) {
          setShowRoomPopover(false);
        } else if (activeView === "template") {
          setActiveView("skill-tree");
        }
      } else if (e.key.toLowerCase() === "s" && selectedSubchapterId) {
        e.preventDefault();
        setSourcesDrawerOpen(!isSourcesDrawerOpen);
      } else if (e.key === "Enter" && activeView !== "template" && selectedSubchapterId) {
        const ref = getSubchapterById(selectedSubchapterId);
        if (ref) {
          openSubchapterTemplate(
            ref.subchapter.id,
            ref.subchapter.nodeTypes[0],
            "theory",
          );
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeView,
    selectedSubchapterId,
    isSourcesDrawerOpen,
    showRoomPopover,
    setActiveView,
    setQuickJumpOpen,
    setSourcesDrawerOpen,
    openSubchapterTemplate,
  ]);

  const handlePhotoUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCustomBackdropUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const selectedRef = selectedSubchapterId
    ? getSubchapterById(selectedSubchapterId)
    : undefined;
  const lastVisitedRef = lastVisitedSubchapterId
    ? getSubchapterById(lastVisitedSubchapterId)
    : undefined;

  const selectedMastery = selectedRef
    ? masteryById[selectedRef.subchapter.id] ?? selectedRef.subchapter.masteryState
    : "not_started";
  const selectedContent = selectedRef ? getSubchapterContent(selectedRef) : null;

  const backdropSrc = customBackdropUrl || "/studio-bg.jpg";
  const isFullWidthView = activeView === "template" || activeView === "arcade";

  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh", overflow: "hidden" }}>
      {/* ====================================================================
          IMMERSIVE BLURRED HD STUDIO ROOM BACKDROP (Archetype: John Mayer X)
         ==================================================================== */}
      <div
        aria-hidden
        style={{
          position: "fixed",
          inset: -32,
          zIndex: 0,
          backgroundImage: `url("${backdropSrc}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: `blur(${backdropBlurPx}px) saturate(112%)`,
          transform: "scale(1.06)",
          transition: "filter 220ms ease",
        }}
      />
      <div
        aria-hidden
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          background: `radial-gradient(circle at 50% 35%, rgba(16, 18, 23, ${Math.max(
            0.25,
            backdropDim - 0.18,
          )}) 0%, rgba(10, 11, 14, ${Math.min(0.92, backdropDim + 0.18)}) 100%)`,
        }}
      />

      {/* ====================================================================
          FOREGROUND TRANSLUCENT SMOKED-GLASS STUDIO SHELL
         ==================================================================== */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "grid",
          gridTemplateRows: "var(--header-height) 1fr var(--dock-height)",
          height: "100vh",
        }}
      >
        {/* Top Studio Header Bar (Archetype X Precision Bar) */}
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 20px",
            borderBottom: "1px solid var(--border-etch)",
            background: "rgba(15, 17, 21, 0.76)",
            backdropFilter: "var(--blur-glass)",
            WebkitBackdropFilter: "var(--blur-glass)",
            boxShadow: "inset 0 -1px 0 rgba(0,0,0,0.45)",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span className="studio-led studio-led--amber" />
              <span
                style={{
                  fontWeight: 600,
                  fontSize: 14.5,
                  letterSpacing: "0.14em",
                  color: "var(--accent-silver)",
                }}
              >
                ARCHETYPE · STUDIO
              </span>
            </div>

            <nav
              style={{
                display: "inline-flex",
                padding: 3,
                borderRadius: 7,
                background: "rgba(0, 0, 0, 0.32)",
                border: "1px solid var(--border-etch)",
                gap: 3,
              }}
            >
              {[
                { id: "skill-tree", label: "Skill Tree", icon: Compass },
                { id: "index-list", label: "Index", icon: List },
                { id: "arcade", label: "Arcade", icon: Gamepad2 },
                {
                  id: "song-vault",
                  label: `Vault (${songVaultTakes.length})`,
                  icon: Disc3,
                },
              ].map(({ id, label, icon: Icon }) => {
                const active = activeView === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveView(id as typeof activeView)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "5px 13px",
                      borderRadius: 5,
                      border: active
                        ? "1px solid rgba(255, 255, 255, 0.16)"
                        : "1px solid transparent",
                      background: active
                        ? "rgba(255, 255, 255, 0.1)"
                        : "transparent",
                      color: active ? "var(--text-primary)" : "var(--text-muted)",
                      fontSize: 12.5,
                      fontWeight: active ? 600 : 500,
                      cursor: "pointer",
                      transition: "all 130ms ease",
                    }}
                  >
                    <Icon size={13.5} color={active ? "var(--accent-amber)" : "currentColor"} />
                    {label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, position: "relative" }}>
            {/* Node Type Filter Pills */}
            {(activeView === "skill-tree" || activeView === "index-list") && (
              <div style={{ display: "flex", gap: 4 }}>
                {NODE_TYPES.map((nt) => {
                  const active = filterNodeType === nt;
                  const col = accentForNodeType(nt);
                  return (
                    <button
                      key={nt}
                      type="button"
                      onClick={() => setFilterNodeType(active ? null : nt)}
                      className="studio-btn"
                      style={{
                        padding: "4px 9px",
                        fontSize: 11.5,
                        borderColor: active ? col : "var(--border-etch)",
                        color: active ? col : "var(--text-muted)",
                      }}
                    >
                      {nt}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={toggleExperimentalVault}
                  className="studio-btn"
                  style={{
                    padding: "4px 9px",
                    fontSize: 11.5,
                    borderColor: showExperimentalVault
                      ? "var(--accent-amber)"
                      : "var(--border-etch)",
                    color: showExperimentalVault
                      ? "var(--accent-amber)"
                      : "var(--text-muted)",
                  }}
                >
                  <Sparkles size={11.5} />
                  Exp. Vault
                </button>
              </div>
            )}

            {/* Studio Room Ambience Control */}
            <button
              type="button"
              className="studio-btn"
              onClick={() => setShowRoomPopover((v) => !v)}
              title="Adjust studio room backdrop blur, dim, or load your own photo"
              style={{ padding: "5px 10px", fontSize: 12 }}
            >
              <ImageIcon size={13} color="var(--accent-amber)" />
              Room
            </button>

            <button
              type="button"
              className="studio-btn"
              onClick={() => setQuickJumpOpen(true)}
              style={{ padding: "5px 11px", fontSize: 12.5 }}
            >
              <Search size={13} />
              <span>Search</span>
              <span className="studio-mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                ⌘K
              </span>
            </button>

            {/* Studio Room Backdrop Popover */}
            {showRoomPopover && (
              <div
                className="faceplate-card"
                style={{
                  position: "absolute",
                  top: 44,
                  right: 0,
                  width: 300,
                  padding: 16,
                  zIndex: 95,
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                <div className="studio-label" style={{ color: "var(--accent-amber)" }}>
                  STUDIO ROOM AMBIENCE
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                    <span>Depth Blur</span>
                    <span className="studio-mono">{backdropBlurPx}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={28}
                    value={backdropBlurPx}
                    onChange={(e) => setBackdropBlurPx(Number(e.target.value))}
                    style={{ accentColor: "var(--accent-amber)" }}
                  />
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                    <span>Room Dimmer</span>
                    <span className="studio-mono">{Math.round(backdropDim * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={0.88}
                    step={0.02}
                    value={backdropDim}
                    onChange={(e) => setBackdropDim(Number(e.target.value))}
                    style={{ accentColor: "var(--accent-amber)" }}
                  />
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                />

                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="studio-btn studio-btn--primary"
                    style={{ flex: 1, fontSize: 12 }}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Upload Room Photo
                  </button>
                  {customBackdropUrl && (
                    <button
                      type="button"
                      className="studio-btn"
                      style={{ fontSize: 12 }}
                      onClick={() => setCustomBackdropUrl(null)}
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Main Workspace + Optional Right Inspector Drawer */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isFullWidthView
              ? "1fr"
              : "1fr var(--inspector-width)",
            overflow: "hidden",
          }}
        >
          <main style={{ padding: 24, overflowY: "auto" }}>
            {activeView !== "template" && (
              <div style={{ marginBottom: 18 }}>
                <div className="studio-label" style={{ color: "var(--accent-amber)", marginBottom: 4 }}>
                  {curriculum.meta.moduleCount} MODULES · {curriculum.meta.subchapterCount} CONCEPTS · {curriculum.meta.bibliographyCount} CANONICAL BOOKS
                </div>
                <h1 style={{ margin: 0, fontSize: "var(--text-h2)", fontWeight: 600, letterSpacing: "-0.01em" }}>
                  {activeView === "skill-tree" && "Curriculum Skill Tree"}
                  {activeView === "index-list" && "Canonical Concept Directory"}
                  {activeView === "arcade" && "Concept Arcade — Ear, Fretboard & Harmony"}
                  {activeView === "song-vault" && "Song Vault — Recorded Chord Loops"}
                </h1>
              </div>
            )}

            {activeView === "skill-tree" && <SkillTreeView />}
            {activeView === "index-list" && <IndexListView />}
            {activeView === "arcade" && <ArcadeView />}
            {activeView === "song-vault" && <SongVaultView />}
            {activeView === "template" && <TemplateWorkspace />}
          </main>

          {/* Right Smoked-Glass Inspector Drawer (Shown on Skill Tree / Index / Vault) */}
          {!isFullWidthView && (
            <aside
              style={{
                padding: 18,
                borderLeft: "1px solid var(--border-etch)",
                background: "rgba(12, 14, 18, 0.42)",
                backdropFilter: "blur(14px)",
                WebkitBackdropFilter: "blur(14px)",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              {lastVisitedRef && (
                <div className="faceplate-card" style={{ padding: 16 }}>
                  <div className="studio-label" style={{ color: "var(--accent-amber)", marginBottom: 6 }}>
                    PICK UP &amp; PLAY
                  </div>
                  <div style={{ fontSize: 15.5, fontWeight: 600, marginBottom: 12 }}>
                    {lastVisitedRef.subchapter.title}
                  </div>
                  <button
                    type="button"
                    className="studio-btn studio-btn--primary"
                    style={{ width: "100%" }}
                    onClick={() =>
                      openSubchapterTemplate(
                        lastVisitedRef.subchapter.id,
                        lastVisitedRef.subchapter.nodeTypes[0],
                        "theory",
                      )
                    }
                  >
                    Resume Lesson (Enter)
                  </button>
                </div>
              )}

              {selectedRef && selectedContent && (
                <div className="glass-panel" style={{ padding: 18, flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
                  <div>
                    <div className="studio-label" style={{ marginBottom: 4 }}>
                      {selectedRef.moduleTitle}
                    </div>
                    <div style={{ fontSize: 17, fontWeight: 600 }}>
                      {selectedRef.subchapter.title}
                    </div>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {selectedRef.subchapter.nodeTypes.map((nt) => (
                      <span
                        key={nt}
                        className="studio-label"
                        style={{
                          color: accentForNodeType(nt),
                          border: "1px solid var(--border-etch-strong)",
                          background: "rgba(255,255,255,0.03)",
                          padding: "2px 8px",
                          borderRadius: 4,
                        }}
                      >
                        {nt}
                      </span>
                    ))}
                  </div>

                  <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55 }}>
                    {selectedContent.coreTakeaway}
                  </p>

                  <div>
                    <div className="studio-label" style={{ marginBottom: 6 }}>
                      MASTERY PROGRESS
                    </div>
                    <MasteryRing
                      state={selectedMastery}
                      onChange={(next) => setMasteryState(selectedRef.subchapter.id, next)}
                    />
                  </div>

                  {selectedRef.subchapter.suggestedFoundation.length > 0 && (
                    <div>
                      <div className="studio-label" style={{ marginBottom: 5 }}>
                        SUGGESTED FOUNDATION
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                        {selectedRef.subchapter.suggestedFoundation.map((label) => {
                          const resolved = resolveLinkLabel(label);
                          return (
                            <button
                              key={label}
                              type="button"
                              className="studio-btn"
                              style={{ fontSize: 12, padding: "4px 8px", borderStyle: "dashed" }}
                              onClick={() => resolved && selectSubchapter(resolved.subchapter.id)}
                            >
                              ← {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
                    <button
                      type="button"
                      className="studio-btn"
                      style={{ width: "100%", justifyContent: "space-between" }}
                      onClick={() => setSourcesDrawerOpen(true)}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <BookOpen size={13.5} color="var(--accent-amber)" />
                        <span className="studio-mono" style={{ fontSize: 12 }}>
                          Sources ({selectedRef.subchapter.sources.length})
                        </span>
                      </span>
                      <span className="studio-label">OPEN (S)</span>
                    </button>

                    <button
                      type="button"
                      className="studio-btn studio-btn--primary"
                      style={{ width: "100%", padding: "10px 14px" }}
                      onClick={() =>
                        openSubchapterTemplate(
                          selectedRef.subchapter.id,
                          selectedRef.subchapter.nodeTypes[0],
                          "theory",
                        )
                      }
                    >
                      Start 5-Step Lesson →
                    </button>
                  </div>
                </div>
              )}
            </aside>
          )}
        </div>

        {/* Persistent Bottom Studio Rack Dock */}
        <BottomRackDock />

        <QuickJumpModal />
        <SourcesDrawer />
      </div>
    </div>
  );
}
