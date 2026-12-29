import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { filterSubchapters } from "../data/curriculumLoader";
import { useStudioStore } from "../store/useStudioStore";
import type { NodeType } from "../types/curriculum";

function nodeColor(type: NodeType): string {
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

export function QuickJumpModal() {
  const isOpen = useStudioStore((s) => s.isQuickJumpOpen);
  const setOpen = useStudioStore((s) => s.setQuickJumpOpen);
  const masteryById = useStudioStore((s) => s.masteryById);
  const openSubchapterTemplate = useStudioStore((s) => s.openSubchapterTemplate);

  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(
    () =>
      filterSubchapters({ includeVault: true, query }, masteryById).slice(0, 14),
    [query, masteryById],
  );

  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setCursor(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      onClick={() => setOpen(false)}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        background: "rgba(12, 14, 16, 0.72)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        paddingTop: 92,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 680,
          maxHeight: "70vh",
          display: "flex",
          flexDirection: "column",
          background: "var(--bg-panel)",
          border: "1px solid var(--border-etch)",
          borderRadius: "var(--radius-lg)",
          boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "14px 18px",
            borderBottom: "1px solid var(--border-etch)",
          }}
        >
          <Search size={18} color="var(--accent-teal)" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setCursor((c) => Math.min(c + 1, Math.max(0, results.length - 1)));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setCursor((c) => Math.max(0, c - 1));
              } else if (e.key === "Enter" && results[cursor]) {
                e.preventDefault();
                const target = results[cursor];
                openSubchapterTemplate(
                  target.subchapter.id,
                  target.subchapter.nodeTypes[0],
                );
              } else if (e.key === "Escape") {
                setOpen(false);
              }
            }}
            placeholder="Jump to any of the 78 subchapters, chapters, or concepts..."
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              outline: "none",
              color: "var(--text-primary)",
              fontSize: 16,
              fontFamily: "var(--font-display)",
            }}
          />
          <span className="studio-mono" style={{ fontSize: 12, color: "var(--text-muted)" }}>
            ESC
          </span>
        </div>

        <div style={{ overflowY: "auto", padding: 8 }}>
          {results.length === 0 ? (
            <div style={{ padding: 24, textAlign: "center", color: "var(--text-muted)" }}>
              No matching concepts found.
            </div>
          ) : (
            results.map((ref, idx) => {
              const active = idx === cursor;
              const primaryType = ref.subchapter.nodeTypes[0] ?? "Map";
              return (
                <button
                  key={ref.subchapter.id}
                  type="button"
                  onMouseEnter={() => setCursor(idx)}
                  onClick={() =>
                    openSubchapterTemplate(ref.subchapter.id, primaryType)
                  }
                  style={{
                    width: "100%",
                    textAlign: "left",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: "11px 14px",
                    borderRadius: "var(--radius-sm)",
                    border: "none",
                    background: active ? "var(--bg-panel-elevated)" : "transparent",
                    color: "var(--text-primary)",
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
                  <span
                    className="studio-label"
                    style={{
                      color: nodeColor(primaryType),
                      border: `1px solid ${nodeColor(primaryType)}`,
                      padding: "2px 7px",
                      borderRadius: 4,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {primaryType}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
