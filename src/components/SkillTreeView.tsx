import { useMemo, useState } from "react";
import { ArrowRight, ChevronDown, ChevronRight, CornerDownRight } from "lucide-react";
import {
  getAllModules,
  getSubchapterById,
  resolveLinkLabel,
} from "../data/curriculumLoader";
import { useStudioStore } from "../store/useStudioStore";
import type { MasteryState, Module, NodeType } from "../types/curriculum";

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

function masteryScore(state: MasteryState): number {
  switch (state) {
    case "understood":
      return 1;
    case "heard":
      return 2;
    case "on_the_fretboard":
      return 3;
    case "applied_in_a_song":
      return 4;
    default:
      return 0;
  }
}

function ModuleProgressRing({ pct }: { pct: number }) {
  const size = 38;
  const stroke = 4;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--border-etch)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--accent-amber)"
        strokeWidth={stroke}
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text
        x={size / 2}
        y={size / 2 + 4}
        textAnchor="middle"
        fontSize={10}
        fontFamily="var(--font-mono)"
        fill="var(--text-secondary)"
      >
        {Math.round(pct)}%
      </text>
    </svg>
  );
}

export function SkillTreeView() {
  const {
    showExperimentalVault,
    filterNodeType,
    filterMasteryState,
    expandedModuleId,
    setExpandedModuleId,
    selectedSubchapterId,
    selectSubchapter,
    openSubchapterTemplate,
    masteryById,
  } = useStudioStore();

  const [hoveredSubId, setHoveredSubId] = useState<string | null>(null);
  const modules = getAllModules(showExperimentalVault);

  const activeFocusId = hoveredSubId ?? selectedSubchapterId;

  /** Precompute illuminated patch-cable targets for the focused subchapter */
  const cableTargets = useMemo(() => {
    const foundations = new Set<string>();
    const connections = new Set<string>();
    if (!activeFocusId) return { foundations, connections };
    const ref = getSubchapterById(activeFocusId);
    if (!ref) return { foundations, connections };

    for (const label of ref.subchapter.suggestedFoundation) {
      const target = resolveLinkLabel(label);
      if (target) foundations.add(target.subchapter.id);
    }
    for (const label of ref.subchapter.connectsTo) {
      const target = resolveLinkLabel(label);
      if (target) connections.add(target.subchapter.id);
    }
    return { foundations, connections };
  }, [activeFocusId]);

  const computeModulePct = (mod: Module) => {
    const subs = mod.chapters.flatMap((c) => c.subchapters);
    if (subs.length === 0) return 0;
    const total = subs.reduce(
      (acc, s) => acc + masteryScore(masteryById[s.id] ?? s.masteryState),
      0,
    );
    return (total / (subs.length * 4)) * 100;
  };

  const jumpToSubchapter = (subId: string) => {
    const target = getSubchapterById(subId);
    if (!target) return;
    setExpandedModuleId(target.moduleId);
    selectSubchapter(target.subchapter.id);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Patch-Cable Legend Bar */}
      <div
        className="glass-panel"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <span className="studio-label" style={{ color: "var(--text-primary)" }}>
            OPEN-WORLD SKILL TREE · NO LOCKS · NO NUMBERING
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--accent-amber)" }}>
            <span style={{ borderTop: "2px dashed var(--accent-amber)", width: 18, display: "inline-block" }} />
            Suggested Foundation
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--accent-teal)" }}>
            <span style={{ borderTop: "2px solid var(--accent-teal)", width: 18, display: "inline-block" }} />
            Connects To
          </span>
        </div>
        {expandedModuleId && (
          <button
            type="button"
            onClick={() => setExpandedModuleId(null)}
            style={{
              padding: "4px 10px",
              borderRadius: 4,
              border: "1px solid var(--border-etch)",
              background: "var(--bg-chassis)",
              color: "var(--text-secondary)",
              fontFamily: "var(--font-label)",
              fontSize: 11,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            Collapse Module
          </button>
        )}
      </div>

      {/* 2-Level Semantic Zoom Module Rack Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 14,
        }}
      >
        {modules.map((mod) => {
          const allSubs = mod.chapters.flatMap((c) => c.subchapters);
          const matchingSubs = allSubs.filter((s) => {
            const mState = masteryById[s.id] ?? s.masteryState;
            if (filterNodeType && !s.nodeTypes.includes(filterNodeType)) return false;
            if (filterMasteryState && mState !== filterMasteryState) return false;
            return true;
          });

          if ((filterNodeType || filterMasteryState) && matchingSubs.length === 0) {
            return null;
          }

          const isExpanded = expandedModuleId === mod.id;
          const pct = computeModulePct(mod);

          return (
            <div
              key={mod.id}
              className="glass-panel"
              style={{
                gridColumn: isExpanded ? "1 / -1" : "auto",
                borderColor: isExpanded
                  ? "rgba(207, 166, 110, 0.48)"
                  : "var(--border-etch)",
                overflow: "hidden",
                transition: "border-color 150ms ease",
              }}
            >
              {/* Module Cluster Header */}
              <button
                type="button"
                onClick={() => setExpandedModuleId(isExpanded ? null : mod.id)}
                style={{
                  width: "100%",
                  textAlign: "left",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "16px 20px",
                  background: isExpanded ? "var(--bg-panel-elevated)" : "transparent",
                  border: "none",
                  borderBottom: isExpanded ? "1px solid var(--border-etch)" : "none",
                  color: "var(--text-primary)",
                  cursor: "pointer",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  {isExpanded ? (
                    <ChevronDown size={18} color="var(--accent-teal)" />
                  ) : (
                    <ChevronRight size={18} color="var(--text-muted)" />
                  )}
                  <div>
                    <div className="studio-label" style={{ color: "var(--accent-teal)", marginBottom: 3 }}>
                      {mod.tier}
                    </div>
                    <div style={{ fontSize: 17, fontWeight: 600 }}>{mod.title}</div>
                    <div className="studio-mono" style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
                      {mod.chapters.length} Chapters · {matchingSubs.length} Subchapters
                    </div>
                  </div>
                </div>
                <ModuleProgressRing pct={pct} />
              </button>

              {/* Expanded Chapters & Subchapters */}
              {isExpanded && (
                <div
                  style={{
                    padding: "18px 20px",
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: 16,
                  }}
                >
                  {mod.chapters.map((ch) => {
                    const chSubs = ch.subchapters.filter((s) => {
                      const mState = masteryById[s.id] ?? s.masteryState;
                      if (filterNodeType && !s.nodeTypes.includes(filterNodeType)) return false;
                      if (filterMasteryState && mState !== filterMasteryState) return false;
                      return true;
                    });
                    if (chSubs.length === 0) return null;

                    return (
                      <div
                        key={ch.id}
                        style={{
                          background: "var(--bg-chassis)",
                          border: "1px solid var(--border-etch)",
                          borderRadius: "var(--radius-sm)",
                          padding: 14,
                          display: "flex",
                          flexDirection: "column",
                          gap: 8,
                        }}
                      >
                        <div className="studio-label" style={{ color: "var(--text-secondary)" }}>
                          {ch.title}
                        </div>

                        {chSubs.map((sub) => {
                          const isSelected = selectedSubchapterId === sub.id;
                          const isFoundation = cableTargets.foundations.has(sub.id);
                          const isConnection = cableTargets.connections.has(sub.id);
                          const primaryType = sub.nodeTypes[0] ?? "Map";
                          const col = accentForNodeType(primaryType);
                          const mState = masteryById[sub.id] ?? sub.masteryState;
                          const filled = masteryScore(mState);

                          const borderColor = isSelected
                            ? col
                            : isFoundation
                              ? "var(--accent-amber)"
                              : isConnection
                                ? "var(--accent-teal)"
                                : "var(--border-etch)";

                          return (
                            <div
                              key={sub.id}
                              onMouseEnter={() => setHoveredSubId(sub.id)}
                              onMouseLeave={() => setHoveredSubId(null)}
                              onClick={() => openSubchapterTemplate(sub.id, primaryType, "theory")}
                              style={{
                                padding: "11px 14px",
                                borderRadius: 7,
                                border: `${isFoundation ? "1px dashed" : "1px solid"} ${borderColor}`,
                                background: isSelected
                                  ? "rgba(255, 255, 255, 0.08)"
                                  : "rgba(18, 20, 25, 0.65)",
                                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.05)",
                                cursor: "pointer",
                                transition: "all 140ms ease",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  gap: 10,
                                }}
                              >
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 9, fontSize: 14.5, fontWeight: 500, color: "var(--text-primary)" }}>
                                  <span
                                    style={{
                                      width: 7,
                                      height: 7,
                                      borderRadius: "50%",
                                      background: col,
                                      boxShadow: `0 0 8px ${col}`,
                                      flexShrink: 0,
                                    }}
                                  />
                                  {sub.title}
                                </span>
                                <span className="studio-mono" style={{ fontSize: 11, color: filled > 0 ? "var(--accent-amber)" : "var(--text-muted)", whiteSpace: "nowrap" }}>
                                  {filled}/4
                                </span>
                              </div>

                              {/* Inline Patch-Cable Quick Jumps when Selected */}
                              {isSelected &&
                                (sub.suggestedFoundation.length > 0 || sub.connectsTo.length > 0) && (
                                  <div
                                    style={{
                                      marginTop: 8,
                                      paddingTop: 8,
                                      borderTop: "1px solid var(--border-etch)",
                                      display: "flex",
                                      flexWrap: "wrap",
                                      gap: 6,
                                    }}
                                  >
                                    {sub.suggestedFoundation.map((lbl) => {
                                      const t = resolveLinkLabel(lbl);
                                      return (
                                        <button
                                          key={`f-${lbl}`}
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (t) jumpToSubchapter(t.subchapter.id);
                                          }}
                                          style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: 4,
                                            padding: "2px 7px",
                                            fontSize: 11,
                                            borderRadius: 4,
                                            border: "1px dashed var(--accent-amber)",
                                            background: "transparent",
                                            color: "var(--accent-amber)",
                                            cursor: t ? "pointer" : "default",
                                          }}
                                        >
                                          <CornerDownRight size={11} />
                                          {lbl}
                                        </button>
                                      );
                                    })}
                                    {sub.connectsTo.map((lbl) => {
                                      const t = resolveLinkLabel(lbl);
                                      return (
                                        <button
                                          key={`c-${lbl}`}
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            if (t) jumpToSubchapter(t.subchapter.id);
                                          }}
                                          style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: 4,
                                            padding: "2px 7px",
                                            fontSize: 11,
                                            borderRadius: 4,
                                            border: "1px solid var(--accent-teal)",
                                            background: "transparent",
                                            color: "var(--accent-teal)",
                                            cursor: t ? "pointer" : "default",
                                          }}
                                        >
                                          <ArrowRight size={11} />
                                          {lbl}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
