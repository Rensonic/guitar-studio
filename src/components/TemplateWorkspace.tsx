import { ArrowLeft, BookOpen } from "lucide-react";
import { getSubchapterById } from "../data/curriculumLoader";
import { getSubchapterContent } from "../data/contentLoader";
import { useStudioStore } from "../store/useStudioStore";
import { MasteryRing } from "./MasteryRing";
import { MapTemplate } from "./templates/MapTemplate";
import { EarVoiceTemplate } from "./templates/EarVoiceTemplate";
import { VoicingTemplate } from "./templates/VoicingTemplate";
import { WorkshopTemplate } from "./templates/WorkshopTemplate";
import type { NodeType } from "../types/curriculum";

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
    activeTemplateType,
    setActiveTemplateType,
    setActiveView,
    setSourcesDrawerOpen,
    masteryById,
    setMasteryState,
    notesById,
    setNote,
  } = useStudioStore();

  const ref = selectedSubchapterId
    ? getSubchapterById(selectedSubchapterId)
    : undefined;

  if (!ref) {
    return (
      <div style={{ color: "var(--text-muted)" }}>
        Select a subchapter from the Skill Tree to begin.
      </div>
    );
  }

  const content = getSubchapterContent(ref);
  const currentType: NodeType = ref.subchapter.nodeTypes.includes(activeTemplateType)
    ? activeTemplateType
    : ref.subchapter.nodeTypes[0] ?? "Map";
  const mastery = masteryById[ref.subchapter.id] ?? ref.subchapter.masteryState;
  const note = notesById[ref.subchapter.id] ?? "";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Shared Template Header Bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          paddingBottom: 14,
          borderBottom: "1px solid var(--border-etch)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            type="button"
            onClick={() => setActiveView("skill-tree")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 11px",
              borderRadius: 5,
              border: "1px solid var(--border-etch)",
              background: "var(--bg-panel)",
              color: "var(--text-primary)",
              fontFamily: "var(--font-label)",
              fontSize: 12,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            <ArrowLeft size={13} />
            Skill Tree
          </button>

          <div>
            <div className="studio-label" style={{ color: accentFor(currentType) }}>
              {ref.moduleTitle} › {ref.chapterTitle}
            </div>
            <h1 style={{ margin: "2px 0 0", fontSize: 22, fontWeight: 600 }}>
              {ref.subchapter.title}
            </h1>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {/* Multi-NodeType Switcher Pills */}
          {ref.subchapter.nodeTypes.length > 1 && (
            <div style={{ display: "flex", gap: 4 }}>
              {ref.subchapter.nodeTypes.map((nt) => (
                <button
                  key={nt}
                  type="button"
                  onClick={() => setActiveTemplateType(nt)}
                  style={{
                    padding: "5px 10px",
                    borderRadius: 4,
                    border: `1px solid ${currentType === nt ? accentFor(nt) : "var(--border-etch)"}`,
                    background:
                      currentType === nt ? "var(--bg-panel-elevated)" : "transparent",
                    color: currentType === nt ? accentFor(nt) : "var(--text-muted)",
                    fontFamily: "var(--font-label)",
                    fontSize: 11,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                  }}
                >
                  {nt}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setSourcesDrawerOpen(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 11px",
              borderRadius: 5,
              border: "1px solid var(--border-etch)",
              background: "var(--bg-panel)",
              color: "var(--text-primary)",
              fontFamily: "var(--font-mono)",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            <BookOpen size={13} color="var(--accent-teal)" />
            Sources ({ref.subchapter.sources.length})
          </button>
        </div>
      </div>

      {/* Core Takeaway Strip */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          padding: "12px 16px",
          borderRadius: "var(--radius-sm)",
          background: "var(--bg-panel)",
          borderLeft: `4px solid ${accentFor(currentType)}`,
        }}
      >
        <div style={{ fontSize: 15, color: "var(--text-primary)" }}>
          {content.coreTakeaway}
        </div>
        <MasteryRing
          state={mastery}
          size={40}
          onChange={(next) => setMasteryState(ref.subchapter.id, next)}
        />
      </div>

      {/* Active Standardized Template */}
      {currentType === "Map" && <MapTemplate content={content} />}
      {currentType === "Ear / Voice" && <EarVoiceTemplate content={content} />}
      {currentType === "Voicing" && <VoicingTemplate content={content} />}
      {currentType === "Workshop" && <WorkshopTemplate content={content} />}

      {/* Personal Practice Notes (Persisted Per Subchapter) */}
      <div
        style={{
          padding: 14,
          borderRadius: "var(--radius-md)",
          background: "var(--bg-panel)",
          border: "1px solid var(--border-etch)",
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        <label className="studio-label">PERSONAL NOTES &amp; SONG IDEAS</label>
        <textarea
          rows={2}
          value={note}
          onChange={(e) => setNote(ref.subchapter.id, e.target.value)}
          placeholder="Jot down riffs, voicings, or lyric ideas tied to this subchapter..."
          style={{
            width: "100%",
            resize: "vertical",
            padding: "8px 10px",
            borderRadius: 5,
            border: "1px solid var(--border-etch)",
            background: "var(--bg-chassis)",
            color: "var(--text-primary)",
            fontSize: 14,
            fontFamily: "var(--font-display)",
          }}
        />
      </div>
    </div>
  );
}
