import { ArrowUpRight, Disc3, Trash2 } from "lucide-react";
import { getSubchapterById } from "../data/curriculumLoader";
import { useStudioStore } from "../store/useStudioStore";

export function SongVaultView() {
  const { songVaultTakes, removePinnedTake, openSubchapterTemplate } =
    useStudioStore();

  if (songVaultTakes.length === 0) {
    return (
      <div
        style={{
          padding: 36,
          borderRadius: "var(--radius-md)",
          background: "var(--bg-panel)",
          border: "1px dashed var(--border-etch)",
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 10,
        }}
      >
        <Disc3 size={28} color="var(--accent-teal)" />
        <div style={{ fontSize: 18, fontWeight: 600 }}>Your Song Vault is Empty</div>
        <p style={{ margin: 0, maxWidth: 480, fontSize: 15, color: "var(--text-muted)" }}>
          Press <strong>R</strong> in the Bottom Studio Rack Dock to record a chord loop through
          your rig, then click <strong>Pin Take</strong> with a short reflection tag to save it here
          and mark the concept <strong>Applied in a Song</strong>.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {songVaultTakes.map((take) => {
        const ref = getSubchapterById(take.subchapterId);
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
                <div className="studio-label" style={{ color: "var(--text-on-cream-muted)" }}>
                  {ref ? `${ref.moduleTitle} › ${ref.chapterTitle}` : "Pinned Idea"}
                </div>
                <div style={{ fontSize: 17, fontWeight: 600, marginTop: 2 }}>
                  {take.title}
                </div>
                <div style={{ fontSize: 14, color: "var(--accent-coral)", marginTop: 4 }}>
                  Concept Used: <strong>{take.conceptTag}</strong>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {ref && (
                  <button
                    type="button"
                    onClick={() =>
                      openSubchapterTemplate(ref.subchapter.id, ref.subchapter.nodeTypes[0])
                    }
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      padding: "6px 10px",
                      borderRadius: 5,
                      border: "none",
                      background: "var(--bg-chassis)",
                      color: "var(--text-primary)",
                      fontFamily: "var(--font-label)",
                      fontSize: 11,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      cursor: "pointer",
                    }}
                  >
                    Open Subchapter
                    <ArrowUpRight size={12} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removePinnedTake(take.id)}
                  title="Remove take"
                  style={{
                    padding: "6px 8px",
                    borderRadius: 5,
                    border: "1px solid var(--border-etch-light)",
                    background: "transparent",
                    color: "var(--text-on-cream-muted)",
                    cursor: "pointer",
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            {take.audioFilePath && (
              <audio controls src={take.audioFilePath} style={{ width: "100%", height: 36 }} />
            )}

            <div className="studio-mono" style={{ fontSize: 11, color: "var(--text-on-cream-muted)" }}>
              Saved {new Date(take.createdAt).toLocaleString()}
            </div>
          </div>
        );
      })}
    </div>
  );
}
