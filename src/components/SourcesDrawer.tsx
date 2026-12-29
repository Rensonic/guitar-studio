import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { BookOpen, ExternalLink, X } from "lucide-react";
import { resolveCitationToFilePath } from "../data/bibliographyMap";
import { getSubchapterById } from "../data/curriculumLoader";
import { useStudioStore } from "../store/useStudioStore";

export function SourcesDrawer() {
  const isOpen = useStudioStore((s) => s.isSourcesDrawerOpen);
  const setOpen = useStudioStore((s) => s.setSourcesDrawerOpen);
  const selectedId = useStudioStore((s) => s.selectedSubchapterId);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!isOpen || !selectedId) return null;
  const ref = getSubchapterById(selectedId);
  if (!ref) return null;

  const handleOpenBook = async (citation: string) => {
    const resolved = resolveCitationToFilePath(citation);
    if (!resolved) {
      setStatusMsg(`No local file mapped for: ${citation}`);
      return;
    }
    try {
      await invoke("open_bibliography_file", { filePath: resolved.fullPath });
      setStatusMsg(`Opened ${resolved.label}`);
    } catch {
      setStatusMsg(`Tauri native open requires desktop mode. Path: ${resolved.fullPath}`);
    }
  };

  return (
    <div
      onClick={() => setOpen(false)}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 90,
        background: "rgba(12, 14, 16, 0.45)",
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="faceplate-card"
        style={{
          width: 420,
          height: "100%",
          borderRadius: 0,
          padding: 24,
          display: "flex",
          flexDirection: "column",
          gap: 16,
          overflowY: "auto",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <BookOpen size={18} color="var(--accent-teal)" />
            <span className="studio-label" style={{ color: "var(--text-on-cream)" }}>
              SOURCES ({ref.subchapter.sources.length})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "var(--text-on-cream-muted)",
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div>
          <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 4 }}>
            {ref.subchapter.title}
          </div>
          <div style={{ fontSize: 13, color: "var(--text-on-cream-muted)" }}>
            {ref.moduleTitle} › {ref.chapterTitle}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {ref.subchapter.sources.map((cite) => {
            const mapped = resolveCitationToFilePath(cite);
            return (
              <div
                key={cite}
                style={{
                  padding: "12px 14px",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--bg-faceplate-muted)",
                  border: "1px solid var(--border-etch-light)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div className="studio-mono" style={{ fontSize: 13, fontWeight: 500 }}>
                  {cite}
                </div>
                {mapped && (
                  <button
                    type="button"
                    onClick={() => handleOpenBook(cite)}
                    style={{
                      alignSelf: "flex-start",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "5px 10px",
                      borderRadius: 4,
                      border: "none",
                      background: "var(--bg-chassis)",
                      color: "var(--text-primary)",
                      fontFamily: "var(--font-label)",
                      fontSize: 11,
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      cursor: "pointer",
                    }}
                  >
                    <ExternalLink size={12} />
                    Open Local Book
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {statusMsg && (
          <div
            className="studio-mono"
            style={{
              fontSize: 12,
              padding: "8px 10px",
              borderRadius: 4,
              background: "rgba(28, 30, 33, 0.08)",
              color: "var(--text-on-cream)",
            }}
          >
            {statusMsg}
          </div>
        )}
      </div>
    </div>
  );
}
