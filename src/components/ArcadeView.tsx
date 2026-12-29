import { useCallback, useMemo, useState } from "react";
import { Flame, Gamepad2, Play, RotateCcw, Trophy } from "lucide-react";
import { referenceEngine } from "../audio/referenceEngine";
import {
  buildGuitarVoicing,
  getAvailableVoicingTemplates,
  indexToPitchClass,
  PITCH_CLASSES,
  SCALES,
  STANDARD_TUNING_MIDI,
  STANDARD_TUNING_NAMES,
} from "../music/theoryEngine";
import { FretboardSvg } from "./FretboardSvg";
import { useStudioStore } from "../store/useStudioStore";

type ArcadeModeId =
  | "interval-ear"
  | "interval-fret"
  | "fret-sniper"
  | "voicing-decoder"
  | "mode-detective"
  | "harmony-cadence";

interface ArcadeModeMeta {
  id: ArcadeModeId;
  title: string;
  subtitle: string;
  badge: string;
}

const ARCADE_MODES: ArcadeModeMeta[] = [
  {
    id: "interval-ear",
    title: "Interval Ear Trainer",
    subtitle: "Hear two pitches and identify the exact musical interval + Song Association",
    badge: "EAR",
  },
  {
    id: "interval-fret",
    title: "Fretboard Interval Geometry",
    subtitle: "Read two illuminated fret positions (including across G–B) and name the interval",
    badge: "FRETBOARD",
  },
  {
    id: "fret-sniper",
    title: "Whole-Neck Note & Degree Sniper",
    subtitle: "Instant pitch-class and modal scale-degree recall anywhere on the 6 strings",
    badge: "NAVIGATION",
  },
  {
    id: "voicing-decoder",
    title: "Voicing & 3-Note Shell Decoder",
    subtitle: "See and hear an Open Triad, 3-Note Shell, Sus2, or Add9 grip and decode it",
    badge: "VOICING",
  },
  {
    id: "mode-detective",
    title: "Mode & Differentiating Degree",
    subtitle: "Identify modes by sound and by their single differentiating scale degree",
    badge: "MODES",
  },
  {
    id: "harmony-cadence",
    title: "Harmony, Cadence & Songcraft",
    subtitle: "Cadences, Borrowed Chords, Tritone Subs, Chord Families & Loop-Breakers",
    badge: "SONGCRAFT",
  },
];

const INTERVAL_BANK = [
  { name: "Minor 2nd (b2)", semi: 1, song: "Jaws Theme" },
  { name: "Major 2nd (2)", semi: 2, song: "Happy Birthday" },
  { name: "Minor 3rd (b3)", semi: 3, song: "Smoke on the Water" },
  { name: "Major 3rd (3)", semi: 4, song: "Oh When the Saints" },
  { name: "Perfect 4th (4)", semi: 5, song: "Here Comes the Bride" },
  { name: "Tritone (#4/b5)", semi: 6, song: "The Simpsons" },
  { name: "Perfect 5th (5)", semi: 7, song: "Star Wars Theme" },
  { name: "Minor 6th (b6)", semi: 8, song: "The Entertainer" },
  { name: "Major 6th (6)", semi: 9, song: "My Bonnie Lies Over the Ocean" },
  { name: "Minor 7th (b7)", semi: 10, song: "Somewhere" },
  { name: "Major 7th (7)", semi: 11, song: "Take On Me" },
  { name: "Octave (P8)", semi: 12, song: "Over the Rainbow" },
];

