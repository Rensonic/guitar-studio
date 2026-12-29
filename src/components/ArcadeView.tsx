import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  Flame,
  Gamepad2,
  Guitar,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import { referenceEngine } from "../audio/referenceEngine";
import { studioHost } from "../audio/studioHostClient";
import {
  buildGuitarVoicing,
  getAvailableVoicingTemplates,
  indexToPitchClass,
  PITCH_CLASSES,
  SCALES,
  STANDARD_TUNING_MIDI,
  STANDARD_TUNING_NAMES,
} from "../music/theoryEngine";
import type { PitchClass } from "../music/theoryEngine";
import { FretboardSvg } from "./FretboardSvg";
import { useStudioStore } from "../store/useStudioStore";
import type { ArcadeDifficulty } from "../store/useStudioStore";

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
  supportsGuitarInput?: boolean;
}

const ARCADE_MODES: ArcadeModeMeta[] = [
  {
    id: "interval-ear",
    title: "Interval Ear Trainer",
    subtitle:
      "Hear two pitches and identify the musical interval + Song Association anchor",
    badge: "EAR",
  },
  {
    id: "interval-fret",
    title: "Fretboard Interval Geometry",
    subtitle:
      "Read two illuminated fret positions (including across G–B) and name the interval",
    badge: "FRETBOARD",
  },
  {
    id: "fret-sniper",
    title: "Whole-Neck Note Sniper",
    subtitle:
      "Instant pitch-class recall anywhere on the 6 strings — click or play it on your guitar!",
    badge: "NAVIGATION",
    supportsGuitarInput: true,
  },
  {
    id: "voicing-decoder",
    title: "Voicing & Shell Decoder",
    subtitle:
      "Inspect and hear an Open Triad, 3-Note Shell, Drop 2, Sus2, or Add9 grip",
    badge: "VOICING",
  },
  {
    id: "mode-detective",
    title: "Mode & Color Degree",
    subtitle:
      "Identify modes and scales by ear and by their differentiating color degree",
    badge: "MODES",
  },
  {
    id: "harmony-cadence",
    title: "Harmony, Cadence & Songcraft",
    subtitle:
      "Cadences, Borrowed Chords, Tritone Subs, Chord Families & Loop-Breakers",
    badge: "SONGCRAFT",
  },
];

const DIFFICULTY_META: Array<{
  id: ArcadeDifficulty;
  label: string;
  mult: number;
  desc: string;
}> = [
  {
    id: "apprentice",
    label: "Level 1 · Foundation",
    mult: 1,
    desc: "Core diatonic intervals, frets 1–7, 4 choices",
  },
  {
    id: "studio",
    label: "Level 2 · Studio",
    mult: 1.5,
    desc: "All 12 intervals, frets 1–12, extended modes",
  },
  {
    id: "session_pro",
    label: "Level 3 · Session Pro",
    mult: 2.25,
    desc: "Full 15-fret neck, altered scales, 6 choices",
  },
];

const RANKS = [
  { minXp: 0, title: "Demo Sketcher" },
  { minXp: 400, title: "Rhythm Architect" },
  { minXp: 1000, title: "Club Sideman" },
  { minXp: 2000, title: "Studio Sessionist" },
  { minXp: 3500, title: "Harmonic Arranger" },
  { minXp: 5500, title: "Art-Rock Producer" },
  { minXp: 8500, title: "Fretboard Master" },
];

function computeRank(xp: number) {
  let current = RANKS[0];
  let next = RANKS[1] ?? null;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      current = RANKS[i];
      next = RANKS[i + 1] ?? null;
    }
  }
  const span = next ? next.minXp - current.minXp : 1;
  const into = next ? xp - current.minXp : 1;
  return {
    title: current.title,
    nextTitle: next?.title ?? "Max Rank",
    pct: next ? Math.min(100, Math.round((into / span) * 100)) : 100,
    nextXp: next?.minXp ?? xp,
  };
}

