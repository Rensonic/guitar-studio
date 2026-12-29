import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { BookOpen, Eye, ExternalLink, X } from "lucide-react";
import { resolveCitationToFilePath } from "../data/bibliographyMap";
import { getConceptById } from "../data/curriculumLoader";
import { useStudioStore } from "../store/useStudioStore";

export function SourcesDrawer() {
  const isOpen = useStudioStore((s) => s.isSourcesDrawerOpen);
  const setOpen = useStudioStore((s) => s.setSourcesDrawerOpen);
  const selectedId = useStudioStore((s) => s.selectedSubchapterId);
  const openCitationModal = useStudioStore((s) => s.openCitationModal);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!isOpen || !selectedId) return null;
  const ref = getConceptById(selectedId);
  if (!ref) return null;

  const handleOpenExternal = async (citation: string) => {
    const resolved = resolveCitationToFilePath(citation);
    if (!resolved) {
      setStatusMsg(`No local file mapped for: ${citation}`);
      return;
    }
    try {
      await invoke("open_bibliography_file", {
        filePath: resolved.fullPath,
        page: resolved.pdfPage,
      });
      setStatusMsg(`Opened ${resolved.label} in macOS Preview`);
    } catch {
      setStatusMsg(`Path: ${resolved.fullPath}`);
    }
  };

  return (
    <div
      onClick={() => setOpen(false)}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9100,
        background: "var(--bg-modal-backdrop)",
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="faceplate-card"
        style={{
          width: 440,
          height: "100%",
          borderRadius: 0,
          padding: 24,
          display: "flex",
          flexDirection: "column",
          gap: 16,
          overflowY: "auto",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <BookOpen size={18} color="var(--accent-amber)" />
            <span className="studio-label">
              CANONICAL SOURCES ({ref.concept.sources.length})
            </span>
          </div>
          <button
            type="button"
            className="studio-btn"
            onClick={() => setOpen(false)}
            style={{ padding: "5px 8px" }}
          >
            <X size={16} />
          </button>
        </div>

        <div>
          <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 4 }}>
            {ref.concept.title}
          </div>
          <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
            {ref.moduleTitle} › {ref.chapterTitle}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {ref.concept.sources.map((cite) => {
            const mapped = resolveCitationToFilePath(cite);
            return (
              <div
                key={cite}
                className="glass-panel"
                style={{
                  padding: "13px 14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div
                  className="studio-mono"
                  style={{ fontSize: 12.5, fontWeight: 500 }}
                >
                  {cite}
                </div>
                {mapped && (
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="studio-btn studio-btn--primary"
                      style={{ fontSize: 11.5, padding: "5px 10px" }}
                      onClick={() => {
                        setOpen(false);
                        openCitationModal(cite);
                      }}
                    >
                      <Eye size={12.5} />
                      Preview Inside App (p. {mapped.pdfPage})
                    </button>
                    <button
                      type="button"
                      className="studio-btn"
                      style={{ fontSize: 11.5, padding: "5px 10px" }}
                      onClick={() => void handleOpenExternal(cite)}
                    >
                      <ExternalLink size={12} />
                      macOS Preview
                    </button>
                  </div>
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
              background: "var(--bg-control)",
              color: "var(--text-secondary)",
            }}
          >
            {statusMsg}
          </div>
        )}
      </div>
    </div>
  );
}
