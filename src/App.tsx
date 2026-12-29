import { useEffect } from "react";
import { BookOpen, Compass, Disc3, List, Search, Sparkles } from "lucide-react";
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
import { SourcesDrawer } from "./components/SourcesDrawer";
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
    masteryById,
    setMasteryState,
    songVaultTakes,
  } = useStudioStore();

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
        } else if (activeView === "template") {
          setActiveView("skill-tree");
        }
      } else if (e.key.toLowerCase() === "s" && selectedSubchapterId) {
        e.preventDefault();
        setSourcesDrawerOpen(!isSourcesDrawerOpen);
      } else if (e.key === "Enter" && activeView !== "template" && selectedSubchapterId) {
        const ref = getSubchapterById(selectedSubchapterId);
        if (ref) {
          openSubchapterTemplate(ref.subchapter.id, ref.subchapter.nodeTypes[0]);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeView,
    selectedSubchapterId,
    isSourcesDrawerOpen,
    setActiveView,
    setQuickJumpOpen,
    setSourcesDrawerOpen,
    openSubchapterTemplate,
  ]);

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

  return (
    <div
      style={{
        display: "grid",
        gridTemplateRows: "var(--header-height) 1fr var(--dock-height)",
        height: "100vh",
        background: "var(--bg-chassis)",
      }}
    >
      {/* Top Studio Header Bar (52px) */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 20px",
          borderBottom: "1px solid var(--border-etch)",
          background: "var(--bg-panel)",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="studio-led studio-led--green" />
            <span style={{ fontWeight: 700, fontSize: 16, letterSpacing: "0.04em" }}>
              GUITAR STUDIO
            </span>
          </div>

          <nav style={{ display: "flex", gap: 6 }}>
            {[
              { id: "skill-tree", label: "Skill Tree", icon: Compass },
              { id: "index-list", label: "Index List", icon: List },
              { id: "song-vault", label: `Song Vault (${songVaultTakes.length})`, icon: Disc3 },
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
                    gap: 7,
                    padding: "6px 12px",
                    borderRadius: "var(--radius-sm)",
                    border: `1px solid ${active ? "var(--accent-teal)" : "transparent"}`,
                    background: active ? "rgba(58, 161, 158, 0.14)" : "transparent",
                    color: active ? "var(--text-primary)" : "var(--text-muted)",
                    fontFamily: "var(--font-label)",
                    fontSize: 13,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                  }}
                >
                  <Icon size={14} />
                  {label}
                </button>
              );
            })}
          </nav>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Node Type Filter Pills */}
          <div style={{ display: "flex", gap: 4 }}>
            {NODE_TYPES.map((nt) => {
              const active = filterNodeType === nt;
              const col = accentForNodeType(nt);
              return (
                <button
                  key={nt}
                  type="button"
                  onClick={() => setFilterNodeType(active ? null : nt)}
                  style={{
                    padding: "4px 9px",
                    borderRadius: 4,
                    border: `1px solid ${active ? col : "var(--border-etch)"}`,
                    background: active ? "var(--bg-panel-elevated)" : "transparent",
                    color: active ? col : "var(--text-muted)",
                    fontFamily: "var(--font-label)",
                    fontSize: 11,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                  }}
                >
                  {nt}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={toggleExperimentalVault}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "5px 10px",
              borderRadius: 4,
              border: `1px solid ${showExperimentalVault ? "var(--accent-amber)" : "var(--border-etch)"}`,
              background: "transparent",
              color: showExperimentalVault ? "var(--accent-amber)" : "var(--text-muted)",
              fontFamily: "var(--font-label)",
              fontSize: 11,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            <Sparkles size={12} />
            Vault
          </button>

          <button
            type="button"
            onClick={() => setQuickJumpOpen(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "5px 12px",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border-etch)",
              background: "var(--bg-chassis)",
              color: "var(--text-secondary)",
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            <Search size={13} />
            <span>Jump</span>
            <span className="studio-mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
              ⌘K
            </span>
          </button>
        </div>
      </header>

      {/* Main Workspace + Right Inspector Drawer */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr var(--inspector-width)",
          overflow: "hidden",
        }}
      >
        <main style={{ padding: 28, overflowY: "auto" }}>
          <div className="studio-label" style={{ marginBottom: 8 }}>
            NON-LINEAR SKILL TREE · {curriculum.meta.moduleCount} MODULES · {curriculum.meta.subchapterCount} SUBCHAPTERS · {curriculum.meta.bibliographyCount} BOOKS
          </div>
          <h1 style={{ margin: "0 0 20px", fontSize: "var(--text-h2)", fontWeight: 600 }}>
            {activeView === "skill-tree" && "Select Any Module to Explore"}
            {activeView === "index-list" && "Canonical Index Directory"}
            {activeView === "song-vault" && "Song Vault — Pinned Takes"}
            {activeView === "template" && (selectedRef?.subchapter.title ?? "Practice Workspace")}
          </h1>

          {/* Active Main Workspace */}
          {activeView === "skill-tree" && <SkillTreeView />}
          {activeView === "index-list" && <IndexListView />}
          {activeView === "song-vault" && (
            <div style={{ color: "var(--text-muted)", fontSize: 15 }}>
              Record chord loops in the bottom rack (Milestone 3) and pin takes to populate your Song Vault.
            </div>
          )}
          {activeView === "template" && selectedRef && (
            <div
              style={{
                padding: 24,
                borderRadius: "var(--radius-md)",
                background: "var(--bg-panel)",
                border: "1px solid var(--border-etch)",
              }}
            >
              <div className="studio-label" style={{ color: "var(--accent-teal)", marginBottom: 6 }}>
                PRACTICE TEMPLATE PREVIEW (MILESTONE 4)
              </div>
              <p style={{ margin: "0 0 12px", fontSize: 15 }}>
                {selectedContent?.guitarPrompt}
              </p>
              <button
                type="button"
                onClick={() => setActiveView("skill-tree")}
                style={{
                  padding: "7px 12px",
                  borderRadius: "var(--radius-sm)",
                  border: "1px solid var(--border-etch)",
                  background: "var(--bg-chassis)",
                  color: "var(--text-primary)",
                  cursor: "pointer",
                }}
              >
                ← Back to Skill Tree (Esc)
              </button>
            </div>
          )}
        </main>

        {/* Right Cream Faceplate Inspector Drawer (340px) */}
        <aside
          style={{
            padding: 18,
            borderLeft: "1px solid var(--border-etch)",
            background: "var(--bg-chassis)",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          {/* Pick Up & Play Card (Zero Timers, Zero Streaks) */}
          {lastVisitedRef && (
            <div className="faceplate-card" style={{ padding: 16 }}>
              <div className="studio-label" style={{ color: "var(--text-on-cream-muted)", marginBottom: 6 }}>
                PICK UP &amp; PLAY
              </div>
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 10 }}>
                {lastVisitedRef.subchapter.title}
              </div>
              <button
                type="button"
                onClick={() =>
                  openSubchapterTemplate(
                    lastVisitedRef.subchapter.id,
                    lastVisitedRef.subchapter.nodeTypes[0],
                  )
                }
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: "var(--radius-sm)",
                  border: "none",
                  background: "var(--bg-chassis)",
                  color: "var(--text-primary)",
                  fontFamily: "var(--font-label)",
                  fontSize: 13,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  cursor: "pointer",
                }}
              >
                Resume (Enter)
              </button>
            </div>
          )}

          {/* Selected Node Inspector */}
          {selectedRef && selectedContent && (
            <div className="faceplate-card" style={{ padding: 16, flex: 1 }}>
              <div className="studio-label" style={{ color: "var(--text-on-cream-muted)", marginBottom: 4 }}>
                {selectedRef.moduleTitle}
              </div>
              <div style={{ fontSize: 17, fontWeight: 600, marginBottom: 10 }}>
                {selectedRef.subchapter.title}
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
                {selectedRef.subchapter.nodeTypes.map((nt) => (
                  <span
                    key={nt}
                    className="studio-label"
                    style={{
                      color: "var(--text-on-cream)",
                      background: "var(--bg-faceplate-muted)",
                      borderLeft: `3px solid ${accentForNodeType(nt)}`,
                      padding: "2px 8px",
                      borderRadius: 3,
                    }}
                  >
                    {nt}
                  </span>
                ))}
                {selectedRef.subchapter.guitarAdaptation && (
                  <span
                    className="studio-label"
                    style={{
                      color: "var(--accent-coral)",
                      border: "1px solid var(--accent-coral)",
                      padding: "2px 7px",
                      borderRadius: 3,
                    }}
                  >
                    Guitar Adaptation
                  </span>
                )}
              </div>

              <p style={{ margin: "0 0 14px", fontSize: 14, color: "var(--text-on-cream-muted)" }}>
                {selectedContent.coreTakeaway}
              </p>

              <div style={{ marginBottom: 14 }}>
                <div className="studio-label" style={{ color: "var(--text-on-cream-muted)", marginBottom: 6 }}>
                  MASTERY STATE
                </div>
                <MasteryRing
                  state={selectedMastery}
                  onLightSurface
                  onChange={(next) => setMasteryState(selectedRef.subchapter.id, next)}
                />
              </div>

              {selectedRef.subchapter.suggestedFoundation.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <div className="studio-label" style={{ color: "var(--text-on-cream-muted)", marginBottom: 4 }}>
                    SUGGESTED FOUNDATION
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                    {selectedRef.subchapter.suggestedFoundation.map((label) => {
                      const resolved = resolveLinkLabel(label);
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => resolved && selectSubchapter(resolved.subchapter.id)}
                          style={{
                            padding: "3px 8px",
                            fontSize: 12,
                            borderRadius: 4,
                            border: "1px dashed var(--accent-amber)",
                            background: "transparent",
                            color: "var(--text-on-cream)",
                            cursor: resolved ? "pointer" : "default",
                          }}
                        >
                          ← {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setSourcesDrawerOpen(true)}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 6,
                  fontSize: 12,
                  color: "var(--text-on-cream)",
                  background: "var(--bg-faceplate-muted)",
                  border: "1px solid var(--border-etch-light)",
                  borderRadius: "var(--radius-sm)",
                  padding: "9px 12px",
                  cursor: "pointer",
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <BookOpen size={14} color="var(--accent-teal)" />
                  <span className="studio-mono">
                    Sources ({selectedRef.subchapter.sources.length})
                  </span>
                </span>
                <span className="studio-label" style={{ color: "var(--text-on-cream-muted)" }}>
                  OPEN (S)
                </span>
              </button>
            </div>
          )}
        </aside>
      </div>

      {/* Persistent Bottom Studio Rack Dock (76px — Wired in Milestone 3) */}
      <footer
        className="hardware-grain"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 24px",
          borderTop: "1px solid var(--border-etch)",
          background: "var(--bg-panel)",
          boxShadow: "var(--shadow-rack)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="studio-led studio-led--amber" />
          <span className="studio-label" style={{ color: "var(--text-primary)" }}>
            SIGNAL RIG · ARCHETYPE: CORY WONG (COMPANION MODE READY)
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="studio-led studio-led--coral" />
          <span className="studio-label" style={{ color: "var(--text-primary)" }}>
            1-BUTTON PCM CHORD LOOPER (R / SPACE)
          </span>
        </div>
      </footer>

      <QuickJumpModal />
      <SourcesDrawer />
    </div>
  );
}
