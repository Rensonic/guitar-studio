import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { invoke } from "@tauri-apps/api/core";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { resolveCitationToFilePath } from "../data/bibliographyMap";
import { studioHost } from "../audio/studioHostClient";
import { useStudioStore } from "../store/useStudioStore";

export function PdfCitationModal() {
  const citationModal = useStudioStore((s) => s.citationModal);
  const closeCitationModal = useStudioStore((s) => s.closeCitationModal);

  const resolved = citationModal
    ? resolveCitationToFilePath(citationModal.citation, citationModal.page)
    : null;

  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [zoomPct, setZoomPct] = useState(100);
  const [imgDataUrl, setImgDataUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // EPUB reader state (for James Shipway Complete Method Book)
  const [epubChapters, setEpubChapters] = useState<string[]>([]);
  const [selectedChapter, setSelectedChapter] = useState<string>("");
  const [epubContent, setEpubContent] = useState<string>("");

  useEffect(() => {
    if (!resolved) return;
    setPage(resolved.pdfPage);
    setZoomPct(100);
    setErrorMsg(null);
  }, [resolved?.fullPath, resolved?.pdfPage]);

  useEffect(() => {
    if (!resolved) return;
    let cancelled = false;

    if (resolved.format === "pdf") {
      setLoading(true);
      setErrorMsg(null);
      void studioHost
        .renderPdfPage({
          path: resolved.fullPath,
          page,
          width: 1400,
        })
        .then((res) => {
          if (cancelled) return;
          setLoading(false);
          if (res) {
            setImgDataUrl(res.dataUrl);
            setPageCount(res.pageCount);
          } else {
            setImgDataUrl(null);
            setErrorMsg(
              "In-app PDF rendering requires the Guitar Studio macOS app runtime. Click 'Open in macOS Preview' above to view directly.",
            );
          }
        });
    } else {
      // EPUB Book
      setLoading(true);
      void studioHost.listEpubChapters(resolved.fullPath).then(async (chs) => {
        if (cancelled) return;
        setEpubChapters(chs);
        const initial = chs[Math.min(chs.length - 1, Math.max(0, page))] ?? chs[0] ?? "";
        setSelectedChapter(initial);
        if (initial) {
          const txt = await studioHost.readEpubChapter(resolved.fullPath, initial);
          if (!cancelled) setEpubContent(txt);
        }
        if (!cancelled) setLoading(false);
      });
    }

    return () => {
      cancelled = true;
    };
  }, [resolved?.fullPath, resolved?.format, page]);

  useEffect(() => {
    if (!resolved || resolved.format !== "epub" || !selectedChapter) return;
    let cancelled = false;
    void studioHost
      .readEpubChapter(resolved.fullPath, selectedChapter)
      .then((txt) => {
        if (!cancelled) setEpubContent(txt);
      });
    return () => {
      cancelled = true;
    };
  }, [resolved, selectedChapter]);

  if (!citationModal) return null;

  const handleOpenInMacPreview = async () => {
    if (!resolved) return;
    try {
      await invoke("open_bibliography_file", {
        filePath: resolved.fullPath,
        page,
      });
    } catch {
      // ignore in browser mode
    }
  };

  return createPortal(
    <div
      onClick={closeCitationModal}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9800,
        background: "var(--bg-modal-backdrop)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 22,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="portal-popover"
        style={{
          width: "min(1140px, 94vw)",
          height: "88vh",
          borderRadius: "var(--radius-lg)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* macOS Preview-Style Top Toolbar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            padding: "12px 18px",
            borderBottom: "1px solid var(--border-etch)",
            background: "var(--bg-header)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <BookOpen size={17} color="var(--accent-amber)" />
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 600 }}>
                {resolved ? resolved.label : citationModal.citation}
              </div>
              <div
                className="studio-mono"
                style={{ fontSize: 11.5, color: "var(--text-muted)" }}
              >
                Cited: {citationModal.citation}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {resolved?.format === "pdf" && (
              <>
                <button
                  type="button"
                  className="studio-btn"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  style={{ padding: "5px 8px" }}
                  title="Previous PDF page"
                >
                  <ChevronLeft size={14} />
                </button>

                <div
                  className="studio-mono"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 12.5,
                  }}
                >
                  <span>PDF Page</span>
                  <input
                    type="number"
                    min={1}
                    max={pageCount}
                    value={page}
                    onChange={(e) =>
                      setPage(
                        Math.max(
                          1,
                          Math.min(pageCount, Number(e.target.value) || 1),
                        ),
                      )
                    }
                    className="studio-input studio-mono"
                    style={{
                      width: 58,
                      padding: "3px 6px",
                      textAlign: "center",
                      fontSize: 12.5,
                    }}
                  />
                  <span style={{ color: "var(--text-muted)" }}>
                    of {pageCount}
                  </span>
                </div>

                <button
                  type="button"
                  className="studio-btn"
                  disabled={page >= pageCount}
                  onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                  style={{ padding: "5px 8px" }}
                  title="Next PDF page"
                >
                  <ChevronRight size={14} />
                </button>

                <button
                  type="button"
                  className="studio-btn"
                  onClick={() => setZoomPct((z) => Math.max(65, z - 20))}
                  style={{ padding: "5px 8px" }}
                  title="Zoom Out"
                >
                  <ZoomOut size={14} />
                </button>
                <span
                  className="studio-mono"
                  style={{ fontSize: 11.5, width: 42, textAlign: "center" }}
                >
                  {zoomPct}%
                </span>
                <button
                  type="button"
                  className="studio-btn"
                  onClick={() => setZoomPct((z) => Math.min(185, z + 20))}
                  style={{ padding: "5px 8px" }}
                  title="Zoom In"
                >
                  <ZoomIn size={14} />
                </button>
              </>
            )}

            {resolved && (
              <button
                type="button"
                className="studio-btn"
                onClick={() => void handleOpenInMacPreview()}
                style={{ fontSize: 12 }}
              >
                <ExternalLink size={13} />
                Open in macOS Preview
              </button>
            )}

            <button
              type="button"
              className="studio-btn"
              onClick={closeCitationModal}
              style={{ padding: "5px 9px" }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Viewer Body */}
        <div
          style={{
            flex: 1,
            overflow: "auto",
            background: "rgba(10, 12, 15, 0.55)",
            display: "flex",
            justifyContent: "center",
            alignItems: resolved?.format === "epub" ? "stretch" : "flex-start",
            padding: resolved?.format === "epub" ? 0 : 20,
          }}
        >
          {!resolved ? (
            <div style={{ padding: 36, color: "var(--text-muted)" }}>
              Could not map citation &ldquo;{citationModal.citation}&rdquo; to a
              local bibliography file.
            </div>
          ) : resolved.format === "pdf" ? (
            loading ? (
              <div
                className="studio-mono"
                style={{ padding: 48, color: "var(--text-secondary)" }}
              >
                Rendering PDF page {page}...
              </div>
            ) : imgDataUrl ? (
              <img
                src={imgDataUrl}
                alt={`${resolved.label} page ${page}`}
                style={{
                  width: `${Math.round(8.2 * zoomPct)}px`,
                  maxWidth: zoomPct <= 100 ? "100%" : "none",
                  height: "auto",
                  borderRadius: 6,
                  boxShadow: "0 16px 48px rgba(0, 0, 0, 0.55)",
                  background: "#fff",
                }}
              />
            ) : (
              <div
                style={{
                  padding: 36,
                  maxWidth: 520,
                  textAlign: "center",
                  color: "var(--text-secondary)",
                }}
              >
                {errorMsg ?? "Unable to render PDF page."}
              </div>
            )
          ) : (
            /* EPUB Chapter Reader */
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "260px 1fr",
                width: "100%",
                height: "100%",
              }}
            >
              <div
                style={{
                  borderRight: "1px solid var(--border-etch)",
                  overflowY: "auto",
                  padding: 10,
                  background: "var(--bg-chassis)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                }}
              >
                <div
                  className="studio-label"
                  style={{ padding: "4px 8px", color: "var(--accent-amber)" }}
                >
                  EPUB CHAPTERS ({epubChapters.length})
                </div>
                {epubChapters.map((ch, idx) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setSelectedChapter(ch)}
                    style={{
                      textAlign: "left",
                      padding: "7px 10px",
                      borderRadius: 5,
                      border: "none",
                      background:
                        selectedChapter === ch
                          ? "var(--btn-primary-bg)"
                          : "transparent",
                      color:
                        selectedChapter === ch
                          ? "var(--text-primary)"
                          : "var(--text-secondary)",
                      fontSize: 12.5,
                      cursor: "pointer",
                    }}
                  >
                    Section {idx + 1} · {ch.split("/").pop()}
                  </button>
                ))}
              </div>
              <div
                style={{
                  overflowY: "auto",
                  padding: "24px 32px",
                  whiteSpace: "pre-wrap",
                  fontSize: 15,
                  lineHeight: 1.7,
                  color: "var(--text-primary)",
                  userSelect: "text",
                }}
              >
                {epubContent || (loading ? "Loading EPUB chapter..." : "Select a chapter on the left.")}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
