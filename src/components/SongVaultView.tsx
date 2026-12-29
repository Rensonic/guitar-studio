import { ArrowUpRight, Disc3, Trash2 } from "lucide-react";
import { getConceptById } from "../data/curriculumLoader";
import { useStudioStore } from "../store/useStudioStore";

export function SongVaultView() {
  const { songVaultTakes, removePinnedTake, openConceptTemplate } =
    useStudioStore();

  if (songVaultTakes.length === 0) {
    return (
      <div
        className="glass-panel"
        style={{
          padding: 36,
          borderStyle: "dashed",
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
        }}
      >
        <Disc3 size={28} color="var(--accent-teal)" />
        <div style={{ fontSize: 18, fontWeight: 600 }}>Your Song Vault is Empty</div>
        <p style={{ margin: 0, maxWidth: 500, fontSize: 15, color: "var(--text-muted)" }}>
          Press <strong>R</strong> in the Bottom Studio Rack Dock to start a 1-bar count-in and record
          a synchronized chord loop, then click <strong>Pin Take</strong> to save it here and mark the
          concept <strong>Applied in a Song</strong>.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {songVaultTakes.map((take) => {
        const ref = getConceptById(take.subchapterId);
        return (
          <div
            key={take.id}
            className="faceplate-card"
            style={{
              padding: 16,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <div>
                <div className="studio-label" style={{ color: "var(--text-muted)" }}>
                  {ref ? `${ref.moduleTitle} › ${ref.chapterTitle}` : "Pinned Song Idea"}
                </div>
                <div style={{ fontSize: 17, fontWeight: 600, marginTop: 2 }}>
                  {take.title}
                </div>
                <div style={{ fontSize: 14, color: "var(--accent-coral)", marginTop: 4 }}>
                  Concept Applied: <strong>{take.conceptTag}</strong>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {ref && (
                  <button
                    type="button"
                    className="studio-btn"
                    onClick={() =>
                      openConceptTemplate(ref.concept.id, ref.concept.nodeTypes[0])
                    }
                  >
                    Open Concept
                    <ArrowUpRight size={12} />
                  </button>
                )}
                <button
                  type="button"
                  className="studio-btn"
                  onClick={() => removePinnedTake(take.id)}
                  title="Remove take"
                  style={{ padding: "6px 8px" }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {take.audioFilePath && (
              <audio controls src={take.audioFilePath} style={{ width: "100%", height: 36 }} />
            )}

            <div className="studio-mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
              Saved {new Date(take.createdAt).toLocaleString()}
            </div>
          </div>
        );
      })}
    </div>
  );
}
