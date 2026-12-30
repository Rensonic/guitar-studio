import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Dumbbell,
  Eye,
  Guitar,
  HelpCircle,
  Sparkles,
  Volume2,
  ZoomIn,
} from "lucide-react";
import { getConceptById, resolveLinkLabel } from "../data/curriculumLoader";
import { getSubchapterContent } from "../data/contentLoader";
import { buildConceptLesson } from "../data/lessonEngine";
import { resolveCitationToFilePath } from "../data/bibliographyMap";
import { referenceEngine } from "../audio/referenceEngine";
import { studioHost } from "../audio/studioHostClient";
import { useStudioStore } from "../store/useStudioStore";
import type { LessonStep } from "../store/useStudioStore";
import { MasteryRing } from "./MasteryRing";
import { MapTemplate } from "./templates/MapTemplate";
import { EarVoiceTemplate } from "./templates/EarVoiceTemplate";
import { VoicingTemplate } from "./templates/VoicingTemplate";
import { WorkshopTemplate } from "./templates/WorkshopTemplate";
import type { NodeType } from "../types/curriculum";
import type { BookFigureCapture, TheoryAudioExample } from "../types/lesson";

const LESSON_STEPS: Array<{
  id: LessonStep;
  num: string;
  label: string;
  icon: typeof BookOpen;
}> = [
  { id: "theory", num: "01", label: "Theory", icon: BookOpen },
  { id: "visual", num: "02", label: "Visual Aid", icon: Eye },
  { id: "quiz", num: "03", label: "Concept Quiz", icon: HelpCircle },
  { id: "exercise", num: "04", label: "Guided Exercise", icon: Dumbbell },
  { id: "application", num: "05", label: "Application", icon: Sparkles },
];

function accentFor(type: NodeType): string {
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

/**
 * Renders bold highlights (`**term**`) and turns inline citations (`[Author · Book, p. X]`)
 * into clickable pills that open the macOS Preview-style in-app PDF/EPUB modal at the exact page.
 */
function RichCitedText({
  text,
  onOpenCitation,
}: {
  text: string;
  onOpenCitation: (citation: string) => void;
}) {
  // Split on `[... · ...]` citation tags (including optional surrounding backticks)
  const parts = text.split(/(`?\[[^[\]]+·[^[\]]+\]`?)/g);

  const renderBoldAndCode = (segment: string, keyPrefix: string): ReactNode[] => {
    const tokens = segment.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return tokens.map((tok, i) => {
      if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
        return (
          <strong
            key={`${keyPrefix}-b-${i}`}
            style={{
              color: "var(--text-primary)",
              fontWeight: 600,
              background: "rgba(207, 166, 110, 0.13)",
              padding: "0 5px",
              borderRadius: 4,
            }}
          >
            {tok.slice(2, -2)}
          </strong>
        );
      }
      if (tok.startsWith("`") && tok.endsWith("`") && tok.length > 2) {
        return (
          <code
            key={`${keyPrefix}-c-${i}`}
            className="studio-mono"
            style={{
              fontSize: "0.92em",
              color: "var(--accent-teal)",
              background: "var(--btn-bg)",
              padding: "1px 5px",
              borderRadius: 4,
            }}
          >
            {tok.slice(1, -1)}
          </code>
        );
      }
      return <span key={`${keyPrefix}-t-${i}`}>{tok}</span>;
    });
  };

  return (
    <>
      {parts.map((part, idx) => {
        const stripped = part.replace(/^`|`$/g, "");
        if (
          stripped.startsWith("[") &&
          stripped.endsWith("]") &&
          stripped.includes("·")
        ) {
          const clean = stripped.slice(1, -1).trim();
          return (
            <button
              key={`cite-${idx}`}
              type="button"
              className="citation-pill"
              onClick={() => onOpenCitation(clean)}
              title={`Click to open ${clean} in the in-app PDF/Book Viewer`}
            >
              <BookOpen size={11} />
              {clean}
            </button>
          );
        }
        return (
          <span key={`seg-${idx}`}>
            {renderBoldAndCode(part, `seg-${idx}`)}
          </span>
        );
      })}
    </>
  );
}