const HARMONY_QUESTIONS = [
  {
    prompt: "Ending a Verse unresolved on the V chord to create suspense into the Chorus is called a:",
    answer: "Half Cadence",
    choices: ["Full (Authentic) Cadence", "Half Cadence", "Plagal Cadence", "Picardy Third"],
    explain: "A Half Cadence rests on V ('Away'), creating harmonic expectation for the Chorus.",
  },
  {
    prompt: "Resolving V → vi instead of V → I to create a sudden melancholic lyric twist is a:",
    answer: "Deceptive Cadence",
    choices: ["Deceptive Cadence", "Plagal Cadence", "Tritone Substitution", "Pedal Point"],
    explain: "vi shares two tones with I (Tonic family) so V → vi surprises the ear smoothly.",
  },
  {
    prompt: "Using Fm (iv) or Ab Major (bVI) inside a C Major song is an example of:",
    answer: "Modal Interchange (Mode Mixture)",
    choices: [
      "Modal Interchange (Mode Mixture)",
      "Diatonic Ionian Harmony",
      "Figured Bass",
      "Oblique Counterpoint",
    ],
    explain: "Borrowing chords from the parallel minor key (C Aeolian) is Modal Interchange.",
  },
  {
    prompt: "Which chord substitutes for G7 resolving down by half-step into Cmaj7 because it shares the exact B–F tritone?",
    answer: "Db7 (bII7 Tritone Sub)",
    choices: ["Db7 (bII7 Tritone Sub)", "F#m7", "Em7 (iii7)", "Am7 (vi7)"],
    explain: "G7 (B & F) and Db7 (F & Cb/B) share identical guide tones a tritone apart.",
  },
  {
    prompt: "Which three diatonic major-key chords belong to the stable Tonic Family?",
    answer: "I, iii, vi",
    choices: ["I, iii, vi", "ii, IV, V", "V, vii°, ii", "I, IV, vii°"],
    explain: "iii and vi each share two of three triad pitches with I, acting as Tonic stand-ins.",
  },
  {
    prompt: "Holding a constant D bass note beneath shifting Dm7 – G/D – Bb/D – C/D chords is which loop-breaker operation?",
    answer: "Add a Pedal Point",
    choices: ["Add a Pedal Point", "Subtract Chords", "Enharmonic Modulation", "Retrograde"],
    explain: "A stationary bass pedal builds hypnotic tension beneath changing upper harmonies.",
  },
  {
    prompt: "When a vocal melody stays around one pitch while the guitar bass line walks steadily downward, the counterpoint is:",
    answer: "Oblique Motion",
    choices: ["Oblique Motion", "Parallel Motion", "Contrary Motion", "Similar Motion"],
    explain: "Oblique motion keeps one voice stationary while the other moves independently.",
  },
  {
    prompt: "Turning Em7 (iii7) into E7 in the key of C Major so it pulls strongly into Am7 creates a:",
    answer: "Secondary Dominant (V7/vi)",
    choices: [
      "Secondary Dominant (V7/vi)",
      "Plagal IV → I Cadence",
      "Neapolitan bII",
      "Quartal Voicing",
    ],
    explain: "Raising G to G# turns E minor into E7, the temporary V7 of A minor (vi).",
  },
];

