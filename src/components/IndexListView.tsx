import { useState } from "react";
import { BookOpen, Search } from "lucide-react";
import {
  filterSubchapters,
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
    showExperimentalVault,
    filterNodeType,
    filterMasteryState,
    selectedSubchapterId,
    selectSubchapter,
    openSubchapterTemplate,
    masteryById,
  } = useStudioStore();

  const [mode, setMode] = useState<"curriculum" | "analytical">("curriculum");
  const [query, setQuery] = useState("");

  const subchapters = filterSubchapters(
    {
      includeVault: showExperimentalVault,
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
            { id: "curriculum", label: `Subchapters (${subchapters.length})` },
            { id: "analytical", label: `A–Z Analytical Index (${analyticalEntries.length})` },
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
                  background: active ? "var(--bg-panel-elevated)" : "transparent",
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
                ? "Filter subchapters, chapters, or high-yield focus..."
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

      {/* Curriculum List Mode */}
      {mode === "curriculum" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {subchapters.map((ref) => {
            const isSelected = selectedSubchapterId === ref.subchapter.id;
            const primaryType = ref.subchapter.nodeTypes[0] ?? "Map";
            const col = accentForNodeType(primaryType);
            const mState = masteryById[ref.subchapter.id] ?? ref.subchapter.masteryState;

            return (
              <div
                key={ref.subchapter.id}
                onClick={() => selectSubchapter(ref.subchapter.id)}
                onDoubleClick={() => openSubchapterTemplate(ref.subchapter.id, primaryType)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                  padding: "12px 16px",
                  borderRadius: "var(--radius-sm)",
                  background: isSelected ? "var(--bg-panel-elevated)" : "var(--bg-panel)",
                  border: `1px solid ${isSelected ? col : "var(--border-etch)"}`,
                  borderLeft: `4px solid ${col}`,
                  cursor: "pointer",
                }}
              >
                <div>
                  <div style={{ fontSize: 15, fontWeight: 500 }}>
                    {ref.subchapter.title}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                    {ref.moduleTitle} › {ref.chapterTitle}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="studio-label" style={{ color: col }}>
                    {ref.subchapter.nodeTypes.join(" · ")}
                  </span>
                  <span
                    className="studio-mono"
                    style={{
                      fontSize: 11,
                      color: mState === "not_started" ? "var(--text-muted)" : "var(--accent-amber)",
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
              style={{
                padding: "14px 16px",
                borderRadius: "var(--radius-sm)",
                background: "var(--bg-panel)",
                border: "1px solid var(--border-etch)",
              }}
            >
              <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
                {entry.term}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {entry.citations.map((cite) => (
                  <span
                    key={cite}
                    className="studio-mono"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      fontSize: 12,
                      color: "var(--text-secondary)",
                      background: "var(--bg-chassis)",
                      border: "1px solid var(--border-etch)",
                      padding: "4px 9px",
                      borderRadius: 4,
                    }}
                  >
                    <BookOpen size={12} color="var(--accent-teal)" />
                    {cite}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
