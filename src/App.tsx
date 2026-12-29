import appIndex from "./data/app_index_v2.json";

const NODE_BADGES = [
  { label: "Map", color: "var(--accent-teal)", desc: "Fretboard visualization & navigation" },
  { label: "Ear / Voice", color: "var(--accent-blue)", desc: "Aural recognition & singing first" },
  { label: "Voicing", color: "var(--accent-amber)", desc: "6-string grips & voice leading" },
  { label: "Workshop", color: "var(--accent-coral)", desc: "Songwriting & loop breaking" },
];

export default function App() {
  const modules = appIndex.modules ?? [];
  const chapterCount = modules.reduce((acc, m) => acc + (m.chapters?.length ?? 0), 0);
  const subchapterCount = modules.reduce(
    (acc, m) => acc + m.chapters.reduce((cAcc, c) => cAcc + (c.subchapters?.length ?? 0), 0),
    0,
  );

  return (
    <div
      style={{
        display: "grid",
        gridTemplateRows: "var(--header-height) 1fr var(--dock-height)",
        height: "100vh",
        background: "var(--bg-chassis)",
      }}
    >
      {/* Top Studio Header Bar */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 24px",
          borderBottom: "1px solid var(--border-etch)",
          background: "var(--bg-panel)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="studio-led studio-led--green" />
          <span style={{ fontWeight: 700, fontSize: 17, letterSpacing: "0.02em" }}>
            GUITAR STUDIO
          </span>
          <span className="studio-label" style={{ marginLeft: 8 }}>
            MILESTONE 0 · DESIGN SYSTEM READY
          </span>
        </div>
        <span className="studio-mono" style={{ fontSize: 13, color: "var(--text-muted)" }}>
          {modules.length} Modules · {chapterCount} Chapters · {subchapterCount} Subchapters
        </span>
      </header>

      {/* Main Content Preview */}
      <main
        style={{
          display: "grid",
          gridTemplateColumns: "1fr var(--inspector-width)",
          overflow: "hidden",
        }}
      >
        <section style={{ padding: 32, overflowY: "auto" }}>
          <div className="studio-label" style={{ marginBottom: 8 }}>
            NEURAL DSP ARCHETYPE: CORY WONG · VINTAGE STUDIO PALETTE
          </div>
          <h1 style={{ margin: "0 0 24px", fontSize: "var(--text-h1)", fontWeight: 600 }}>
            Non-Linear Skill Tree &amp; 4 Standardized Templates
          </h1>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: 16,
              maxWidth: 780,
            }}
          >
            {NODE_BADGES.map((badge) => (
              <div
                key={badge.label}
                style={{
                  background: "var(--bg-panel)",
                  border: "1px solid var(--border-etch)",
                  borderLeft: `4px solid ${badge.color}`,
                  borderRadius: "var(--radius-md)",
                  padding: "18px 20px",
                }}
              >
                <div className="studio-label" style={{ color: badge.color, marginBottom: 6 }}>
                  [{badge.label}]
                </div>
                <div style={{ fontSize: "var(--text-body-lg)", color: "var(--text-primary)" }}>
                  {badge.desc}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right Cream Faceplate Preview */}
        <aside
          style={{
            padding: 20,
            borderLeft: "1px solid var(--border-etch)",
            background: "var(--bg-chassis)",
          }}
        >
          <div className="faceplate-card" style={{ padding: 20 }}>
            <div className="studio-label" style={{ color: "var(--text-on-cream-muted)", marginBottom: 8 }}>
              PICK UP &amp; PLAY · ZERO TIMERS · ZERO STREAKS
            </div>
            <div style={{ fontSize: "var(--text-h3)", fontWeight: 600, marginBottom: 8 }}>
              Vintage Faceplate Card
            </div>
            <p style={{ margin: "0 0 16px", fontSize: "var(--text-body)", color: "var(--text-on-cream-muted)" }}>
              High-contrast cream surface engineered for 3-foot guitar-in-lap legibility.
            </p>
            <div className="studio-mono" style={{ fontSize: 13, color: "var(--text-on-cream)" }}>
              [Goodrick · Advancing, Single String]
            </div>
          </div>
        </aside>
      </main>

      {/* Bottom Studio Rack Dock */}
      <footer
        className="hardware-grain"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 24px",
          borderTop: "1px solid var(--border-etch)",
          background: "var(--bg-panel)",
          boxShadow: "var(--shadow-rack)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="studio-led studio-led--amber" />
          <span className="studio-label" style={{ color: "var(--text-primary)" }}>
            SIGNAL RIG: ARCHETYPE CORY WONG (COMPANION READY)
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="studio-led studio-led--coral" />
          <span className="studio-label" style={{ color: "var(--text-primary)" }}>
            1-BUTTON PCM CHORD LOOPER (R / SPACE)
          </span>
        </div>
      </footer>
    </div>
  );
}
