import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  BookOpen,
  Compass,
  Disc3,
  Gamepad2,
  Guitar,
  Image as ImageIcon,
  List,
  Moon,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import {
  curriculum,
  getConceptById,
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
import { GlobalFretDrawer } from "./components/GlobalFretDrawer";
import { SettingsModal } from "./components/SettingsModal";
import { PdfCitationModal } from "./components/PdfCitationModal";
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
    selectConcept,
    lastVisitedSubchapterId,
    openConceptTemplate,
    filterNodeType,
    setFilterNodeType,
    setQuickJumpOpen,
    isSourcesDrawerOpen,
    setSourcesDrawerOpen,
    isFretDrawerOpen,
    toggleFretDrawer,
    setFretDrawerOpen,
    isSettingsOpen,
    setSettingsOpen,
    citationModal,
    closeCitationModal,
    themeMode,
    setThemeMode,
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
  const [roomAnchorRect, setRoomAnchorRect] = useState<DOMRect | null>(null);
  const roomBtnRef = useRef<HTMLButtonElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync root HTML data-theme attribute for global portals and scrollbars
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", themeMode);
  }, [themeMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickJumpOpen(true);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === ",") {
        e.preventDefault();
        setSettingsOpen(!isSettingsOpen);
        return;
      }
      if (inInput) return;

      if (e.key === "Escape") {
        if (citationModal) {
          closeCitationModal();
        } else if (isSettingsOpen) {
          setSettingsOpen(false);
        } else if (isSourcesDrawerOpen) {
          setSourcesDrawerOpen(false);
        } else if (showRoomPopover) {
          setShowRoomPopover(false);
        } else if (isFretDrawerOpen) {
          setFretDrawerOpen(false);
        } else if (activeView === "template") {
          setActiveView("skill-tree");
        }
      } else if (
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        e.key.toLowerCase() === "f"
      ) {
        e.preventDefault();
        toggleFretDrawer();
      } else if (e.key.toLowerCase() === "s" && selectedSubchapterId) {
        e.preventDefault();
        setSourcesDrawerOpen(!isSourcesDrawerOpen);
      } else if (
        e.key === "Enter" &&
        activeView !== "template" &&
        selectedSubchapterId
      ) {
        const ref = getConceptById(selectedSubchapterId);
        if (ref) {
          openConceptTemplate(
            ref.concept.id,
            ref.concept.nodeTypes[0],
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
    isSettingsOpen,
    isFretDrawerOpen,
    citationModal,
    showRoomPopover,
    setActiveView,
    setQuickJumpOpen,
    setSourcesDrawerOpen,
    setSettingsOpen,
    setFretDrawerOpen,
    toggleFretDrawer,
    closeCitationModal,
    openConceptTemplate,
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

  const toggleRoomPopover = () => {
    if (!showRoomPopover && roomBtnRef.current) {
      setRoomAnchorRect(roomBtnRef.current.getBoundingClientRect());
    }
    setShowRoomPopover((v) => !v);
  };

  const selectedRef = selectedSubchapterId
    ? getConceptById(selectedSubchapterId)
    : undefined;
  const lastVisitedRef = lastVisitedSubchapterId
    ? getConceptById(lastVisitedSubchapterId)
    : undefined;

  const selectedMastery = selectedRef
    ? masteryById[selectedRef.concept.id] ?? selectedRef.concept.masteryState
    : "not_started";
  const selectedContent = selectedRef ? getSubchapterContent(selectedRef) : null;

  const defaultBackdrop =
    themeMode === "light" ? "/studio-bg-light.jpg" : "/studio-bg-dark.jpg";
  const backdropSrc = customBackdropUrl || defaultBackdrop;
  const isFullWidthView = activeView === "template" || activeView === "arcade";

  return (
    <div
      data-theme={themeMode}
      style={{
        position: "relative",
        width: "100vw",
        height: "100vh",
        overflow: "hidden",
      }}
    >
      {/* ====================================================================
          IMMERSIVE BLURRED HD STUDIO ROOM BACKDROP (Dark & Light Studio Modes)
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
          filter: `blur(${backdropBlurPx}px) saturate(110%)`,
          transform: "scale(1.06)",
          transition: "filter 220ms ease, background-image 280ms ease",
        }}
      />
      <div
        aria-hidden
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          background:
            themeMode === "light"
              ? `radial-gradient(circle at 50% 35%, rgba(252, 250, 245, ${Math.max(
                  0.12,
                  backdropDim - 0.14,
                )}) 0%, rgba(235, 230, 222, ${Math.min(
                  0.86,
                  backdropDim + 0.16,
                )}) 100%)`
              : `radial-gradient(circle at 50% 35%, rgba(16, 18, 23, ${Math.max(
                  0.22,
                  backdropDim - 0.18,
                )}) 0%, rgba(10, 11, 14, ${Math.min(
                  0.92,
                  backdropDim + 0.18,
                )}) 100%)`,
        }}
      />

      {/* ====================================================================
          FOREGROUND TRANSLUCENT FROSTED-GLASS STUDIO SHELL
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
        {/* Top Studio Header Bar */}
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 18px",
            borderBottom: "1px solid var(--border-etch)",
            background: "var(--bg-header)",
            backdropFilter: "var(--blur-glass)",
            WebkitBackdropFilter: "var(--blur-glass)",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <span className="studio-led studio-led--amber" />
              <span
                style={{
                  fontWeight: 600,
                  fontSize: 14,
                  letterSpacing: "0.14em",
                  color: "var(--accent-silver)",
                  whiteSpace: "nowrap",
                }}
              >
                GUITAR · STUDIO
              </span>
            </div>

            <nav
              style={{
                display: "inline-flex",
                padding: 3,
                borderRadius: 7,
                background: "var(--bg-control)",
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
                  label: `Song Vault (${songVaultTakes.length})`,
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
                      padding: "5px 12px",
                      borderRadius: 5,
                      border: active
                        ? "1px solid var(--border-etch-strong)"
                        : "1px solid transparent",
                      background: active
                        ? "var(--btn-primary-bg)"
                        : "transparent",
                      color: active ? "var(--text-primary)" : "var(--text-muted)",
                      fontSize: 12.5,
                      fontWeight: active ? 600 : 500,
                      cursor: "pointer",
                      transition: "all 130ms ease",
                    }}
                  >
                    <Icon
                      size={13.5}
                      color={active ? "var(--accent-amber)" : "currentColor"}
                    />
                    {label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
            {/* Node Type Filter Pills (Experimental Vault now lives cleanly inside Workshop) */}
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
              </div>
            )}

            {/* Persistent Global Reference Fretboard Drawer Toggle (`Fret ON/OFF`) */}
            <button
              type="button"
              onClick={toggleFretDrawer}
              className={`studio-btn ${isFretDrawerOpen ? "studio-btn--primary" : ""}`}
              title="Slide up interactive reference fretboard from bottom (Shortcut: F)"
              style={{ padding: "5px 11px", fontSize: 12 }}
            >
              <Guitar
                size={13.5}
                color={
                  isFretDrawerOpen ? "var(--accent-amber)" : "var(--accent-teal)"
                }
              />
              <span>Fret {isFretDrawerOpen ? "ON" : "OFF"}</span>
            </button>

            {/* Studio Room Ambience Popover Trigger (Rendered via Portal so never clipped) */}
            <button
              ref={roomBtnRef}
              type="button"
              className="studio-btn"
              onClick={toggleRoomPopover}
              title="Adjust studio lighting mode, room blur, dimmer, or custom photo"
              style={{ padding: "5px 10px", fontSize: 12 }}
            >
              <ImageIcon size={13} color="var(--accent-amber)" />
              Room
            </button>

            <button
              type="button"
              className="studio-btn"
              onClick={() => setQuickJumpOpen(true)}
              style={{ padding: "5px 10px", fontSize: 12 }}
            >
              <Search size={13} />
              <span className="studio-mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                ⌘K
              </span>
            </button>

            {/* Studio Settings Modal Trigger */}
            <button
              type="button"
              className="studio-btn"
              onClick={() => setSettingsOpen(true)}
              title="Audio I/O (Focusrite Ch 1/Ch 2), Appearance & Layout Settings (⌘,)"
              style={{ padding: "5px 10px", fontSize: 12 }}
            >
              <Settings size={13.5} />
              Settings
            </button>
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
          <main
            style={{
              padding: 24,
              paddingBottom: isFretDrawerOpen ? 310 : 28,
              overflowY: "auto",
            }}
          >
            {activeView !== "template" && (
              <div style={{ marginBottom: 16 }}>
                <div
                  className="studio-label"
                  style={{ color: "var(--accent-amber)", marginBottom: 4 }}
                >
                  {curriculum.meta.moduleCount} MODULES ·{" "}
                  {curriculum.meta.chapterCount} CHAPTERS ·{" "}
                  {curriculum.meta.subchapterCount} CONCEPTS ·{" "}
                  {curriculum.meta.bibliographyCount} CANONICAL BOOKS
                </div>
                <h1
                  style={{
                    margin: 0,
                    fontSize: "var(--text-h2)",
                    fontWeight: 600,
                    letterSpacing: "-0.01em",
                  }}
                >
                  {activeView === "skill-tree" && "Curriculum Skill Tree"}
                  {activeView === "index-list" && "Canonical Concept Directory"}
                  {activeView === "arcade" &&
                    "Concept Arcade — Ear, Fretboard & Harmony"}
                  {activeView === "song-vault" &&
                    "Song Vault — Recorded Chord Loops"}
                </h1>
              </div>
            )}

            {activeView === "skill-tree" && <SkillTreeView />}
            {activeView === "index-list" && <IndexListView />}
            {activeView === "arcade" && <ArcadeView />}
            {activeView === "song-vault" && <SongVaultView />}
            {activeView === "template" && <TemplateWorkspace />}
          </main>

          {/* Right Frosted-Glass Inspector Drawer */}
          {!isFullWidthView && (
            <aside
              style={{
                padding: 18,
                borderLeft: "1px solid var(--border-etch)",
                background: "var(--bg-inspector)",
                backdropFilter: "blur(16px)",
                WebkitBackdropFilter: "blur(16px)",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              {lastVisitedRef && (
                <div className="faceplate-card" style={{ padding: 16 }}>
                  <div
                    className="studio-label"
                    style={{ color: "var(--accent-amber)", marginBottom: 6 }}
                  >
                    PICK UP &amp; PLAY
                  </div>
                  <div
                    style={{ fontSize: 15.5, fontWeight: 600, marginBottom: 12 }}
                  >
                    {lastVisitedRef.concept.title}
                  </div>
                  <button
                    type="button"
                    className="studio-btn studio-btn--primary"
                    style={{ width: "100%" }}
                    onClick={() =>
                      openConceptTemplate(
                        lastVisitedRef.concept.id,
                        lastVisitedRef.concept.nodeTypes[0],
                        "theory",
                      )
                    }
                  >
                    Resume Concept (Enter)
                  </button>
                </div>
              )}

              {selectedRef && selectedContent && (
                <div
                  className="glass-panel"
                  style={{
                    padding: 18,
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                  }}
                >
                  <div>
                    <div className="studio-label" style={{ marginBottom: 4 }}>
                      {selectedRef.moduleTitle} › {selectedRef.chapterTitle}
                    </div>
                    <div style={{ fontSize: 17, fontWeight: 600 }}>
                      {selectedRef.concept.title}
                    </div>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {selectedRef.concept.nodeTypes.map((nt) => (
                      <span
                        key={nt}
                        className="studio-label"
                        style={{
                          color: accentForNodeType(nt),
                          border: "1px solid var(--border-etch-strong)",
                          background: "var(--btn-bg)",
                          padding: "2px 8px",
                          borderRadius: 4,
                        }}
                      >
                        {nt}
                      </span>
                    ))}
                  </div>

                  <p
                    style={{
                      margin: 0,
                      fontSize: 14,
                      color: "var(--text-secondary)",
                      lineHeight: 1.55,
                    }}
                  >
                    {selectedContent.coreTakeaway}
                  </p>

                  <div>
                    <div className="studio-label" style={{ marginBottom: 6 }}>
                      CONCEPT MASTERY
                    </div>
                    <MasteryRing
                      state={selectedMastery}
                      onChange={(next) =>
                        setMasteryState(selectedRef.concept.id, next)
                      }
                    />
                  </div>

                  {selectedRef.concept.suggestedFoundation.length > 0 && (
                    <div>
                      <div className="studio-label" style={{ marginBottom: 5 }}>
                        SUGGESTED FOUNDATION
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                        {selectedRef.concept.suggestedFoundation.map(
                          (label) => {
                            const resolved = resolveLinkLabel(label);
                            return (
                              <button
                                key={label}
                                type="button"
                                className="studio-btn"
                                style={{
                                  fontSize: 12,
                                  padding: "4px 8px",
                                  borderStyle: "dashed",
                                }}
                                onClick={() =>
                                  resolved && selectConcept(resolved.concept.id)
                                }
                              >
                                ← {label}
                              </button>
                            );
                          },
                        )}
                      </div>
                    </div>
                  )}

                  <div
                    style={{
                      marginTop: "auto",
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    <button
                      type="button"
                      className="studio-btn"
                      style={{
                        width: "100%",
                        justifyContent: "space-between",
                      }}
                      onClick={() => setSourcesDrawerOpen(true)}
                    >
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <BookOpen size={13.5} color="var(--accent-amber)" />
                        <span
                          className="studio-mono"
                          style={{ fontSize: 12 }}
                        >
                          Sources ({selectedRef.concept.sources.length})
                        </span>
                      </span>
                      <span className="studio-label">OPEN (S)</span>
                    </button>

                    <button
                      type="button"
                      className="studio-btn studio-btn--primary"
                      style={{ width: "100%", padding: "10px 14px" }}
                      onClick={() =>
                        openConceptTemplate(
                          selectedRef.concept.id,
                          selectedRef.concept.nodeTypes[0],
                          "theory",
                        )
                      }
                    >
                      Open 5-Step Concept →
                    </button>
                  </div>
                </div>
              )}
            </aside>
          )}
        </div>

        {/* Persistent Global Bottom-Slide Reference Fretboard Drawer */}
        <GlobalFretDrawer />

        {/* Persistent Bottom Studio Rack Dock */}
        <BottomRackDock />

        <QuickJumpModal />
        <SourcesDrawer />
        <SettingsModal />
        <PdfCitationModal />
      </div>

      {/* ====================================================================
          PORTAL ROOM AMBIENCE POPOVER (Never trapped behind main/header stacking)
         ==================================================================== */}
      {showRoomPopover &&
        createPortal(
          <>
            <div
              onClick={() => setShowRoomPopover(false)}
              style={{
                position: "fixed",
                inset: 0,
                zIndex: 9990,
                background: "transparent",
              }}
            />
            <div
              className="portal-popover"
              style={{
                position: "fixed",
                top: (roomAnchorRect?.bottom ?? 50) + 8,
                right: Math.max(
                  16,
                  window.innerWidth - (roomAnchorRect?.right ?? window.innerWidth - 18),
                ),
                width: 316,
                padding: 16,
                zIndex: 9999,
                display: "flex",
                flexDirection: "column",
                gap: 13,
              }}
            >
              <div
                className="studio-label"
                style={{ color: "var(--accent-amber)" }}
              >
                STUDIO ROOM &amp; LIGHTING MODE
              </div>

              {/* Dark vs Light Studio Switcher */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                <button
                  type="button"
                  onClick={() => setThemeMode("dark")}
                  className={`studio-btn ${themeMode === "dark" ? "studio-btn--primary" : ""}`}
                  style={{ fontSize: 12 }}
                >
                  <Moon size={13} />
                  Dark Studio
                </button>
                <button
                  type="button"
                  onClick={() => setThemeMode("light")}
                  className={`studio-btn ${themeMode === "light" ? "studio-btn--primary" : ""}`}
                  style={{ fontSize: 12 }}
                >
                  <Sun size={13} />
                  Light Studio
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12.5,
                  }}
                >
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
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12.5,
                  }}
                >
                  <span>Room Dimmer</span>
                  <span className="studio-mono">
                    {Math.round(backdropDim * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.12}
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
                  className="studio-btn"
                  style={{ flex: 1, fontSize: 12 }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Custom Room Photo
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
          </>,
          document.body,
        )}
    </div>
  );
}