function playTheoryExample(ex: TheoryAudioExample) {
  if (ex.playback === "chord") {
    const chord = ex.midiGroups[0] ?? [48, 52, 55, 59];
    referenceEngine.strumChord(chord, false);
  } else if (ex.playback === "melodic") {
    const notes = ex.midiGroups.flat();
    notes.forEach((m, idx) => {
      referenceEngine.playNote(m, 0.65, idx * 0.34);
    });
  } else {
    // sequence of chords / dyads
    ex.midiGroups.forEach((grp, idx) => {
      setTimeout(() => {
        if (grp.length === 1) referenceEngine.playNote(grp[0], 0.85, 0);
        else referenceEngine.strumChord(grp, false);
      }, idx * 920);
    });
  }
}

function BookFigureCard({
  figure,
  onOpenFullPage,
}: {
  figure: BookFigureCapture;
  onOpenFullPage: (citation: string, page: number) => void;
}) {
  const [imgSrc, setImgSrc] = useState<string | null>(
    figure.staticImageUrl ?? null,
  );
  const [loading, setLoading] = useState(!figure.staticImageUrl);

  const resolved = useMemo(
    () => resolveCitationToFilePath(figure.bookMatch, figure.pdfPage),
    [figure.bookMatch, figure.pdfPage],
  );

  useEffect(() => {
    if (figure.staticImageUrl) {
      setImgSrc(figure.staticImageUrl);
      setLoading(false);
      return;
    }
    if (!resolved || resolved.format !== "pdf") {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void studioHost
      .renderPdfPage({
        path: resolved.fullPath,
        page: figure.pdfPage,
        width: 1150,
        cropBox: figure.cropBox,
      })
      .then((res) => {
        if (cancelled) return;
        setLoading(false);
        if (res?.dataUrl) {
          setImgSrc(res.dataUrl);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [figure.staticImageUrl, figure.pdfPage, figure.cropBox, resolved]);

  return (
    <div
      className="faceplate-card"
      style={{
        padding: 18,
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div
            className="studio-label"
            style={{ color: "var(--accent-teal)", marginBottom: 2 }}
          >
            CANONICAL BOOK FIGURE CAPTURE
          </div>
          <div className="studio-mono" style={{ fontSize: 12.5, fontWeight: 600 }}>
            {figure.citationLabel} (PDF p. {figure.pdfPage})
          </div>
        </div>

        <button
          type="button"
          className="studio-btn studio-btn--primary"
          style={{ fontSize: 12, padding: "5px 11px" }}
          onClick={() =>
            onOpenFullPage(figure.citationLabel || figure.bookMatch, figure.pdfPage)
          }
        >
          <ZoomIn size={13} />
          Inspect Full Page in Reader
        </button>
      </div>

      <div
        onClick={() =>
          onOpenFullPage(figure.citationLabel || figure.bookMatch, figure.pdfPage)
        }
        style={{
          borderRadius: 8,
          overflow: "hidden",
          border: "1px solid var(--border-etch-strong)",
          background: "rgba(10, 12, 16, 0.45)",
          maxHeight: 440,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "zoom-in",
        }}
      >
        {loading ? (
          <div
            className="studio-mono"
            style={{ padding: 36, fontSize: 12.5, color: "var(--text-muted)" }}
          >
            Extracting figure from {figure.bookMatch} (p. {figure.pdfPage})...
          </div>
        ) : imgSrc ? (
          <img
            src={imgSrc}
            alt={figure.caption}
            style={{
              width: "100%",
              maxHeight: 430,
              objectFit: "contain",
              background: "#fff",
              display: "block",
            }}
          />
        ) : (
          <div
            style={{
              padding: 28,
              fontSize: 13,
              color: "var(--text-secondary)",
              textAlign: "center",
            }}
          >
            Click <strong>Inspect Full Page in Reader</strong> to open{" "}
            {figure.citationLabel} at page {figure.pdfPage}.
          </div>
        )}
      </div>

      <div
        style={{
          fontSize: 13.5,
          color: "var(--text-secondary)",
          lineHeight: 1.5,
        }}
      >
        {figure.caption}
      </div>
    </div>
  );
}

export function TemplateWorkspace() {
  const {
    selectedSubchapterId,
    activeLessonStep,
    setActiveLessonStep,
    activeTemplateType,
    setActiveTemplateType,
    openConceptTemplate,
    setActiveView,
    setSourcesDrawerOpen,
    openCitationModal,
    isFretDrawerOpen,
    toggleFretDrawer,
    masteryById,
    quizPassedById,
    setMasteryState,
    markQuizPassed,
    notesById,
    setNote,
  } = useStudioStore();

  const ref = selectedSubchapterId
    ? getConceptById(selectedSubchapterId)
    : undefined;

  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [activeHighlightIdx, setActiveHighlightIdx] = useState<number>(0);

  useEffect(() => {
    setQuizAnswers({});
    setCheckedSteps({});
    setActiveHighlightIdx(0);
  }, [selectedSubchapterId]);

  const baseContent = useMemo(
    () => (ref ? getSubchapterContent(ref) : null),
    [ref],
  );
  const lesson = useMemo(
    () => (ref ? buildConceptLesson(ref) : null),
    [ref],
  );

  // Merge book-exercise preset into the interactive template content
  const exerciseContent = useMemo(() => {
    if (!baseContent || !lesson) return baseContent;
    const exPreset = lesson.guidedExercise.preset;
    return {
      ...baseContent,
      guitarPrompt: `${lesson.guidedExercise.title} (${lesson.guidedExercise.sourceCitation}): ${lesson.guidedExercise.setup}`,
      chapterMilestoneCue: lesson.application.milestoneCue,
      defaultPreset: {
        ...baseContent.defaultPreset,
        ...(exPreset ?? {}),
      },
    };
  }, [baseContent, lesson]);

  if (!ref || !baseContent || !exerciseContent || !lesson) {
    return (
      <div style={{ color: "var(--text-muted)" }}>
        Select a concept from the Skill Tree to begin.
      </div>
    );
  }

  const currentType: NodeType = ref.concept.nodeTypes.includes(
    activeTemplateType,
  )
    ? activeTemplateType
    : ref.concept.nodeTypes[0] ?? "Map";
  const mastery = masteryById[ref.concept.id] ?? ref.concept.masteryState;
  const isQuizPassed = quizPassedById[ref.concept.id] ?? false;
  const note = notesById[ref.concept.id] ?? "";

  const allQuizAnswered = lesson.quiz.every(
    (q) => quizAnswers[q.id] !== undefined,
  );
  const correctQuizCount = lesson.quiz.filter(
    (q) => quizAnswers[q.id] === q.correctIndex,
  ).length;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 18,
        maxWidth: 1220,
        margin: "0 auto",
      }}
    >
      {/* Top Concept Breadcrumb & Controls Bar */}
      <div
        className="glass-panel"
        style={{
          padding: "14px 20px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 14,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <button
            type="button"
            className="studio-btn"
            onClick={() => setActiveView("skill-tree")}
          >
            <ArrowLeft size={14} />
            Skill Tree
          </button>

          <div>
            <div
              className="studio-label"
              style={{ color: accentFor(currentType) }}
            >
              {ref.moduleTitle} › {ref.chapterTitle}
            </div>
            <h1
              style={{
                margin: "2px 0 0",
                fontSize: 21,
                fontWeight: 600,
                letterSpacing: "-0.01em",
              }}
            >
              {ref.concept.title}
            </h1>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <MasteryRing
            state={mastery}
            size={40}
            onChange={(next) => setMasteryState(ref.concept.id, next)}
          />
          <button
            type="button"
            className="studio-btn"
            onClick={() => setSourcesDrawerOpen(true)}
          >
            <BookOpen size={14} color="var(--accent-amber)" />
            <span className="studio-mono" style={{ fontSize: 12 }}>
              Sources ({ref.concept.sources.length})
            </span>
          </button>
        </div>
      </div>

      {/* 5-Step Pedagogical Sequence Rail */}
      <div
        className="glass-panel"
        style={{
          padding: 6,
          display: "grid",
          gridTemplateColumns: "repeat(5, minmax(0, 1fr))",
          gap: 6,
        }}
      >
        {LESSON_STEPS.map((st) => {
          const Icon = st.icon;
          const active = activeLessonStep === st.id;
          const completed =
            (st.id === "quiz" && isQuizPassed) ||
            (st.id === "exercise" &&
              (mastery === "on_the_fretboard" ||
                mastery === "applied_in_a_song")) ||
            (st.id === "application" && mastery === "applied_in_a_song");

          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setActiveLessonStep(st.id)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: "10px 12px",
                borderRadius: "var(--radius-sm)",
                border: active
                  ? "1px solid var(--accent-amber)"
                  : "1px solid transparent",
                background: active ? "var(--btn-primary-bg)" : "transparent",
                color: active ? "var(--text-primary)" : "var(--text-muted)",
                cursor: "pointer",
                transition: "all 140ms ease",
              }}
            >
              <span
                className="studio-mono"
                style={{
                  fontSize: 11,
                  color: active
                    ? "var(--accent-amber)"
                    : completed
                      ? "var(--led-green)"
                      : "var(--text-muted)",
                }}
              >
                {completed ? "✓" : st.num}
              </span>
              <Icon
                size={14}
                color={active ? "var(--accent-amber)" : "currentColor"}
              />
              <span style={{ fontSize: 13.5, fontWeight: active ? 600 : 500 }}>
                {st.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* ====================================================================
          STEP 1 · INTERACTIVE CANONICAL THEORY + INLINE PAGE CITATIONS
         ==================================================================== */}
      {activeLessonStep === "theory" && (
        <div
          className="faceplate-card"
          style={{
            padding: 28,
            display: "flex",
            flexDirection: "column",
            gap: 22,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <span
              className="studio-label"
              style={{ color: "var(--accent-amber)" }}
            >
              STEP 01 · INTERACTIVE THEORETICAL FOUNDATION (CLICK ANY CITATION TO OPEN BOOK PAGE)
            </span>
            <span
              className="studio-mono"
              style={{ fontSize: 11.5, color: "var(--text-muted)" }}
            >
              Press F anytime for Reference Fretboard
            </span>
          </div>

          {/* Rich Cited Theory Paragraphs */}
          <div style={{ display: "flex", flexDirection: "column", gap: 15 }}>
            {lesson.theoryParagraphs.map((para, idx) => (
              <p
                key={idx}
                style={{
                  margin: 0,
                  fontSize: idx === 0 ? 16.5 : 15.5,
                  lineHeight: 1.72,
                  color:
                    idx === 0
                      ? "var(--text-primary)"
                      : "var(--text-secondary)",
                }}
              >
                <RichCitedText
                  text={para}
                  onOpenCitation={(cite) => openCitationModal(cite)}
                />
              </p>
            ))}
          </div>

          {/* Interactive Audio Demonstrations */}
          {lesson.audioExamples.length > 0 && (
            <div
              className="glass-panel"
              style={{
                padding: 16,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div
                className="studio-label"
                style={{ color: "var(--accent-teal)" }}
              >
                INTERACTIVE EAR &amp; SOUND DEMONSTRATIONS
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${Math.min(
                    3,
                    lesson.audioExamples.length,
                  )}, minmax(0, 1fr))`,
                  gap: 10,
                }}
              >
                {lesson.audioExamples.map((ex, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: "12px 14px",
                      borderRadius: 7,
                      background: "var(--bg-control)",
                      border: "1px solid var(--border-etch)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 13,
                        color: "var(--text-secondary)",
                        lineHeight: 1.45,
                      }}
                    >
                      {ex.caption}
                    </div>
                    <button
                      type="button"
                      className="studio-btn studio-btn--primary"
                      style={{ alignSelf: "flex-start", fontSize: 12 }}
                      onClick={() => playTheoryExample(ex)}
                    >
                      <Volume2 size={13} />
                      {ex.label}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Interactive Concept Highlights Explorer */}
          {lesson.highlights.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div className="studio-label">
                KEY CONCEPT HIGHLIGHTS (CLICK TO INSPECT)
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {lesson.highlights.map((hl, idx) => {
                  const active = activeHighlightIdx === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveHighlightIdx(idx)}
                      className={`studio-btn ${
                        active ? "studio-btn--primary" : ""
                      }`}
                      style={{ fontSize: 12.5 }}
                    >
                      {hl.term}
                    </button>
                  );
                })}
              </div>

              {lesson.highlights[activeHighlightIdx] && (
                <div
                  style={{
                    padding: "14px 16px",
                    borderRadius: 8,
                    background: "var(--bg-control)",
                    border: "1px solid var(--border-etch-strong)",
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 16,
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 260 }}>
                    <div
                      style={{
                        fontSize: 14.5,
                        fontWeight: 600,
                        color: "var(--accent-amber)",
                        marginBottom: 4,
                      }}
                    >
                      {lesson.highlights[activeHighlightIdx].term}
                    </div>
                    <div
                      style={{
                        fontSize: 14,
                        color: "var(--text-secondary)",
                        lineHeight: 1.55,
                      }}
                    >
                      {lesson.highlights[activeHighlightIdx].explanation}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="citation-pill"
                    style={{ padding: "5px 10px", fontSize: 12 }}
                    onClick={() =>
                      openCitationModal(
                        lesson.highlights[activeHighlightIdx].citation,
                      )
                    }
                  >
                    <BookOpen size={12} />
                    {lesson.highlights[activeHighlightIdx].citation.replace(
                      /^\[|\]$/g,
                      "",
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Footer: All Canonical Book Citations + Continue */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
              paddingTop: 14,
              borderTop: "1px solid var(--border-etch)",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {ref.concept.sources.map((src) => (
                <button
                  key={src}
                  type="button"
                  className="studio-btn studio-mono"
                  style={{ fontSize: 12, padding: "5px 10px" }}
                  onClick={() => openCitationModal(src)}
                >
                  <BookOpen size={12} color="var(--accent-amber)" />
                  {src}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="studio-btn studio-btn--primary"
              onClick={() => setActiveLessonStep("visual")}
            >
              Continue to Visual Aid
              <ArrowRight size={15} />
            </button>
          </div>

          {ref.concept.suggestedFoundation.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {ref.concept.suggestedFoundation.map((lbl) => {
                const target = resolveLinkLabel(lbl);
                return (
                  <button
                    key={`sf-${lbl}`}
                    type="button"
                    className="studio-btn"
                    style={{ fontSize: 12, borderStyle: "dashed" }}
                    onClick={() =>
                      target &&
                      openConceptTemplate(
                        target.concept.id,
                        target.concept.nodeTypes[0],
                        "theory",
                      )
                    }
                  >
                    <Compass size={12} color="var(--accent-amber)" />
                    Foundation: {lbl}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          STEP 2 · VISUAL AID (Reviewed Concept-Specific Table + Real Book Figures)
         ==================================================================== */}
      {activeLessonStep === "visual" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            className="faceplate-card"
            style={{
              padding: 24,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div>
                <div
                  className="studio-label"
                  style={{ color: "var(--accent-amber)", marginBottom: 4 }}
                >
                  STEP 02 · VISUAL REFERENCE TABLE
                </div>
                <div style={{ fontSize: 19, fontWeight: 600 }}>
                  {lesson.visualTable.title}
                </div>
                <div
                  style={{
                    fontSize: 14,
                    color: "var(--text-secondary)",
                    marginTop: 2,
                  }}
                >
                  {lesson.visualTable.caption}
                </div>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="studio-btn"
                  onClick={toggleFretDrawer}
                >
                  <Guitar size={13.5} color="var(--accent-teal)" />
                  {isFretDrawerOpen ? "Hide Fret Drawer" : "Open Fret Drawer (F)"}
                </button>
                <button
                  type="button"
                  className="studio-btn studio-btn--primary"
                  onClick={() => setActiveLessonStep("quiz")}
                >
                  Continue to Concept Quiz
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  fontSize: 14,
                }}
              >
                <thead>
                  <tr
                    style={{
                      borderBottom: "1px solid var(--border-etch-strong)",
                      textAlign: "left",
                    }}
                  >
                    {lesson.visualTable.columns.map((colName, cIdx) => (
                      <th
                        key={cIdx}
                        className="studio-label"
                        style={{ padding: "10px 12px" }}
                      >
                        {colName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {lesson.visualTable.rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      style={{
                        borderBottom: "1px solid var(--border-etch)",
                        background:
                          rIdx % 2 === 0 ? "var(--table-stripe)" : "transparent",
                      }}
                    >
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={cIdx === 1 ? "studio-mono" : undefined}
                          style={{
                            padding: "11px 12px",
                            fontWeight: cIdx === 0 ? 600 : 400,
                            color:
                              cIdx === 0
                                ? "var(--text-primary)"
                                : cIdx === 1
                                  ? "var(--accent-amber)"
                                  : "var(--text-secondary)",
                          }}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Real Book Captures / Diagrams from Local Bibliography */}
          {lesson.bookFigures.length > 0 && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  lesson.bookFigures.length > 1
                    ? "repeat(2, minmax(0, 1fr))"
                    : "1fr",
                gap: 16,
              }}
            >
              {lesson.bookFigures.map((fig, idx) => (
                <BookFigureCard
                  key={`${fig.bookMatch}-${fig.pdfPage}-${idx}`}
                  figure={fig}
                  onOpenFullPage={(cite, pg) => openCitationModal(cite, pg)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          STEP 3 · CONCEPT CHECK QUIZ (Unlocks 'Understood')
         ==================================================================== */}
      {activeLessonStep === "quiz" && (
        <div
          className="faceplate-card"
          style={{
            padding: 26,
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div>
              <div
                className="studio-label"
                style={{ color: "var(--accent-amber)", marginBottom: 4 }}
              >
                STEP 03 · CONCEPT CHECK QUIZ
              </div>
              <div style={{ fontSize: 18, fontWeight: 600 }}>
                Confirm Your Musical Understanding ({lesson.quiz.length}/
                {lesson.quiz.length} to Unlock &lsquo;Understood&rsquo;)
              </div>
            </div>
            {isQuizPassed && (
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "5px 12px",
                  borderRadius: 999,
                  background: "rgba(99, 190, 140, 0.16)",
                  border: "1px solid var(--led-green)",
                  color: "var(--led-green)",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                <CheckCircle2 size={15} />
                Concept Understood Confirmed
              </span>
            )}
          </div>

          {lesson.quiz.map((q, qIdx) => {
            const picked = quizAnswers[q.id];
            const answered = picked !== undefined;
            const isCorrect = picked === q.correctIndex;

            return (
              <div
                key={q.id}
                style={{
                  padding: 18,
                  borderRadius: "var(--radius-sm)",
                  background: "var(--bg-control)",
                  border: "1px solid var(--border-etch)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div style={{ fontSize: 15.5, fontWeight: 600 }}>
                  {qIdx + 1}. {q.question}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                  {q.options.map((opt, optIdx) => {
                    const selected = picked === optIdx;
                    let borderCol = "var(--border-etch)";
                    let bg = "var(--btn-bg)";
                    if (answered) {
                      if (optIdx === q.correctIndex) {
                        borderCol = "var(--led-green)";
                        bg = "rgba(99, 190, 140, 0.16)";
                      } else if (selected) {
                        borderCol = "var(--accent-coral)";
                        bg = "rgba(201, 100, 83, 0.16)";
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => {
                          const next = { ...quizAnswers, [q.id]: optIdx };
                          setQuizAnswers(next);
                          const allRight = lesson.quiz.every(
                            (item) => next[item.id] === item.correctIndex,
                          );
                          if (allRight) {
                            markQuizPassed(ref.concept.id);
                          }
                        }}
                        style={{
                          textAlign: "left",
                          padding: "10px 14px",
                          borderRadius: 6,
                          border: `1px solid ${borderCol}`,
                          background: bg,
                          color: "var(--text-primary)",
                          fontSize: 14,
                          cursor: "pointer",
                          transition: "all 120ms ease",
                        }}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {answered && (
                  <div
                    style={{
                      marginTop: 4,
                      fontSize: 13.5,
                      color: isCorrect
                        ? "var(--led-green)"
                        : "var(--text-secondary)",
                    }}
                  >
                    <strong>{isCorrect ? "Correct:" : "Explanation:"}</strong>{" "}
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              className="studio-mono"
              style={{ fontSize: 13, color: "var(--text-secondary)" }}
            >
              Score: {correctQuizCount} / {lesson.quiz.length}
              {allQuizAnswered && correctQuizCount < lesson.quiz.length && (
                <button
                  type="button"
                  className="studio-btn"
                  style={{ marginLeft: 12 }}
                  onClick={() => setQuizAnswers({})}
                >
                  Retry Quiz
                </button>
              )}
            </div>

            <button
              type="button"
              className="studio-btn studio-btn--primary"
              onClick={() => setActiveLessonStep("exercise")}
            >
              Continue to Guided Exercise
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          STEP 4 · BOOK-SOURCED GUIDED EXERCISE
         ==================================================================== */}
      {activeLessonStep === "exercise" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            className="faceplate-card"
            style={{
              padding: 20,
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div>
                <div
                  className="studio-label"
                  style={{ color: "var(--accent-amber)" }}
                >
                  STEP 04 · CANONICAL BOOK-SOURCED EXERCISE
                </div>
                <div style={{ fontSize: 18, fontWeight: 600, marginTop: 2 }}>
                  {lesson.guidedExercise.title}
                </div>
                <div
                  style={{
                    fontSize: 13.5,
                    color: "var(--text-secondary)",
                    marginTop: 4,
                    display: "flex",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  <span>{lesson.guidedExercise.setup}</span>
                  <button
                    type="button"
                    className="citation-pill"
                    onClick={() =>
                      openCitationModal(
                        lesson.guidedExercise.sourceCitation.replace(
                          /^\[|\]$/g,
                          "",
                        ),
                        lesson.guidedExercise.pdfPage,
                      )
                    }
                  >
                    <BookOpen size={11} />
                    {lesson.guidedExercise.sourceCitation.replace(
                      /^\[|\]$/g,
                      "",
                    )}
                  </button>
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {ref.concept.nodeTypes.length > 1 &&
                  ref.concept.nodeTypes.map((nt) => (
                    <button
                      key={nt}
                      type="button"
                      className="studio-btn"
                      style={{
                        borderColor:
                          currentType === nt
                            ? accentFor(nt)
                            : "var(--border-etch)",
                        color:
                          currentType === nt
                            ? accentFor(nt)
                            : "var(--text-secondary)",
                      }}
                      onClick={() => setActiveTemplateType(nt)}
                    >
                      {nt} Bench
                    </button>
                  ))}

                <button
                  type="button"
                  className="studio-btn studio-btn--primary"
                  onClick={() => {
                    setMasteryState(
                      ref.concept.id,
                      currentType === "Ear / Voice"
                        ? "heard"
                        : "on_the_fretboard",
                    );
                    setActiveLessonStep("application");
                  }}
                >
                  <CheckCircle2 size={14} />
                  Mark Practiced &amp; Go to Application
                </button>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(${Math.min(
                  4,
                  lesson.guidedExercise.steps.length,
                )}, minmax(0, 1fr))`,
                gap: 10,
              }}
            >
              {lesson.guidedExercise.steps.map((stepText, idx) => {
                const done = checkedSteps[idx] ?? false;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() =>
                      setCheckedSteps((prev) => ({ ...prev, [idx]: !done }))
                    }
                    style={{
                      textAlign: "left",
                      padding: "12px 14px",
                      borderRadius: 6,
                      border: `1px solid ${
                        done ? "var(--led-green)" : "var(--border-etch)"
                      }`,
                      background: done
                        ? "rgba(99,190,140,0.13)"
                        : "var(--bg-control)",
                      color: "var(--text-primary)",
                      fontSize: 13.5,
                      lineHeight: 1.45,
                      cursor: "pointer",
                    }}
                  >
                    <div
                      className="studio-label"
                      style={{
                        color: done
                          ? "var(--led-green)"
                          : "var(--accent-amber)",
                        marginBottom: 4,
                      }}
                    >
                      {done ? "✓ COMPLETED" : `EXERCISE STEP 0${idx + 1}`}
                    </div>
                    {stepText}
                  </button>
                );
              })}
            </div>
          </div>

          {currentType === "Map" && <MapTemplate content={exerciseContent} />}
          {currentType === "Ear / Voice" && (
            <EarVoiceTemplate content={exerciseContent} />
          )}
          {currentType === "Voicing" && (
            <VoicingTemplate content={exerciseContent} />
          )}
          {currentType === "Workshop" && (
            <MapTemplate content={exerciseContent} />
          )}
        </div>
      )}

      {/* ====================================================================
          STEP 5 · MUSICAL APPLICATION (Tempo-Synced Loop Audition + Song Vault)
         ==================================================================== */}
      {activeLessonStep === "application" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            className="faceplate-card"
            style={{
              padding: 22,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              <span
                className="studio-label"
                style={{ color: "var(--accent-amber)" }}
              >
                STEP 05 · CREATIVE APPLICATION &amp; TEMPO-SYNCED LOOP AUDITION
              </span>
              <span
                className="studio-mono"
                style={{ fontSize: 12, color: "var(--text-muted)" }}
              >
                Suggested: {lesson.application.recommendedBpm} BPM ·{" "}
                {lesson.application.timeSignature}
              </span>
            </div>
            <div style={{ fontSize: 17, fontWeight: 600 }}>
              {lesson.application.challenge}
            </div>
            <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>
              <strong>Milestone:</strong> {lesson.application.milestoneCue}{" "}
              Press <strong>Audition Loop</strong> below to loop the chords at
              your Metronome BPM, or press <strong>R</strong> in the Bottom
              Studio Rack to count in and record your live guitar take.
            </div>
          </div>

          <WorkshopTemplate
            content={exerciseContent}
            initialProgression={lesson.application.progression}
            initialTimeSignature={lesson.application.timeSignature}
            recommendedBpm={lesson.application.recommendedBpm}
          />

          <div
            className="glass-panel"
            style={{
              padding: 18,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <label className="studio-label">
              PERSONAL SONGWRITING SKETCHPAD (PERSISTED PER CONCEPT)
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(ref.concept.id, e.target.value)}
              placeholder="Write down chord voicings, vocal melody contours, lyrics, or phrasing ideas from your session..."
              className="studio-input"
              style={{
                width: "100%",
                resize: "vertical",
                fontSize: 14.5,
                userSelect: "text",
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