interface ChallengeRound {
  promptText: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  highlightPositions?: Array<{ stringIndex: number; fret: number }>;
  onPlayAudio?: () => void;
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function ArcadeView() {
  const arcadeStatsByMode = useStudioStore((s) => s.arcadeStatsByMode);
  const recordArcadeRound = useStudioStore((s) => s.recordArcadeRound);

  const [activeMode, setActiveMode] = useState<ArcadeModeId>("interval-ear");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [seed, setSeed] = useState(1);

  const voicingTemplates = useMemo(() => getAvailableVoicingTemplates(), []);

  const round: ChallengeRound = useMemo(() => {
    void seed; // trigger fresh round generation

    if (activeMode === "interval-ear") {
      const target = pickRandom(INTERVAL_BANK);
      const rootMidi = 48 + Math.floor(Math.random() * 14);
      const targetMidi = rootMidi + target.semi;
      const distractors = shuffle(
        INTERVAL_BANK.filter((i) => i.name !== target.name),
      )
        .slice(0, 3)
        .map((i) => i.name);

      return {
        promptText: "Listen to the two notes and identify the interval:",
        options: shuffle([target.name, ...distractors]),
        correctAnswer: target.name,
        explanation: `${target.name} (${target.semi} semitones) · Song Anchor: "${target.song}".`,
        onPlayAudio: () => referenceEngine.playInterval(rootMidi, targetMidi, false),
      };
    }

    if (activeMode === "interval-fret") {
      const s1 = Math.floor(Math.random() * 5); // strings 6..2
      const f1 = 3 + Math.floor(Math.random() * 7);
      const s2 = s1 + 1 + Math.floor(Math.random() * Math.min(2, 5 - s1));
      const m1 = STANDARD_TUNING_MIDI[s1] + f1;
      const target = pickRandom(INTERVAL_BANK.filter((i) => i.semi >= 2 && i.semi <= 11));
      const m2 = m1 + target.semi;
      const f2 = m2 - STANDARD_TUNING_MIDI[s2];

      if (f2 >= 0 && f2 <= 14) {
        const distractors = shuffle(
          INTERVAL_BANK.filter((i) => i.name !== target.name),
        )
          .slice(0, 3)
          .map((i) => i.name);

        return {
          promptText: `Identify the interval between the two illuminated fret positions (watch for any G–B shift!):`,
          options: shuffle([target.name, ...distractors]),
          correctAnswer: target.name,
          explanation: `Lower note MIDI ${m1} → Upper note MIDI ${m2} = ${target.semi} semitones (${target.name}).`,
          highlightPositions: [
            { stringIndex: s1, fret: f1 },
            { stringIndex: s2, fret: f2 },
          ],
          onPlayAudio: () => referenceEngine.playInterval(m1, m2, false),
        };
      }
      // Fallback on same string
      const f2Same = Math.min(14, f1 + target.semi);
      const actualSemi = f2Same - f1;
      const fallbackTarget =
        INTERVAL_BANK.find((i) => i.semi === actualSemi) ?? INTERVAL_BANK[2];
      const distractors = shuffle(
        INTERVAL_BANK.filter((i) => i.name !== fallbackTarget.name),
      )
        .slice(0, 3)
        .map((i) => i.name);
      return {
        promptText: "Identify the interval shown on the fretboard:",
        options: shuffle([fallbackTarget.name, ...distractors]),
        correctAnswer: fallbackTarget.name,
        explanation: `${actualSemi} frets apart = ${fallbackTarget.name}.`,
        highlightPositions: [
          { stringIndex: s1, fret: f1 },
          { stringIndex: s1, fret: f2Same },
        ],
        onPlayAudio: () =>
          referenceEngine.playInterval(m1, STANDARD_TUNING_MIDI[s1] + f2Same, false),
      };
    }

    if (activeMode === "fret-sniper") {
      const sIdx = Math.floor(Math.random() * 6);
      const fret = 1 + Math.floor(Math.random() * 12);
      const midi = STANDARD_TUNING_MIDI[sIdx] + fret;
      const correctPc = indexToPitchClass(midi);
      const distractors = shuffle(PITCH_CLASSES.filter((p) => p !== correctPc)).slice(0, 3);
      return {
        promptText: `Which note sits at String ${6 - sIdx} (${STANDARD_TUNING_NAMES[sIdx]}), Fret ${fret}?`,
        options: shuffle([correctPc, ...distractors]),
        correctAnswer: correctPc,
        explanation: `Open String ${STANDARD_TUNING_NAMES[sIdx]} + ${fret} semitones = ${correctPc}.`,
        highlightPositions: [{ stringIndex: sIdx, fret }],
        onPlayAudio: () => referenceEngine.playNote(midi, 1.0),
      };
    }

    if (activeMode === "voicing-decoder") {
      const root = pickRandom(PITCH_CLASSES);
      const tpl = pickRandom(voicingTemplates);
      const voicing = buildGuitarVoicing(root, tpl.id);
      const answer = `${tpl.quality} (${tpl.category})`;
      const allLabels = Array.from(
        new Set(voicingTemplates.map((t) => `${t.quality} (${t.category})`)),
      );
      const distractors = shuffle(allLabels.filter((l) => l !== answer)).slice(0, 3);

      return {
        promptText: `Listen and inspect the 6-string grip rooted on ${root} — what voicing structure is this?`,
        options: shuffle([answer, ...distractors]),
        correctAnswer: answer,
        explanation: `${voicing.label}: pitches ${voicing.notes.map((n) => `${n.pitchClass}(${n.degree})`).join(" – ")}.`,
        highlightPositions: voicing.notes.map((n) => ({
          stringIndex: n.stringIndex,
          fret: n.fret,
        })),
        onPlayAudio: () =>
          referenceEngine.strumChord(
            voicing.notes.map((n) => n.midi),
            false,
          ),
      };
    }

    if (activeMode === "mode-detective") {
      const modalPool = [
        SCALES.lydian,
        SCALES.ionian,
        SCALES.mixolydian,
        SCALES.dorian,
        SCALES.aeolian,
        SCALES.phrygian,
        SCALES.harmonic_minor,
      ];
      const chosen = pickRandom(modalPool);
      const baseMidi = 50; // D3
      const distractors = shuffle(
        modalPool.filter((m) => m.name !== chosen.name),
      )
        .slice(0, 3)
        .map((m) => m.name);

      return {
        promptText: `Play the scale audio — formula [${chosen.degreeLabels.join(" – ")}]. Which mode/scale is it?`,
        options: shuffle([chosen.name, ...distractors]),
        correctAnswer: chosen.name,
        explanation: `${chosen.name} is defined by ${chosen.differentiatingDegree ? `differentiating degree ${chosen.differentiatingDegree}` : "pure diatonic major intervals"}.`,
        onPlayAudio: () => {
          chosen.intervals.forEach((semi, idx) => {
            referenceEngine.playNote(baseMidi + semi, 0.45, idx * 0.24);
          });
          referenceEngine.playNote(baseMidi + 12, 0.7, chosen.intervals.length * 0.24);
        },
      };
    }

    // harmony-cadence
    const hq = pickRandom(HARMONY_QUESTIONS);
    return {
      promptText: hq.prompt,
      options: shuffle([...hq.choices]),
      correctAnswer: hq.answer,
      explanation: hq.explain,
    };
  }, [activeMode, seed, voicingTemplates]);

  const handleAnswer = useCallback(
    (opt: string) => {
      if (selectedOption !== null) return;
      setSelectedOption(opt);
      if (opt === round.correctAnswer) {
        const nextStreak = streak + 1;
        const nextScore = score + 100 + streak * 25;
        setStreak(nextStreak);
        setScore(nextScore);
        recordArcadeRound(activeMode, nextScore, nextStreak);
      } else {
        setStreak(0);
        recordArcadeRound(activeMode, score, 0);
      }
    },
    [selectedOption, round.correctAnswer, streak, score, recordArcadeRound, activeMode],
  );

  const nextQuestion = () => {
    setSelectedOption(null);
    setSeed((s) => s + 1);
  };

  const switchMode = (id: ArcadeModeId) => {
    setActiveMode(id);
    setSelectedOption(null);
    setScore(0);
    setStreak(0);
    setSeed((s) => s + 1);
  };

  const currentStats = arcadeStatsByMode[activeMode] ?? {
    highScore: 0,
    bestStreak: 0,
    roundsPlayed: 0,
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* Arcade Mode Selector Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 10,
        }}
      >
        {ARCADE_MODES.map((m) => {
          const active = activeMode === m.id;
          const st = arcadeStatsByMode[m.id];
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => switchMode(m.id)}
              className={active ? "faceplate-card" : "glass-panel"}
              style={{
                textAlign: "left",
                padding: "14px 16px",
                cursor: "pointer",
                borderColor: active
                  ? "rgba(207, 166, 110, 0.6)"
                  : "var(--border-etch)",
                display: "flex",
                flexDirection: "column",
                gap: 5,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="studio-label" style={{ color: active ? "var(--accent-amber)" : "var(--accent-teal)" }}>
                  {m.badge}
                </span>
                {st && st.highScore > 0 && (
                  <span className="studio-mono" style={{ fontSize: 11, color: "var(--text-muted)" }}>
                    HI {st.highScore}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 15.5, fontWeight: 600, color: "var(--text-primary)" }}>
                {m.title}
              </div>
              <div style={{ fontSize: 12.5, color: "var(--text-secondary)", lineHeight: 1.35 }}>
                {m.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Arcade Arena */}
      <div className="faceplate-card" style={{ padding: 24, display: "flex", flexDirection: "column", gap: 18 }}>
        {/* Scoreboard HUD */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingBottom: 14,
            borderBottom: "1px solid var(--border-etch)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Gamepad2 size={18} color="var(--accent-amber)" />
            <span style={{ fontWeight: 600, fontSize: 17 }}>
              {ARCADE_MODES.find((m) => m.id === activeMode)?.title}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 20 }} className="studio-mono">
            <span style={{ fontSize: 14 }}>
              SCORE <strong style={{ color: "var(--accent-amber)" }}>{score}</strong>
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 14 }}>
              <Flame size={14} color="var(--accent-coral)" />
              STREAK <strong>{streak}</strong>
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 13, color: "var(--text-muted)" }}>
              <Trophy size={13} color="var(--accent-amber)" />
              BEST {currentStats.highScore}
            </span>
          </div>
        </div>

        {/* Prompt + Optional Audio Trigger */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div style={{ fontSize: 18, fontWeight: 500 }}>{round.promptText}</div>
          {round.onPlayAudio && (
            <button
              type="button"
              className="studio-btn studio-btn--primary"
              onClick={round.onPlayAudio}
            >
              <Play size={14} />
              Play Sound
            </button>
          )}
        </div>

        {/* Visual Fretboard Prompt (for Fretboard Interval, Note Sniper, and Voicing Decoder) */}
        {round.highlightPositions && (
          <FretboardSvg
            root="C"
            scaleId="ionian"
            maxFret={15}
            labelMode="notes"
            hideLabels={selectedOption === null}
            highlightPositions={round.highlightPositions}
          />
        )}

        {/* 4 Arcade Answer Buttons */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
          {round.options.map((opt) => {
            const answered = selectedOption !== null;
            const isRight = opt === round.correctAnswer;
            const isPicked = opt === selectedOption;

            let borderCol = "var(--border-etch)";
            let bg = "var(--bg-control)";
            if (answered) {
              if (isRight) {
                borderCol = "var(--led-green)";
                bg = "rgba(99, 190, 140, 0.16)";
              } else if (isPicked) {
                borderCol = "var(--accent-coral)";
                bg = "rgba(201, 100, 83, 0.18)";
              }
            }

            return (
              <button
                key={opt}
                type="button"
                onClick={() => handleAnswer(opt)}
                style={{
                  padding: "13px 16px",
                  borderRadius: "var(--radius-sm)",
                  border: `1px solid ${borderCol}`,
                  background: bg,
                  color: "var(--text-primary)",
                  fontSize: 15,
                  fontWeight: 500,
                  textAlign: "left",
                  cursor: answered ? "default" : "pointer",
                  transition: "all 120ms ease",
                }}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {/* Instant Explanation & Next Round CTA */}
        {selectedOption !== null && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
              padding: "12px 16px",
              borderRadius: "var(--radius-sm)",
              background: "var(--bg-control)",
              border: "1px solid var(--border-etch)",
            }}
          >
            <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>
              <strong
                style={{
                  color:
                    selectedOption === round.correctAnswer
                      ? "var(--led-green)"
                      : "var(--accent-coral)",
                }}
              >
                {selectedOption === round.correctAnswer ? "Spot on!" : "Not quite:"}
              </strong>{" "}
              {round.explanation}
            </div>
            <button
              type="button"
              className="studio-btn studio-btn--primary"
              onClick={nextQuestion}
            >
              <RotateCcw size={14} />
              Next Round
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
