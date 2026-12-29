import { useState } from "react";
import { BookOpen, Search } from "lucide-react";
import {
  filterConcepts,
  searchAnalyticalIndex,
} from "../data/curriculumLoader";
import { useStudioStore } from "../store/useStudioStore";
import { MASTERY_LABELS } from "../types/curriculum";
import type { NodeType } from "../types/curriculum";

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

export function IndexListView() {
  const {
    filterNodeType,
    filterMasteryState,
    selectedSubchapterId,
    openConceptTemplate,
    openCitationModal,
    masteryById,
  } = useStudioStore();

  const [mode, setMode] = useState<"curriculum" | "analytical">("curriculum");
  const [query, setQuery] = useState("");

  const concepts = filterConcepts(
    {
      includeVault: true,
      nodeType: filterNodeType,
      masteryState: filterMasteryState,
      query,
    },
    masteryById,
  );

  const analyticalEntries = searchAnalyticalIndex(query);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Mode Switch + Search */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div
          style={{
            display: "inline-flex",
            background: "var(--bg-panel)",
            border: "1px solid var(--border-etch)",
            borderRadius: "var(--radius-sm)",
            padding: 3,
            gap: 4,
          }}
        >
          {[
            { id: "curriculum", label: `Concepts (${concepts.length})` },
            {
              id: "analytical",
              label: `A–Z Analytical Index (${analyticalEntries.length})`,
            },
          ].map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id as typeof mode)}
                style={{
                  padding: "6px 12px",
                  borderRadius: 4,
                  border: "none",
                  background: active
                    ? "var(--bg-panel-elevated)"
                    : "transparent",
                  color: active ? "var(--text-primary)" : "var(--text-muted)",
                  fontFamily: "var(--font-label)",
                  fontSize: 12,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  cursor: "pointer",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "7px 12px",
            borderRadius: "var(--radius-sm)",
            background: "var(--bg-panel)",
            border: "1px solid var(--border-etch)",
          }}
        >
          <Search size={15} color="var(--text-muted)" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              mode === "curriculum"
                ? "Filter concepts, chapters, modules, or high-yield focus..."
                : "Search A–Z analytical concepts or book authors..."
            }
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              color: "var(--text-primary)",
              fontSize: 15,
              fontFamily: "var(--font-display)",
            }}
          />
        </div>
      </div>

      {/* Curriculum Concept List Mode */}
      {mode === "curriculum" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {concepts.map((ref) => {
            const isSelected = selectedSubchapterId === ref.concept.id;
            const primaryType = ref.concept.nodeTypes[0] ?? "Map";
            const col = accentForNodeType(primaryType);
            const mState =
              masteryById[ref.concept.id] ?? ref.concept.masteryState;

            return (
              <div
                key={ref.concept.id}
                className="glass-panel"
                onClick={() =>
                  openConceptTemplate(ref.concept.id, primaryType, "theory")
                }
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                  padding: "13px 18px",
                  borderColor: isSelected
                    ? "rgba(207,166,110,0.55)"
                    : "var(--border-etch)",
                  cursor: "pointer",
                }}
              >
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>
                    {ref.concept.title}
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: "var(--text-muted)",
                      marginTop: 2,
                    }}
                  >
                    {ref.moduleTitle} › {ref.chapterTitle}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="studio-label" style={{ color: col }}>
                    {ref.concept.nodeTypes.join(" · ")}
                  </span>
                  <span
                    className="studio-mono"
                    style={{
                      fontSize: 11,
                      color:
                        mState === "not_started"
                          ? "var(--text-muted)"
                          : "var(--accent-amber)",
                      padding: "2px 7px",
                      borderRadius: 4,
                      border: "1px solid var(--border-etch)",
                    }}
                  >
                    {MASTERY_LABELS[mState]}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* A–Z Analytical Index Mode */
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {analyticalEntries.map((entry) => (
            <div
              key={entry.id}
              className="glass-panel"
              style={{
                padding: "14px 16px",
              }}
            >
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
                {entry.term}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {entry.citations.map((cite) => (
                  <button
                    key={cite}
                    type="button"
                    onClick={() => openCitationModal(cite)}
                    className="studio-btn studio-mono"
                    style={{
                      fontSize: 12,
                      padding: "4px 9px",
                    }}
                  >
                    <BookOpen size={12} color="var(--accent-teal)" />
                    {cite}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