const INTERVAL_BANK = [
  { name: "Minor 2nd (b2)", semi: 1, song: "Jaws Theme", tier: 2 },
  { name: "Major 2nd (2)", semi: 2, song: "Happy Birthday", tier: 1 },
  { name: "Minor 3rd (b3)", semi: 3, song: "Smoke on the Water", tier: 1 },
  { name: "Major 3rd (3)", semi: 4, song: "Oh When the Saints", tier: 1 },
  { name: "Perfect 4th (4)", semi: 5, song: "Here Comes the Bride", tier: 1 },
  { name: "Tritone (#4/b5)", semi: 6, song: "The Simpsons", tier: 2 },
  { name: "Perfect 5th (5)", semi: 7, song: "Star Wars Theme", tier: 1 },
  { name: "Minor 6th (b6)", semi: 8, song: "The Entertainer", tier: 2 },
  {
    name: "Major 6th (6)",
    semi: 9,
    song: "My Bonnie Lies Over the Ocean",
    tier: 1,
  },
  { name: "Minor 7th (b7)", semi: 10, song: "Somewhere", tier: 2 },
  { name: "Major 7th (7)", semi: 11, song: "Take On Me", tier: 2 },
  { name: "Octave (P8)", semi: 12, song: "Over the Rainbow", tier: 1 },
];

const HARMONY_QUESTIONS = [
  {
    prompt:
      "Ending a Verse unresolved on the V chord to create suspense into the Chorus is called a:",
    answer: "Half Cadence",
    choices: [
      "Full (Authentic) Cadence",
      "Half Cadence",
      "Plagal Cadence",
      "Picardy Third",
      "Deceptive Cadence",
      "Phrygian Half Step",
    ],
    explain:
      "A Half Cadence rests on V ('Away'), creating harmonic expectation for the Chorus.",
  },
  {
    prompt:
      "Resolving V → vi instead of V → I to create a sudden melancholic lyric twist is a:",
    answer: "Deceptive Cadence",
    choices: [
      "Deceptive Cadence",
      "Plagal Cadence",
      "Tritone Substitution",
      "Pedal Point",
      "Authentic Cadence",
      "Secondary Dominant",
    ],
    explain:
      "vi shares two tones with I (Tonic family) so V → vi surprises the ear smoothly.",
  },
  {
    prompt:
      "Using Fm (iv) or Ab Major (bVI) inside a C Major song is an example of:",
    answer: "Modal Interchange (Mode Mixture)",
    choices: [
      "Modal Interchange (Mode Mixture)",
      "Diatonic Ionian Harmony",
      "Figured Bass",
      "Oblique Counterpoint",
      "Quartal Planing",
      "Strict Pentatonicism",
    ],
    explain:
      "Borrowing chords from the parallel minor key (C Aeolian) is Modal Interchange.",
  },
  {
    prompt:
      "Which chord substitutes for G7 resolving down by half-step into Cmaj7 because it shares the exact B–F tritone?",
    answer: "Db7 (bII7 Tritone Sub)",
    choices: [
      "Db7 (bII7 Tritone Sub)",
      "F#m7",
      "Em7 (iii7)",
      "Am7 (vi7)",
      "Bbmaj7",
      "D7 (V7/V)",
    ],
    explain:
      "G7 (B & F) and Db7 (F & Cb/B) share identical guide tones a tritone apart.",
  },
  {
    prompt:
      "Which three diatonic major-key chords belong to the stable Tonic Family?",
    answer: "I, iii, vi",
    choices: [
      "I, iii, vi",
      "ii, IV, V",
      "V, vii°, ii",
      "I, IV, vii°",
      "ii, iii, V",
      "IV, V, vi",
    ],
    explain:
      "iii and vi each share two of three triad pitches with I, acting as Tonic stand-ins.",
  },
  {
    prompt:
      "Holding a constant D bass note beneath shifting Dm7 – G/D – Bb/D – C/D chords is which loop-breaker operation?",
    answer: "Add a Pedal Point",
    choices: [
      "Add a Pedal Point",
      "Subtract Chords",
      "Enharmonic Modulation",
      "Retrograde",
      "Tritone Substitution",
      "Metric Modulation",
    ],
    explain:
      "A stationary bass pedal builds hypnotic tension beneath changing upper harmonies.",
  },
  {
    prompt:
      "When a vocal melody stays around one pitch while the guitar bass line walks steadily downward, the counterpoint is:",
    answer: "Oblique Motion",
    choices: [
      "Oblique Motion",
      "Parallel Motion",
      "Contrary Motion",
      "Similar Motion",
      "Canon",
      "Hocket",
    ],
    explain:
      "Oblique motion keeps one voice stationary while the other moves independently.",
  },
  {
    prompt:
      "Turning Em7 (iii7) into E7 in the key of C Major so it pulls strongly into Am7 creates a:",
    answer: "Secondary Dominant (V7/vi)",
    choices: [
      "Secondary Dominant (V7/vi)",
      "Plagal IV → I Cadence",
      "Neapolitan bII",
      "Quartal Voicing",
      "Picardy Third",
      "Pedal Point",
    ],
    explain:
      "Raising G to G# turns E minor into E7, the temporary V7 of A minor (vi).",
  },
];

