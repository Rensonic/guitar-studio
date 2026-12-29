import { useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  Layers,
  Search,
  Sparkles,
} from "lucide-react";
import {
  getAllModules,
  getConceptById,
  getExperimentalVaultModule,
  resolveLinkLabel,
} from "../data/curriculumLoader";
import { useStudioStore } from "../store/useStudioStore";
import { MASTERY_LABELS } from "../types/curriculum";
import type { Chapter, MasteryState, Module, NodeType } from "../types/curriculum";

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

function ProgressRing({
  pct,
  size = 38,
  color = "var(--accent-amber)",
}: {
  pct: number;
  size?: number;
  color?: string;
}) {
  const stroke = 3.6;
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
        stroke={color}
        strokeWidth={stroke}
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeLinecap="round"
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text
        x={size / 2}
        y={size / 2 + 3.5}
        textAnchor="middle"
        fontSize={size < 34 ? 9 : 10}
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
    skillTreeMode,
    setSkillTreeMode,
    showExperimentalVault,
    toggleExperimentalVault,
    filterNodeType,
    filterMasteryState,
    setFilterMasteryState,
    expandedModuleId,
    setExpandedModuleId,
    expandedChapterIds,
    toggleChapterExpanded,
    setChaptersExpanded,
    selectedSubchapterId,
    selectConcept,
    openConceptTemplate,
    masteryById,
  } = useStudioStore();

  const [hoveredConceptId, setHoveredConceptId] = useState<string | null>(null);
  const [exploreQuery, setExploreQuery] = useState("");

  // Experimental Vault lives inside Workshop (or Full Skill Tree when toggled)
  const includeVaultInList =
    filterNodeType === "Workshop" ||
    showExperimentalVault ||
    skillTreeMode === "full";
  const coreModules = getAllModules(false);
  const vaultModule = getExperimentalVaultModule();
  const modules: Module[] =
    includeVaultInList && vaultModule
      ? [...coreModules, vaultModule]
      : coreModules;

  const activeFocusId = hoveredConceptId ?? selectedSubchapterId;

  const cableTargets = useMemo(() => {
    const foundations = new Set<string>();
    const connections = new Set<string>();
    if (!activeFocusId) return { foundations, connections };
    const ref = getConceptById(activeFocusId);
    if (!ref) return { foundations, connections };

    for (const label of ref.concept.suggestedFoundation) {
      const target = resolveLinkLabel(label);
      if (target) foundations.add(target.concept.id);
    }
    for (const label of ref.concept.connectsTo) {
      const target = resolveLinkLabel(label);
      if (target) connections.add(target.concept.id);
    }
    return { foundations, connections };
  }, [activeFocusId]);

  const computeConceptsPct = (concepts: Chapter["subchapters"]) => {
    if (concepts.length === 0) return 0;
    const total = concepts.reduce(
      (acc, c) => acc + masteryScore(masteryById[c.id] ?? c.masteryState),
      0,
    );
    return (total / (concepts.length * 4)) * 100;
  };

  const computeModulePct = (mod: Module) =>
    computeConceptsPct(mod.chapters.flatMap((c) => c.subchapters));

  const matchesFilters = (
    c: Chapter["subchapters"][number],
    mod: Module,
    ch: Chapter,
  ) => {
    const mState = masteryById[c.id] ?? c.masteryState;
    const isVaultMod = mod.id.includes("experimental-vault");
    if (filterNodeType) {
      const workshopVaultMatch = filterNodeType === "Workshop" && isVaultMod;
      if (!workshopVaultMatch && !c.nodeTypes.includes(filterNodeType)) {
        return false;
      }
    }
    if (filterMasteryState && mState !== filterMasteryState) return false;
    if (exploreQuery.trim()) {
      const q = exploreQuery.trim().toLowerCase();
      const hay =
        `${c.title} ${ch.title} ${mod.title} ${c.highYieldFocus}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  };

  const jumpToConcept = (conceptId: string) => {
    const target = getConceptById(conceptId);
    if (!target) return;
    setExpandedModuleId(target.moduleId);
    setChaptersExpanded([target.chapterId], true);
    selectConcept(target.concept.id);
  };

  const isFullTree = skillTreeMode === "full" || exploreQuery.trim().length > 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Skill Tree Exploration & View Mode Toolbar */}
      <div
        className="glass-panel"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          padding: "11px 16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <div
            style={{
              display: "inline-flex",
              padding: 3,
              borderRadius: 6,
              background: "var(--bg-control)",
              border: "1px solid var(--border-etch)",
              gap: 3,
            }}
          >
            <button
              type="button"
              onClick={() => setSkillTreeMode("focused")}
              className="studio-btn"
              style={{
                padding: "4px 10px",
                fontSize: 12,
                border: "none",
                background:
                  skillTreeMode === "focused"
                    ? "var(--btn-primary-bg)"
                    : "transparent",
                color:
                  skillTreeMode === "focused"
                    ? "var(--text-primary)"
                    : "var(--text-muted)",
              }}
            >
              Module → Chapter → Concept
            </button>
            <button
              type="button"
              onClick={() => setSkillTreeMode("full")}
              className="studio-btn"
              style={{
                padding: "4px 10px",
                fontSize: 12,
                border: "none",
                background:
                  skillTreeMode === "full"
                    ? "var(--btn-primary-bg)"
                    : "transparent",
                color:
                  skillTreeMode === "full"
                    ? "var(--text-primary)"
                    : "var(--text-muted)",
              }}
            >
              <Layers size={13} />
              Full Skill Tree
            </button>
          </div>

          {/* Quick Explore Search */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              padding: "4px 10px",
              borderRadius: 6,
              background: "var(--bg-control)",
              border: "1px solid var(--border-etch)",
              minWidth: 230,
            }}
          >
            <Search size={13.5} color="var(--text-muted)" />
            <input
              value={exploreQuery}
              onChange={(e) => setExploreQuery(e.target.value)}
              placeholder="Explore modules, chapters, concepts..."
              style={{
                background: "transparent",
                border: "none",
                outline: "none",
                color: "var(--text-primary)",
                fontSize: 12.5,
                width: "100%",
                fontFamily: "var(--font-display)",
              }}
            />
          </div>

          {/* Mastery Progress Filter */}
          <select
            value={filterMasteryState ?? ""}
            onChange={(e) =>
              setFilterMasteryState(
                (e.target.value || null) as MasteryState | null,
              )
            }
            className="studio-select"
            style={{ padding: "4px 9px", fontSize: 12 }}
          >
            <option value="">All Mastery States</option>
            {(Object.keys(MASTERY_LABELS) as MasteryState[]).map((ms) => (
              <option key={ms} value={ms}>
                {MASTERY_LABELS[ms]}
              </option>
            ))}
          </select>
        </div>

        {/* Patch-Cable Legend + Workshop Experimental Vault Toggle */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 11.5,
              color: "var(--accent-amber)",
            }}
          >
            <span
              style={{
                borderTop: "2px dashed var(--accent-amber)",
                width: 16,
                display: "inline-block",
              }}
            />
            Foundation
          </span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: 11.5,
              color: "var(--accent-teal)",
            }}
          >
            <span
              style={{
                borderTop: "2px solid var(--accent-teal)",
                width: 16,
                display: "inline-block",
              }}
            />
            Connects To
          </span>

          {/* Experimental Vault lives inside Workshop */}
          {filterNodeType !== "Workshop" && skillTreeMode !== "full" && (
            <button
              type="button"
              onClick={toggleExperimentalVault}
              className="studio-btn"
              title="Art-Rock & 21st-Century Workshop Expansions"
              style={{
                padding: "4px 9px",
                fontSize: 11.5,
                borderColor: showExperimentalVault
                  ? "var(--accent-coral)"
                  : "var(--border-etch)",
                color: showExperimentalVault
                  ? "var(--accent-coral)"
                  : "var(--text-muted)",
              }}
            >
              <Sparkles size={11.5} />
              Workshop Vault ({showExperimentalVault ? "ON" : "4"})
            </button>
          )}
        </div>
      </div>

      {/* Module Grid -> Collapsible Chapters (with Chapter Progress) -> Concepts */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 14,
        }}
      >
        {modules.map((mod) => {
          const matchingConcepts = mod.chapters.flatMap((ch) =>
            ch.subchapters.filter((c) => matchesFilters(c, mod, ch)),
          );

          if (
            (filterNodeType || filterMasteryState || exploreQuery.trim()) &&
            matchingConcepts.length === 0
          ) {
            return null;
          }

          const isVaultMod = mod.id.includes("experimental-vault");
          const isModuleExpanded = isFullTree || expandedModuleId === mod.id;
          const modPct = computeModulePct(mod);
          const modChapterIds = mod.chapters.map((c) => c.id);
          const allChaptersOpen = modChapterIds.every(
            (cid) => expandedChapterIds[cid],
          );

          return (
            <div
              key={mod.id}
              className="glass-panel"
              style={{
                gridColumn: isModuleExpanded ? "1 / -1" : "auto",
                borderColor: isModuleExpanded
                  ? isVaultMod
                    ? "var(--accent-coral)"
                    : "rgba(207, 166, 110, 0.52)"
                  : "var(--border-etch)",
                overflow: "hidden",
                transition: "border-color 150ms ease",
              }}
            >
              {/* LEVEL 1: MODULE HEADER */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "16px 20px",
                  background: isModuleExpanded
                    ? "var(--bg-panel-elevated)"
                    : "transparent",
                  borderBottom: isModuleExpanded
                    ? "1px solid var(--border-etch)"
                    : "none",
                  gap: 12,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (skillTreeMode === "full") {
                      setSkillTreeMode("focused");
                      setExpandedModuleId(mod.id);
                    } else {
                      setExpandedModuleId(isModuleExpanded ? null : mod.id);
                    }
                  }}
                  style={{
                    flex: 1,
                    textAlign: "left",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    background: "transparent",
                    border: "none",
                    color: "var(--text-primary)",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  {isModuleExpanded ? (
                    <ChevronDown
                      size={18}
                      color={
                        isVaultMod
                          ? "var(--accent-coral)"
                          : "var(--accent-teal)"
                      }
                    />
                  ) : (
                    <ChevronRight size={18} color="var(--text-muted)" />
                  )}
                  <div>
                    <div
                      className="studio-label"
                      style={{
                        color: isVaultMod
                          ? "var(--accent-coral)"
                          : "var(--accent-teal)",
                        marginBottom: 3,
                      }}
                    >
                      {isVaultMod
                        ? "WORKSHOP EXPANSION · ART-ROCK & 21ST-CENTURY VAULT"
                        : mod.tier}
                    </div>
                    <div style={{ fontSize: 17, fontWeight: 600 }}>
                      {mod.title}
                    </div>
                    <div
                      className="studio-mono"
                      style={{
                        fontSize: 12,
                        color: "var(--text-muted)",
                        marginTop: 3,
                      }}
                    >
                      {mod.chapters.length} Chapters · {matchingConcepts.length}{" "}
                      Concepts
                    </div>
                  </div>
                </button>

                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  {isModuleExpanded && !isFullTree && (
                    <button
                      type="button"
                      className="studio-btn"
                      style={{ padding: "4px 10px", fontSize: 11.5 }}
                      onClick={() =>
                        setChaptersExpanded(modChapterIds, !allChaptersOpen)
                      }
                    >
                      {allChaptersOpen
                        ? "Collapse Chapters"
                        : "Expand All Chapters"}
                    </button>
                  )}
                  <ProgressRing
                    pct={modPct}
                    color={
                      isVaultMod ? "var(--accent-coral)" : "var(--accent-amber)"
                    }
                  />
                </div>
              </div>

              {/* LEVEL 2: COLLAPSIBLE CHAPTERS WITH VISIBLE CHAPTER PROGRESS */}
              {isModuleExpanded && (
                <div
                  style={{
                    padding: "16px 20px",
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                  }}
                >
                  {mod.chapters.map((ch) => {
                    const chConcepts = ch.subchapters.filter((c) =>
                      matchesFilters(c, mod, ch),
                    );
                    if (chConcepts.length === 0) return null;

                    const chPct = computeConceptsPct(ch.subchapters);
                    const startedCount = ch.subchapters.filter(
                      (c) =>
                        (masteryById[c.id] ?? c.masteryState) !== "not_started",
                    ).length;
                    const appliedCount = ch.subchapters.filter(
                      (c) =>
                        (masteryById[c.id] ?? c.masteryState) ===
                        "applied_in_a_song",
                    ).length;

                    const isChapterOpen =
                      isFullTree || Boolean(expandedChapterIds[ch.id]);

                    return (
                      <div
                        key={ch.id}
                        style={{
                          background: "var(--bg-chassis)",
                          border: `1px solid ${
                            isChapterOpen
                              ? "var(--border-etch-strong)"
                              : "var(--border-etch)"
                          }`,
                          borderRadius: "var(--radius-sm)",
                          overflow: "hidden",
                        }}
                      >
                        {/* Collapsible Chapter Header Bar */}
                        <button
                          type="button"
                          onClick={() => toggleChapterExpanded(ch.id)}
                          style={{
                            width: "100%",
                            textAlign: "left",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 16,
                            padding: "13px 16px",
                            background: isChapterOpen
                              ? "var(--bg-faceplate-muted)"
                              : "transparent",
                            border: "none",
                            borderBottom: isChapterOpen
                              ? "1px solid var(--border-etch)"
                              : "none",
                            color: "var(--text-primary)",
                            cursor: "pointer",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 10,
                            }}
                          >
                            {isChapterOpen ? (
                              <ChevronDown
                                size={16}
                                color="var(--accent-amber)"
                              />
                            ) : (
                              <ChevronRight
                                size={16}
                                color="var(--text-muted)"
                              />
                            )}
                            <div>
                              <div
                                style={{
                                  fontSize: 15,
                                  fontWeight: 600,
                                  color: "var(--text-primary)",
                                }}
                              >
                                {ch.title}
                              </div>
                              <div
                                className="studio-mono"
                                style={{
                                  fontSize: 11.5,
                                  color: "var(--text-muted)",
                                  marginTop: 2,
                                }}
                              >
                                {chConcepts.length}{" "}
                                {chConcepts.length === 1
                                  ? "Concept"
                                  : "Concepts"}{" "}
                                · {startedCount}/{ch.subchapters.length} Active
                                {appliedCount > 0 &&
                                  ` · ${appliedCount} Applied`}
                              </div>
                            </div>
                          </div>

                          {/* Visible Chapter Mastery Progress Bar + Ring */}
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 12,
                              minWidth: 175,
                              justifyContent: "flex-end",
                            }}
                          >
                            <div
                              style={{
                                width: 110,
                                height: 6,
                                borderRadius: 999,
                                background: "var(--bg-control)",
                                border: "1px solid var(--border-etch)",
                                overflow: "hidden",
                              }}
                            >
                              <div
                                style={{
                                  height: "100%",
                                  width: `${Math.round(chPct)}%`,
                                  background:
                                    chPct >= 100
                                      ? "var(--led-green)"
                                      : "var(--accent-amber)",
                                  transition: "width 180ms ease",
                                }}
                              />
                            </div>
                            <span
                              className="studio-mono"
                              style={{
                                fontSize: 11.5,
                                width: 38,
                                textAlign: "right",
                                color:
                                  chPct > 0
                                    ? "var(--accent-amber)"
                                    : "var(--text-muted)",
                              }}
                            >
                              {Math.round(chPct)}%
                            </span>
                          </div>
                        </button>

                        {/* LEVEL 3: CONCEPTS INSIDE EXPANDED CHAPTER */}
                        {isChapterOpen && (
                          <div
                            style={{
                              padding: 14,
                              display: "grid",
                              gridTemplateColumns:
                                "repeat(2, minmax(0, 1fr))",
                              gap: 10,
                            }}
                          >
                            {chConcepts.map((concept) => {
                              const isSelected =
                                selectedSubchapterId === concept.id;
                              const isFoundation = cableTargets.foundations.has(
                                concept.id,
                              );
                              const isConnection = cableTargets.connections.has(
                                concept.id,
                              );
                              const primaryType =
                                concept.nodeTypes[0] ?? "Map";
                              const col = accentForNodeType(primaryType);
                              const mState =
                                masteryById[concept.id] ?? concept.masteryState;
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
                                  key={concept.id}
                                  onMouseEnter={() =>
                                    setHoveredConceptId(concept.id)
                                  }
                                  onMouseLeave={() => setHoveredConceptId(null)}
                                  onClick={() =>
                                    openConceptTemplate(
                                      concept.id,
                                      primaryType,
                                      "theory",
                                    )
                                  }
                                  style={{
                                    padding: "12px 14px",
                                    borderRadius: 7,
                                    border: `${
                                      isFoundation ? "1px dashed" : "1px solid"
                                    } ${borderColor}`,
                                    background: isSelected
                                      ? "var(--bg-panel-elevated)"
                                      : "var(--bg-control)",
                                    boxShadow: "var(--rim-highlight)",
                                    cursor: "pointer",
                                    transition: "all 140ms ease",
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 6,
                                  }}
                                >
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "flex-start",
                                      justifyContent: "space-between",
                                      gap: 10,
                                    }}
                                  >
                                    <span
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: 9,
                                        fontSize: 14.5,
                                        fontWeight: 600,
                                        color: "var(--text-primary)",
                                      }}
                                    >
                                      <span
                                        style={{
                                          width: 7.5,
                                          height: 7.5,
                                          borderRadius: "50%",
                                          background: col,
                                          boxShadow: `0 0 8px ${col}`,
                                          flexShrink: 0,
                                        }}
                                      />
                                      {concept.title}
                                    </span>
                                    <span
                                      className="studio-mono"
                                      style={{
                                        fontSize: 11,
                                        color:
                                          filled > 0
                                            ? "var(--accent-amber)"
                                            : "var(--text-muted)",
                                        whiteSpace: "nowrap",
                                      }}
                                    >
                                      {filled}/4
                                    </span>
                                  </div>

                                  <div
                                    style={{
                                      fontSize: 12.5,
                                      color: "var(--text-secondary)",
                                      lineHeight: 1.4,
                                      display: "-webkit-box",
                                      WebkitLineClamp: 2,
                                      WebkitBoxOrient: "vertical",
                                      overflow: "hidden",
                                    }}
                                  >
                                    {concept.highYieldFocus}
                                  </div>

                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "space-between",
                                      marginTop: 2,
                                    }}
                                  >
                                    <div style={{ display: "flex", gap: 5 }}>
                                      {concept.nodeTypes.map((nt) => (
                                        <span
                                          key={nt}
                                          className="studio-label"
                                          style={{
                                            fontSize: 10,
                                            color: accentForNodeType(nt),
                                          }}
                                        >
                                          {nt}
                                        </span>
                                      ))}
                                    </div>
                                    <span
                                      className="studio-mono"
                                      style={{
                                        fontSize: 10.5,
                                        color: "var(--text-muted)",
                                      }}
                                    >
                                      {MASTERY_LABELS[mState]}
                                    </span>
                                  </div>

                                  {/* Patch-Cable Quick Jumps */}
                                  {isSelected &&
                                    (concept.suggestedFoundation.length > 0 ||
                                      concept.connectsTo.length > 0) && (
                                      <div
                                        style={{
                                          marginTop: 6,
                                          paddingTop: 7,
                                          borderTop:
                                            "1px solid var(--border-etch)",
                                          display: "flex",
                                          flexWrap: "wrap",
                                          gap: 6,
                                        }}
                                      >
                                        {concept.suggestedFoundation.map(
                                          (lbl) => {
                                            const t = resolveLinkLabel(lbl);
                                            return (
                                              <button
                                                key={`f-${lbl}`}
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  if (t)
                                                    jumpToConcept(t.concept.id);
                                                }}
                                                style={{
                                                  display: "inline-flex",
                                                  alignItems: "center",
                                                  gap: 4,
                                                  padding: "2px 7px",
                                                  fontSize: 11,
                                                  borderRadius: 4,
                                                  border:
                                                    "1px dashed var(--accent-amber)",
                                                  background: "transparent",
                                                  color: "var(--accent-amber)",
                                                  cursor: t
                                                    ? "pointer"
                                                    : "default",
                                                }}
                                              >
                                                <CornerDownRight size={11} />
                                                {lbl}
                                              </button>
                                            );
                                          },
                                        )}
                                        {concept.connectsTo.map((lbl) => {
                                          const t = resolveLinkLabel(lbl);
                                          return (
                                            <button
                                              key={`c-${lbl}`}
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                if (t)
                                                  jumpToConcept(t.concept.id);
                                              }}
                                              style={{
                                                display: "inline-flex",
                                                alignItems: "center",
                                                gap: 4,
                                                padding: "2px 7px",
                                                fontSize: 11,
                                                borderRadius: 4,
                                                border:
                                                  "1px solid var(--accent-teal)",
                                                background: "transparent",
                                                color: "var(--accent-teal)",
                                                cursor: t
                                                  ? "pointer"
                                                  : "default",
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
                        )}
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
