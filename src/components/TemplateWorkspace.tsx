import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Dumbbell,
  Eye,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { getSubchapterById, resolveLinkLabel } from "../data/curriculumLoader";
import { getSubchapterContent } from "../data/contentLoader";
import { buildSubchapterLesson } from "../data/lessonEngine";
import { useStudioStore } from "../store/useStudioStore";
import type { LessonStep } from "../store/useStudioStore";
import { MasteryRing } from "./MasteryRing";
import { FretboardSvg } from "./FretboardSvg";
import { MapTemplate } from "./templates/MapTemplate";
import { EarVoiceTemplate } from "./templates/EarVoiceTemplate";
import { VoicingTemplate } from "./templates/VoicingTemplate";
import { WorkshopTemplate } from "./templates/WorkshopTemplate";
import type { NodeType } from "../types/curriculum";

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

export function TemplateWorkspace() {
  const {
    selectedSubchapterId,
    activeLessonStep,
    setActiveLessonStep,
    activeTemplateType,
    setActiveTemplateType,
    openSubchapterTemplate,
    setActiveView,
    setSourcesDrawerOpen,
    masteryById,
    quizPassedById,
    setMasteryState,
    markQuizPassed,
    notesById,
    setNote,
  } = useStudioStore();

  const ref = selectedSubchapterId
    ? getSubchapterById(selectedSubchapterId)
    : undefined;

  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setQuizAnswers({});
    setCheckedSteps({});
  }, [selectedSubchapterId]);

  const content = useMemo(
    () => (ref ? getSubchapterContent(ref) : null),
    [ref],
  );
  const lesson = useMemo(
    () => (ref ? buildSubchapterLesson(ref) : null),
    [ref],
  );

  if (!ref || !content || !lesson) {
    return (
      <div style={{ color: "var(--text-muted)" }}>
        Select a subchapter from the Skill Tree to begin.
      </div>
    );
  }

  const currentType: NodeType = ref.subchapter.nodeTypes.includes(activeTemplateType)
    ? activeTemplateType
    : ref.subchapter.nodeTypes[0] ?? "Map";
  const mastery = masteryById[ref.subchapter.id] ?? ref.subchapter.masteryState;
  const isQuizPassed = quizPassedById[ref.subchapter.id] ?? false;
  const note = notesById[ref.subchapter.id] ?? "";

  const allQuizAnswered = lesson.quiz.every((q) => quizAnswers[q.id] !== undefined);
  const correctQuizCount = lesson.quiz.filter(
    (q) => quizAnswers[q.id] === q.correctIndex,
  ).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 1220, margin: "0 auto" }}>
      {/* Top Subchapter Header Bar */}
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
            <div className="studio-label" style={{ color: accentFor(currentType) }}>
              {ref.moduleTitle} · {ref.chapterTitle}
            </div>
            <h1 style={{ margin: "2px 0 0", fontSize: 21, fontWeight: 600, letterSpacing: "-0.01em" }}>
              {ref.subchapter.title}
            </h1>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <MasteryRing
            state={mastery}
            size={40}
            onChange={(next) => setMasteryState(ref.subchapter.id, next)}
          />
          <button
            type="button"
            className="studio-btn"
            onClick={() => setSourcesDrawerOpen(true)}
          >
            <BookOpen size={14} color="var(--accent-amber)" />
            <span className="studio-mono" style={{ fontSize: 12 }}>
              Sources ({ref.subchapter.sources.length})
            </span>
          </button>
        </div>
      </div>

      {/* 5-Step Pedagogical Sequence Bar (Archetype X Segmented Hardware Rail) */}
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
              (mastery === "on_the_fretboard" || mastery === "applied_in_a_song")) ||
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
                  ? "1px solid rgba(207, 166, 110, 0.55)"
                  : "1px solid transparent",
                background: active
                  ? "linear-gradient(180deg, rgba(207,166,110,0.22) 0%, rgba(207,166,110,0.08) 100%)"
                  : "transparent",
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
              <Icon size={14} color={active ? "var(--accent-amber)" : "currentColor"} />
              <span style={{ fontSize: 13.5, fontWeight: active ? 600 : 500 }}>
                {st.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* ====================================================================
          STEP 1 · THEORETICAL INTRODUCTION (From the Bibliography)
         ==================================================================== */}
      {activeLessonStep === "theory" && (
        <div className="faceplate-card" style={{ padding: 28, display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span className="studio-label" style={{ color: "var(--accent-amber)" }}>
              STEP 01 · THEORETICAL INTRODUCTION
            </span>
            <span className="studio-mono" style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Canonical Reference Synthesis
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {lesson.theoryParagraphs.map((para, idx) => (
              <p
                key={idx}
                style={{
                  margin: 0,
                  fontSize: idx === 0 ? 17 : 15.5,
                  fontWeight: idx === 0 ? 500 : 400,
                  lineHeight: 1.65,
                  color: idx === 0 ? "var(--text-primary)" : "var(--text-secondary)",
                }}
              >
                {para}
              </p>
            ))}
          </div>

          {/* Structural Rules & Context Cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: 12,
              paddingTop: 6,
            }}
          >
            {lesson.keyRules.map((rule, i) => (
              <div
                key={i}
                style={{
                  padding: "12px 14px",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--bg-control)",
                  border: "1px solid var(--border-etch)",
                  fontSize: 13.5,
                  color: "var(--text-secondary)",
                }}
              >
                {rule}
              </div>
            ))}
          </div>

          {/* Soft Graph Connections + Book Citations */}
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
              {ref.subchapter.sources.map((src) => (
                <button
                  key={src}
                  type="button"
                  className="studio-btn studio-mono"
                  style={{ fontSize: 12, padding: "5px 10px" }}
                  onClick={() => setSourcesDrawerOpen(true)}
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

          {(ref.subchapter.suggestedFoundation.length > 0 ||
            ref.subchapter.connectsTo.length > 0) && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {ref.subchapter.suggestedFoundation.map((lbl) => {
                const target = resolveLinkLabel(lbl);
                return (
                  <button
                    key={`sf-${lbl}`}
                    type="button"
                    className="studio-btn"
                    style={{ fontSize: 12, borderStyle: "dashed" }}
                    onClick={() =>
                      target &&
                      openSubchapterTemplate(
                        target.subchapter.id,
                        target.subchapter.nodeTypes[0],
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
          STEP 2 · VISUAL AID (Nomenclature, Formulas, Tables & Diagram)
         ==================================================================== */}
      {activeLessonStep === "visual" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="faceplate-card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <div>
                <div className="studio-label" style={{ color: "var(--accent-amber)", marginBottom: 4 }}>
                  STEP 02 · NOMENCLATURE &amp; STRUCTURAL TABLE
                </div>
                <div style={{ fontSize: 19, fontWeight: 600 }}>{lesson.visualAidTitle}</div>
                <div style={{ fontSize: 14, color: "var(--text-secondary)", marginTop: 2 }}>
                  {lesson.visualAidCaption}
                </div>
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
                  <tr style={{ borderBottom: "1px solid var(--border-etch-strong)", textAlign: "left" }}>
                    <th className="studio-label" style={{ padding: "10px 12px" }}>Concept / Term</th>
                    <th className="studio-label" style={{ padding: "10px 12px" }}>Formula / Symbol</th>
                    <th className="studio-label" style={{ padding: "10px 12px" }}>Musical Function</th>
                    <th className="studio-label" style={{ padding: "10px 12px" }}>6-String Mapping</th>
                  </tr>
                </thead>
                <tbody>
                  {lesson.nomenclatureTable.map((row, idx) => (
                    <tr
                      key={idx}
                      style={{
                        borderBottom: "1px solid var(--border-etch)",
                        background: idx % 2 === 0 ? "rgba(255,255,255,0.02)" : "transparent",
                      }}
                    >
                      <td style={{ padding: "11px 12px", fontWeight: 600 }}>{row.term}</td>
                      <td className="studio-mono" style={{ padding: "11px 12px", color: "var(--accent-amber)" }}>
                        {row.formulaOrSymbol}
                      </td>
                      <td style={{ padding: "11px 12px", color: "var(--text-secondary)" }}>
                        {row.musicalFunction}
                      </td>
                      <td style={{ padding: "11px 12px", color: "var(--text-primary)" }}>
                        {row.guitarMapping}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Interactive Fretboard Reference Diagram (Click any dot to hear pitch) */}
          <div className="glass-panel" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="studio-label" style={{ color: "var(--accent-teal)" }}>
                INTERACTIVE REFERENCE DIAGRAM · KEY OF {content.defaultPreset.key} (CLICK ANY DOT TO AUDITION)
              </span>
              <button
                type="button"
                className="studio-btn studio-btn--primary"
                onClick={() => setActiveLessonStep("quiz")}
              >
                Continue to Concept Quiz
                <ArrowRight size={15} />
              </button>
            </div>
            <FretboardSvg
              root={content.defaultPreset.key}
              scaleId={content.defaultPreset.scaleId ?? "ionian"}
              maxFret={12}
              labelMode="degrees"
            />
          </div>
        </div>
      )}

      {/* ====================================================================
          STEP 3 · CONCEPT CHECK QUIZ (Confirms 'Understood' Mastery)
         ==================================================================== */}
      {activeLessonStep === "quiz" && (
        <div className="faceplate-card" style={{ padding: 26, display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div className="studio-label" style={{ color: "var(--accent-amber)", marginBottom: 4 }}>
                STEP 03 · CONCEPT CHECK QUIZ
              </div>
              <div style={{ fontSize: 18, fontWeight: 600 }}>
                Confirm Your Theoretical Understanding (3/3 to Unlock &lsquo;Understood&rsquo;)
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
                    let bg = "rgba(255,255,255,0.02)";
                    if (answered) {
                      if (optIdx === q.correctIndex) {
                        borderCol = "var(--led-green)";
                        bg = "rgba(99, 190, 140, 0.14)";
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
                            markQuizPassed(ref.subchapter.id);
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
                      color: isCorrect ? "var(--led-green)" : "var(--text-secondary)",
                    }}
                  >
                    <strong>{isCorrect ? "Correct:" : "Explanation:"}</strong> {q.explanation}
                  </div>
                )}
              </div>
            );
          })}

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div className="studio-mono" style={{ fontSize: 13, color: "var(--text-secondary)" }}>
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
          STEP 4 · GUIDED EXERCISE (Interactive Fretboard / Ear / Voicing Drill)
         ==================================================================== */}
      {activeLessonStep === "exercise" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="faceplate-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div>
                <div className="studio-label" style={{ color: "var(--accent-amber)" }}>
                  STEP 04 · GUIDED HANDS-ON EXERCISE
                </div>
                <div style={{ fontSize: 17, fontWeight: 600, marginTop: 2 }}>
                  Complete All 3 Drill Steps With Your Guitar
                </div>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                {ref.subchapter.nodeTypes.length > 1 &&
                  ref.subchapter.nodeTypes.map((nt) => (
                    <button
                      key={nt}
                      type="button"
                      className="studio-btn"
                      style={{
                        borderColor:
                          currentType === nt ? accentFor(nt) : "var(--border-etch)",
                        color: currentType === nt ? accentFor(nt) : "var(--text-secondary)",
                      }}
                      onClick={() => setActiveTemplateType(nt)}
                    >
                      {nt} Tool
                    </button>
                  ))}

                <button
                  type="button"
                  className="studio-btn studio-btn--primary"
                  onClick={() => {
                    setMasteryState(
                      ref.subchapter.id,
                      currentType === "Ear / Voice" ? "heard" : "on_the_fretboard",
                    );
                    setActiveLessonStep("application");
                  }}
                >
                  <CheckCircle2 size={14} />
                  Mark Practiced &amp; Go to Application
                </button>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
              {lesson.exerciseSteps.map((stepText, idx) => {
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
                      border: `1px solid ${done ? "var(--led-green)" : "var(--border-etch)"}`,
                      background: done ? "rgba(99,190,140,0.12)" : "var(--bg-control)",
                      color: "var(--text-primary)",
                      fontSize: 13.5,
                      cursor: "pointer",
                    }}
                  >
                    <div className="studio-label" style={{ color: done ? "var(--led-green)" : "var(--accent-amber)", marginBottom: 4 }}>
                      {done ? "✓ COMPLETED" : `DRILL STEP 0${idx + 1}`}
                    </div>
                    {stepText}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Tool Matching Subchapter NodeType */}
          {currentType === "Map" && <MapTemplate content={content} />}
          {currentType === "Ear / Voice" && <EarVoiceTemplate content={content} />}
          {currentType === "Voicing" && <VoicingTemplate content={content} />}
          {currentType === "Workshop" && <MapTemplate content={content} />}
        </div>
      )}

      {/* ====================================================================
          STEP 5 · MUSICAL APPLICATION (Songwriting Sandbox + Looper + Notes)
         ==================================================================== */}
      {activeLessonStep === "application" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="faceplate-card" style={{ padding: 22, display: "flex", flexDirection: "column", gap: 10 }}>
            <div className="studio-label" style={{ color: "var(--accent-amber)" }}>
              STEP 05 · CREATIVE APPLICATION &amp; SONG VAULT CAPTURE
            </div>
            <div style={{ fontSize: 17, fontWeight: 600 }}>
              {lesson.applicationChallenge}
            </div>
            <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>
              Milestone Goal: {content.chapterMilestoneCue} — Record your guitar loop below with{" "}
              <strong>R</strong> and click <strong>Pin Take</strong> to unlock{" "}
              <strong>Applied in a Song</strong>.
            </div>
          </div>

          <WorkshopTemplate content={content} />

          <div className="glass-panel" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 8 }}>
            <label className="studio-label">PERSONAL SONGWRITING SKETCHPAD (PERSISTED)</label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(ref.subchapter.id, e.target.value)}
              placeholder="Write down chord voicings, vocal melody contours, lyrics, or takeaways from your session..."
              className="studio-input"
              style={{ width: "100%", resize: "vertical", fontSize: 14.5 }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