interface ChallengeRound {
  promptText: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  targetPitchClass?: PitchClass;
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
  const {
    arcadeStatsByMode,
    recordArcadeRound,
    arcadeXp,
    arcadeDifficulty,
    setArcadeDifficulty,
  } = useStudioStore();

  const [activeMode, setActiveMode] = useState<ArcadeModeId>("interval-ear");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [seed, setSeed] = useState(1);
  const [rewardSfxOn, setRewardSfxOn] = useState(true);
  const [guitarInputOn, setGuitarInputOn] = useState(false);
  const [livePlayedNote, setLivePlayedNote] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const voicingTemplates = useMemo(() => getAvailableVoicingTemplates(), []);
  const diffMeta =
    DIFFICULTY_META.find((d) => d.id === arcadeDifficulty) ??
    DIFFICULTY_META[1];
  const choiceCount = arcadeDifficulty === "session_pro" ? 6 : 4;
  const maxFretForDiff =
    arcadeDifficulty === "apprentice"
      ? 7
      : arcadeDifficulty === "studio"
        ? 12
        : 15;

  const round: ChallengeRound = useMemo(() => {
    void seed;
    const distractorCount = choiceCount - 1;

    if (activeMode === "interval-ear") {
      const pool =
        arcadeDifficulty === "apprentice"
          ? INTERVAL_BANK.filter((i) => i.tier === 1)
          : INTERVAL_BANK;
      const target = pickRandom(pool);
      const rootMidi = 48 + Math.floor(Math.random() * 14);
      const targetMidi = rootMidi + target.semi;
      const harmonic = arcadeDifficulty === "session_pro";
      const distractors = shuffle(
        pool.filter((i) => i.name !== target.name),
      )
        .slice(0, distractorCount)
        .map((i) => i.name);

      return {
        promptText: harmonic
          ? "Listen to the simultaneous harmonic dyad and identify the interval:"
          : "Listen to the two melodic pitches and identify the interval:",
        options: shuffle([target.name, ...distractors]),
        correctAnswer: target.name,
        explanation: `${target.name} (${target.semi} semitones) · Song Anchor: "${target.song}".`,
        onPlayAudio: () =>
          referenceEngine.playInterval(rootMidi, targetMidi, harmonic),
      };
    }

    if (activeMode === "interval-fret") {
      const pool =
        arcadeDifficulty === "apprentice"
          ? INTERVAL_BANK.filter((i) => i.tier === 1 && i.semi <= 9)
          : INTERVAL_BANK.filter((i) => i.semi >= 1 && i.semi <= 12);
      const s1 = Math.floor(Math.random() * 5);
      const f1 = 2 + Math.floor(Math.random() * (maxFretForDiff - 4));
      const s2 = s1 + 1 + Math.floor(Math.random() * Math.min(2, 5 - s1));
      const m1 = STANDARD_TUNING_MIDI[s1] + f1;
      const target = pickRandom(pool);
      const m2 = m1 + target.semi;
      const f2 = m2 - STANDARD_TUNING_MIDI[s2];

      if (f2 >= 0 && f2 <= maxFretForDiff) {
        const distractors = shuffle(
          INTERVAL_BANK.filter((i) => i.name !== target.name),
        )
          .slice(0, distractorCount)
          .map((i) => i.name);

        return {
          promptText:
            "Identify the interval between the two illuminated fret positions (account for any G–B shift):",
          options: shuffle([target.name, ...distractors]),
          correctAnswer: target.name,
          explanation: `${target.semi} semitones = ${target.name} (Song Anchor: "${target.song}").`,
          highlightPositions: [
            { stringIndex: s1, fret: f1 },
            { stringIndex: s2, fret: f2 },
          ],
          onPlayAudio: () => referenceEngine.playInterval(m1, m2, false),
        };
      }

      const f2Same = Math.min(maxFretForDiff, f1 + target.semi);
      const actualSemi = Math.max(1, f2Same - f1);
      const fallbackTarget =
        INTERVAL_BANK.find((i) => i.semi === actualSemi) ?? INTERVAL_BANK[2];
      const distractors = shuffle(
        INTERVAL_BANK.filter((i) => i.name !== fallbackTarget.name),
      )
        .slice(0, distractorCount)
        .map((i) => i.name);
      return {
        promptText: "Identify the single-string interval shown on the neck:",
        options: shuffle([fallbackTarget.name, ...distractors]),
        correctAnswer: fallbackTarget.name,
        explanation: `${actualSemi} frets apart = ${fallbackTarget.name}.`,
        highlightPositions: [
          { stringIndex: s1, fret: f1 },
          { stringIndex: s1, fret: f2Same },
        ],
        onPlayAudio: () =>
          referenceEngine.playInterval(
            m1,
            STANDARD_TUNING_MIDI[s1] + f2Same,
            false,
          ),
      };
    }

    if (activeMode === "fret-sniper") {
      const sIdx = Math.floor(Math.random() * 6);
      const fret = 1 + Math.floor(Math.random() * maxFretForDiff);
      const midi = STANDARD_TUNING_MIDI[sIdx] + fret;
      const correctPc = indexToPitchClass(midi);
      const distractors = shuffle(
        PITCH_CLASSES.filter((p) => p !== correctPc),
      ).slice(0, distractorCount);
      return {
        promptText: `Which note sits at String ${6 - sIdx} (${
          STANDARD_TUNING_NAMES[sIdx]
        }), Fret ${fret}?`,
        options: shuffle([correctPc, ...distractors]),
        correctAnswer: correctPc,
        targetPitchClass: correctPc,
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
      const distractors = shuffle(allLabels.filter((l) => l !== answer)).slice(
        0,
        Math.min(distractorCount, allLabels.length - 1),
      );

      return {
        promptText: `Listen and inspect the 6-string grip rooted on ${root} — what voicing structure is this?`,
        options: shuffle([answer, ...distractors]),
        correctAnswer: answer,
        explanation: `${voicing.label}: pitches ${voicing.notes
          .map((n) => `${n.pitchClass}(${n.degree})`)
          .join(" – ")}.`,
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
      const modalPool =
        arcadeDifficulty === "apprentice"
          ? [SCALES.ionian, SCALES.dorian, SCALES.mixolydian, SCALES.aeolian]
          : arcadeDifficulty === "studio"
            ? [
                SCALES.lydian,
                SCALES.ionian,
                SCALES.mixolydian,
                SCALES.dorian,
                SCALES.aeolian,
                SCALES.phrygian,
                SCALES.harmonic_minor,
                SCALES.melodic_minor,
              ]
            : [
                SCALES.lydian,
                SCALES.mixolydian,
                SCALES.dorian,
                SCALES.phrygian,
                SCALES.harmonic_minor,
                SCALES.melodic_minor,
                SCALES.phrygian_dominant,
                SCALES.lydian_dominant,
                SCALES.altered,
                SCALES.whole_tone,
              ];
      const chosen = pickRandom(modalPool);
      const baseMidi = 50;
      const distractors = shuffle(
        modalPool.filter((m) => m.name !== chosen.name),
      )
        .slice(0, Math.min(distractorCount, modalPool.length - 1))
        .map((m) => m.name);

      return {
        promptText:
          arcadeDifficulty === "session_pro"
            ? "Listen closely to the scale over D — identify the mode or scale purely by ear:"
            : `Listen to the scale — degrees [${chosen.degreeLabels.join(
                " – ",
              )}]. Identify it:`,
        options: shuffle([chosen.name, ...distractors]),
        correctAnswer: chosen.name,
        explanation: `${chosen.name} (${chosen.degreeLabels.join(" – ")})${
          chosen.differentiatingDegree
            ? ` · Signature color degree: ${chosen.differentiatingDegree}`
            : ""
        }.`,
        onPlayAudio: () => {
          chosen.intervals.forEach((semi, idx) => {
            referenceEngine.playNote(baseMidi + semi, 0.45, idx * 0.23);
          });
          referenceEngine.playNote(
            baseMidi + 12,
            0.7,
            chosen.intervals.length * 0.23,
          );
        },
      };
    }

    const hq = pickRandom(HARMONY_QUESTIONS);
    const distractors = shuffle(
      hq.choices.filter((c) => c !== hq.answer),
    ).slice(0, distractorCount);
    return {
      promptText: hq.prompt,
      options: shuffle([hq.answer, ...distractors]),
      correctAnswer: hq.answer,
      explanation: hq.explain,
    };
  }, [
    activeMode,
    seed,
    voicingTemplates,
    arcadeDifficulty,
    choiceCount,
    maxFretForDiff,
  ]);

  const currentStats = arcadeStatsByMode[activeMode] ?? {
    highScore: 0,
    bestStreak: 0,
    roundsPlayed: 0,
  };

  const handleAnswer = useCallback(
    (opt: string) => {
      if (selectedOption !== null) return;
      setSelectedOption(opt);
      if (opt === round.correctAnswer) {
        const nextStreak = streak + 1;
        const pts = Math.round((100 + streak * 30) * diffMeta.mult);
        const nextScore = score + pts;
        const xpEarned = Math.round(25 * diffMeta.mult + Math.min(40, streak * 5));
        const isNewHigh = nextScore > currentStats.highScore && currentStats.highScore > 0;
        const isMilestone = isNewHigh || nextStreak % 5 === 0;

        setStreak(nextStreak);
        setScore(nextScore);
        recordArcadeRound(activeMode, nextScore, nextStreak, xpEarned);

        if (isNewHigh) {
          setBannerMsg(`NEW HIGH SCORE · ${nextScore} PTS (+${xpEarned} XP)`);
        } else if (nextStreak % 5 === 0) {
          setBannerMsg(`${nextStreak}x STREAK BONUS (+${xpEarned} XP)`);
        } else {
          setBannerMsg(`+${pts} PTS · +${xpEarned} XP`);
        }

        if (rewardSfxOn) {
          referenceEngine.playRewardSound(
            isMilestone ? "milestone" : "correct",
            nextStreak,
          );
        }
      } else {
        setStreak(0);
        setBannerMsg(null);
        recordArcadeRound(activeMode, score, 0, 5);
        if (rewardSfxOn) {
          referenceEngine.playRewardSound("wrong", 0);
        }
      }
    },
    [
      selectedOption,
      round.correctAnswer,
      streak,
      diffMeta.mult,
      score,
      currentStats.highScore,
      recordArcadeRound,
      activeMode,
      rewardSfxOn,
    ],
  );

  // Live Guitar Pitch-Input Detection for Note Sniper!
  const holdCounterRef = useRef<{ note: string; count: number }>({
    note: "",
    count: 0,
  });

  useEffect(() => {
    if (!guitarInputOn || activeMode !== "fret-sniper") {
      setLivePlayedNote(null);
      return;
    }
    void studioHost.setTunerEnabled(true);
    const unsub = studioHost.subscribeTuner((t) => {
      if (
        t.freq > 0 &&
        t.note &&
        (t.clarity ?? 1) > 0.78 &&
        Math.abs(t.cents ?? 0) < 24
      ) {
        setLivePlayedNote(`${t.note}${t.octave ?? ""}`);
        if (holdCounterRef.current.note === t.note) {
          holdCounterRef.current.count += 1;
          if (
            holdCounterRef.current.count >= 3 &&
            selectedOption === null &&
            round.options.includes(t.note)
          ) {
            holdCounterRef.current = { note: "", count: 0 };
            handleAnswer(t.note);
          }
        } else {
          holdCounterRef.current = { note: t.note, count: 1 };
        }
      }
    });
    return () => {
      unsub();
    };
  }, [guitarInputOn, activeMode, selectedOption, round.options, handleAnswer]);

  const nextQuestion = () => {
    setSelectedOption(null);
    setBannerMsg(null);
    setSeed((s) => s + 1);
  };

  const switchMode = (id: ArcadeModeId) => {
    setActiveMode(id);
    setSelectedOption(null);
    setBannerMsg(null);
    setScore(0);
    setStreak(0);
    setSeed((s) => s + 1);
  };

  const rank = computeRank(arcadeXp);
  const modeMeta = ARCADE_MODES.find((m) => m.id === activeMode);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Top Player XP Rank, Difficulty Tier & Reward Audio Bar */}
      <div
        className="glass-panel"
        style={{
          padding: "12px 18px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 14,
        }}
      >
        {/* Rank & XP Bar */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Award size={20} color="var(--accent-amber)" />
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontWeight: 600, fontSize: 14.5 }}>
                {rank.title}
              </span>
              <span
                className="studio-mono"
                style={{ fontSize: 11.5, color: "var(--accent-amber)" }}
              >
                {arcadeXp} XP
              </span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginTop: 4,
              }}
            >
              <div
                style={{
                  width: 140,
                  height: 5,
                  borderRadius: 999,
                  background: "var(--bg-control)",
                  border: "1px solid var(--border-etch)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${rank.pct}%`,
                    background: "var(--accent-amber)",
                  }}
                />
              </div>
              <span
                className="studio-mono"
                style={{ fontSize: 10.5, color: "var(--text-muted)" }}
              >
                Next: {rank.nextTitle} ({rank.nextXp} XP)
              </span>
            </div>
          </div>
        </div>

        {/* 3 Difficulty Tiers + Sound FX + Guitar Input */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              padding: 3,
              borderRadius: 6,
              background: "var(--bg-control)",
              border: "1px solid var(--border-etch)",
              gap: 3,
            }}
          >
            {DIFFICULTY_META.map((d) => {
              const active = arcadeDifficulty === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  title={d.desc}
                  onClick={() => {
                    setArcadeDifficulty(d.id);
                    nextQuestion();
                  }}
                  className="studio-btn"
                  style={{
                    padding: "4px 10px",
                    fontSize: 11.5,
                    border: "none",
                    background: active
                      ? "var(--btn-primary-bg)"
                      : "transparent",
                    color: active
                      ? "var(--text-primary)"
                      : "var(--text-muted)",
                  }}
                >
                  {d.label} ({d.mult}x)
                </button>
              );
            })}
          </div>

          {modeMeta?.supportsGuitarInput && (
            <button
              type="button"
              onClick={() => setGuitarInputOn((v) => !v)}
              className={`studio-btn ${
                guitarInputOn ? "studio-btn--primary" : ""
              }`}
              style={{ padding: "5px 10px", fontSize: 11.5 }}
              title="Play the note on your Focusrite guitar to answer hands-free"
            >
              <Guitar size={13} />
              {guitarInputOn
                ? `Guitar Mic ON${livePlayedNote ? ` (${livePlayedNote})` : ""}`
                : "Answer With Guitar"}
            </button>
          )}

          <button
            type="button"
            onClick={() => setRewardSfxOn((v) => !v)}
            className="studio-btn"
            style={{ padding: "5px 9px", fontSize: 11.5 }}
            title="Toggle musical reward chimes"
          >
            {rewardSfxOn ? (
              <Volume2 size={13} color="var(--led-green)" />
            ) : (
              <VolumeX size={13} />
            )}
            Reward SFX
          </button>
        </div>
      </div>

      {/* 6 Arcade Minigame Selector Cards */}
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
                padding: "13px 16px",
                cursor: "pointer",
                borderColor: active
                  ? "var(--accent-amber)"
                  : "var(--border-etch)",
                display: "flex",
                flexDirection: "column",
                gap: 5,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span
                  className="studio-label"
                  style={{
                    color: active
                      ? "var(--accent-amber)"
                      : "var(--accent-teal)",
                  }}
                >
                  {m.badge}
                </span>
                {st && st.highScore > 0 && (
                  <span
                    className="studio-mono"
                    style={{ fontSize: 11, color: "var(--text-muted)" }}
                  >
                    HI {st.highScore}
                  </span>
                )}
              </div>
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  color: "var(--text-primary)",
                }}
              >
                {m.title}
              </div>
              <div
                style={{
                  fontSize: 12.5,
                  color: "var(--text-secondary)",
                  lineHeight: 1.35,
                }}
              >
                {m.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Arcade Arena */}
      <div
        className="faceplate-card"
        style={{
          padding: 24,
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        {/* Scoreboard HUD */}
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
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Gamepad2 size={18} color="var(--accent-amber)" />
            <span style={{ fontWeight: 600, fontSize: 17 }}>
              {modeMeta?.title}
            </span>
            {bannerMsg && (
              <span
                className="studio-mono"
                style={{
                  fontSize: 11.5,
                  padding: "2px 9px",
                  borderRadius: 999,
                  background: "rgba(99, 190, 140, 0.18)",
                  border: "1px solid var(--led-green)",
                  color: "var(--led-green)",
                  fontWeight: 600,
                }}
              >
                {bannerMsg}
              </span>
            )}
          </div>

          <div
            style={{ display: "flex", alignItems: "center", gap: 20 }}
            className="studio-mono"
          >
            <span style={{ fontSize: 14 }}>
              SCORE{" "}
              <strong style={{ color: "var(--accent-amber)" }}>{score}</strong>
            </span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                fontSize: 14,
              }}
            >
              <Flame size={14} color="var(--accent-coral)" />
              STREAK <strong>{streak}</strong>
            </span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                fontSize: 13,
                color: "var(--text-muted)",
              }}
            >
              <Trophy size={13} color="var(--accent-amber)" />
              BEST {currentStats.highScore}
            </span>
          </div>
        </div>

        {/* Prompt + Audio Trigger */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            flexWrap: "wrap",
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 500 }}>
            {round.promptText}
          </div>
          {round.onPlayAudio && (
            <button
              type="button"
              className="studio-btn studio-btn--primary"
              onClick={round.onPlayAudio}
            >
              <Play size={14} />
              Play Reference Sound
            </button>
          )}
        </div>

        {/* Visual Fretboard Prompt */}
        {round.highlightPositions && (
          <FretboardSvg
            root="C"
            scaleId="ionian"
            maxFret={maxFretForDiff}
            labelMode="notes"
            hideLabels={selectedOption === null}
            highlightPositions={round.highlightPositions}
          />
        )}

        {/* Answer Choices Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              round.options.length > 4
                ? "repeat(3, minmax(0, 1fr))"
                : "repeat(2, minmax(0, 1fr))",
            gap: 10,
          }}
        >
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
                  fontSize: 14.5,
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
                {selectedOption === round.correctAnswer
                  ? "Spot on!"
                  : "Not quite:"}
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
