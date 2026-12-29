import type { SubchapterRef } from "../types/curriculum";

export interface NomenclatureRow {
  term: string;
  formulaOrSymbol: string;
  musicalFunction: string;
  guitarMapping: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SubchapterLesson {
  theoryParagraphs: string[];
  keyRules: string[];
  visualAidTitle: string;
  visualAidCaption: string;
  nomenclatureTable: NomenclatureRow[];
  quiz: QuizQuestion[];
  exerciseSteps: string[];
  applicationChallenge: string;
}

interface DomainBlueprint {
  match: (ref: SubchapterRef) => boolean;
  theoryContext: string;
  guitarInsight: string;
  visualAidTitle: string;
  visualAidCaption: string;
  table: NomenclatureRow[];
  extraQuiz: [QuizQuestion, QuizQuestion];
  exerciseSteps: (title: string) => string[];
  applicationPrompt: (title: string) => string;
}

const DOMAIN_BLUEPRINTS: DomainBlueprint[] = [
  {
    match: (r) =>
      r.subchapter.id.includes("tuning") ||
      r.subchapter.id.includes("form-vs-chord") ||
      r.subchapter.id.includes("draw-describe-play") ||
      r.subchapter.id.includes("root-shapes"),
    theoryContext:
      "Unlike the linear 1D keyboard, standard guitar tuning (E–A–D–G–B–E) creates a two-dimensional pitch matrix tuned in perfect fourths (5 semitones), interrupted by a single major third (4 semitones) between the G (3rd) and B (2nd) strings. As Bill Edwards establishes in Fretboard Logic, separating the physical guitar form (what your hand plays) from the musical entity (the pitch or chord heard) eliminates rote memorization.",
    guitarInsight:
      "Whenever any interval, triad, or scale fragment crosses from String 3 (G) to String 2 (B), shift the upper note one fret higher toward the bridge to preserve the exact musical interval. Barrett Tagliarino's Draw / Describe / Play protocol reinforces this mentally before muscle memory takes over.",
    visualAidTitle: "String-Pair Tuning Matrix & Octave Root Geometry",
    visualAidCaption:
      "Adjacent string intervals in standard tuning and how the G–B major third shifts movable shapes by +1 fret.",
    table: [
      {
        term: "Strings 6→5, 5→4, 4→3",
        formulaOrSymbol: "Perfect 4th (5 st)",
        musicalFunction: "Symmetrical matrix zones",
        guitarMapping: "Same fret = +5 semitones up",
      },
      {
        term: "Strings 3→2 (G→B Shift)",
        formulaOrSymbol: "Major 3rd (4 st)",
        musicalFunction: "Ergonomic polyphonic warp",
        guitarMapping: "Shift shapes +1 fret toward bridge on B string",
      },
      {
        term: "Strings 2→1 (B→e)",
        formulaOrSymbol: "Perfect 4th (5 st)",
        musicalFunction: "Restores fourths symmetry",
        guitarMapping: "Strings 6 and 1 mirror identical pitch classes",
      },
      {
        term: "Octave Jump (6→4 or 5→3)",
        formulaOrSymbol: "P8 (12 st)",
        musicalFunction: "Root anchor triangulation",
        guitarMapping: "+2 strings up, +2 frets higher",
      },
      {
        term: "Octave Jump Crossing G–B",
        formulaOrSymbol: "P8 (12 st)",
        musicalFunction: "Upper-register root anchor",
        guitarMapping: "+2 strings up (4→2 or 3→1), +3 frets higher",
      },
    ],
    extraQuiz: [
      {
        id: "gb-shift",
        question:
          "Why does every movable interval, chord, or scale shape shift by one fret between the G (3rd) and B (2nd) strings?",
        options: [
          "Because G to B is tuned to a Major 3rd (4 semitones) instead of a Perfect 4th (5 semitones)",
          "Because the B string has lighter gauge tension",
          "Because the 12th fret octave resets the scale formula",
          "Because G to B is tuned to a Perfect 5th",
        ],
        correctIndex: 0,
        explanation:
          "All adjacent string pairs in EADGBE are Perfect 4ths (5 semitones) except G–B, which is a Major 3rd (4 semitones), requiring a +1 fret compensation.",
      },
      {
        id: "form-vs-chord",
        question:
          "In canonical fretboard pedagogy (Edwards), what is the distinction between a 'Form' and a 'Chord'?",
        options: [
          "A Form is only played in open position; a Chord is barred",
          "The Form is the physical fret-hand shape; the Chord is the actual pitched sound determined by fret position",
          "A Form has 3 notes; a Chord has 6 notes",
          "They are identical terms",
        ],
        correctIndex: 1,
        explanation:
          "Playing an 'A Form' barred at the 3rd fret produces a C Major chord: A Form describes the hand geometry, while C Major is the musical sound.",
      },
    ],
    exerciseSteps: (t) => [
      `Visualize "${t}" away from the guitar for 20 seconds: state aloud how the G–B string pair affects the shape.`,
      "Locate one pitch class (e.g., F or Bb) across all six strings slowly without sliding up from the open nut.",
      "Switch the Fretboard Map below to Blank Neck (press V) and click all six locations of your chosen root from memory.",
    ],
    applicationPrompt: (t) =>
      `Play a simple 2-note motif on strings 5–4, then transpose that exact motif across strings 3–2 applying "${t}" cleanly over a recorded chord loop.`,
  },
  {
    match: (r) =>
      r.subchapter.id.includes("caged") ||
      r.subchapter.id.includes("nucleus") ||
      r.subchapter.id.includes("lead-patterns") ||
      r.subchapter.id.includes("3nps"),
    theoryContext:
      "The five open major shapes (C, A, G, E, D) tile end-to-end along the entire length of the fingerboard in an unbroken C–A–G–E–D cycle regardless of key. Inside each chord form sits a compact 3-string 1–3–5 Triad Nucleus and a corresponding pentatonic/diatonic scale form. Connecting forms lengthwise creates Diatonic Lead Patterns (DLP I & II) and 3-Notes-Per-String pathways that free you from vertical single-position 'boxes'.",
    guitarInsight:
      "Every CAGED form shares boundary notes with its neighbors: the upper fret boundary of C Form becomes the lower bar boundary of A Form. Learning where the 1–3–5 nucleus lives inside each form lets you target chord tones effortlessly mid-phrase.",
    visualAidTitle: "Contiguous CAGED Architecture & Longitudinal Pathways",
    visualAidCaption:
      "How the five movable forms interlock sequentially up the neck and extend into longitudinal lead patterns.",
    table: [
      {
        term: "C Form",
        formulaOrSymbol: "Root on Str 5 & 2",
        musicalFunction: "Warm midrange triad frame",
        guitarMapping: "Nucleus (1–3–5) on Strings 5–4–3",
      },
      {
        term: "A Form",
        formulaOrSymbol: "Root on Str 5 & 3",
        musicalFunction: "Compact punchy rock voicing",
        guitarMapping: "Nucleus (1–5–1–3) on Strings 4–3–2",
      },
      {
        term: "G Form",
        formulaOrSymbol: "Root on Str 6, 3 & 1",
        musicalFunction: "Wide open-register spread",
        guitarMapping: "Nucleus (1–3–5) on Strings 6–5–4",
      },
      {
        term: "E Form",
        formulaOrSymbol: "Root on Str 6, 4 & 1",
        musicalFunction: "Primary bar-chord anchor",
        guitarMapping: "Nucleus (1–3–5) on Strings 4–3–2",
      },
      {
        term: "D Form",
        formulaOrSymbol: "Root on Str 4 & 2",
        musicalFunction: "Upper-voice treble clarity",
        guitarMapping: "Partial 1–5–1–3 on Strings 4–3–2–1",
      },
    ],
    extraQuiz: [
      {
        id: "caged-order",
        question:
          "If you play an Eb Major chord using an A Form at the 6th fret, which CAGED form immediately follows higher up the neck for that same Eb Major chord?",
        options: ["C Form", "G Form", "E Form", "D Form"],
        correctIndex: 1,
        explanation:
          "The C–A–G–E–D sequence never changes order: moving up the neck from A Form always leads directly into G Form, then E, D, and C.",
      },
      {
        id: "lead-pattern",
        question:
          "What is the primary musical advantage of Longitudinal Lead Patterns (DLP I/II) or Single-String playing over static single-position scale boxes?",
        options: [
          "They eliminate sharps and flats from the key",
          "They span multiple octaves lengthwise with symmetrical fingerings, breaking predictable vertical 'box' clichés",
          "They only use open strings",
          "They avoid the 3rd degree of every chord",
        ],
        correctIndex: 1,
        explanation:
          "Lengthwise patterns (Edwards / Goodrick) connect adjacent CAGED zones diagonally, encouraging vocal slides and wider register phrasing.",
      },
    ],
    exerciseSteps: () => [
      "Pick one key (e.g., D Major) and play its 5 CAGED chord forms ascending from open position to fret 14.",
      "Inside each position, play only the 3-note 1–3–5 Nucleus, then play 4 notes of the matching scale form.",
      "Connect two adjacent forms diagonally along two strings using a smooth slide shift.",
    ],
    applicationPrompt: () =>
      "Record a 2-chord vamp in the Bottom Looper (R), then improvise a slow vocal melody that travels lengthwise from fret 3 to fret 12 without staying trapped in one 4-fret box.",
  },
  {
    match: (r) => r.moduleId === "intervals-ear-training-time",
    theoryContext:
      "Intervals—the pitch distance between two notes—are the atomic vocabulary of both melody and harmony. Rather than counting frets mechanically, mature musicians hear intervals relative to a tonal center (tonic gravity), recognizing stability (1, 3, 5), mild color (2, 6), and active harmonic tension (4, 7, chromatic alterations) paired with rhythmic subdivision in time.",
    guitarInsight:
      "Linking each interval to a familiar song opening (Tom Kolb's Song Association method) and singing it over a sustained root drone wires your inner ear directly to your fretting hand.",
    visualAidTitle: "Interval Semitone, Inversion & Consonance Reference",
    visualAidCaption:
      "Rule of Nine for interval inversions (e.g. 3rd ↔ 6th, Major ↔ Minor) and core Song Association anchors.",
    table: [
      {
        term: "Minor 3rd / Major 3rd",
        formulaOrSymbol: "b3 (3 st) / 3 (4 st)",
        musicalFunction: "Defines minor vs. major polarity",
        guitarMapping: "Inverts to M6 (9 st) / m6 (8 st)",
      },
      {
        term: "Perfect 4th / Perfect 5th",
        formulaOrSymbol: "4 (5 st) / 5 (7 st)",
        musicalFunction: "Open consonance & suspended pull",
        guitarMapping: "1 string up same fret (P4) / +2 frets (P5)",
      },
      {
        term: "Tritone (#4 / b5)",
        formulaOrSymbol: "6 semitones",
        musicalFunction: "Symmetrical dominant instability",
        guitarMapping: "Divides octave in half; inverts to itself",
      },
      {
        term: "Minor 7th / Major 7th",
        formulaOrSymbol: "b7 (10 st) / 7 (11 st)",
        musicalFunction: "Blues/dominant pull vs. leading-tone tension",
        guitarMapping: "2 frets or 1 fret below octave root",
      },
      {
        term: "Compound Intervals",
        formulaOrSymbol: "9 (=2), 11 (=4), 13 (=6)",
        musicalFunction: "Upper-octave chord extensions",
        guitarMapping: "Simple degree + 7 (voiced above 1–3–7 shell)",
      },
    ],
    extraQuiz: [
      {
        id: "rule-of-nine",
        question:
          "When you invert a Major 3rd (e.g., C up to E becomes E up to C), what interval is produced?",
        options: ["Minor 6th", "Major 6th", "Perfect 5th", "Minor 7th"],
        correctIndex: 0,
        explanation:
          "By the Rule of Nine: 9 − 3 = 6, and Major inverts to Minor—so a Major 3rd always inverts to a Minor 6th (4 + 8 = 12 semitones).",
      },
      {
        id: "leading-tone",
        question:
          "Which scale degree exerts the strongest half-step melodic pull upward into the tonic (1)?",
        options: [
          "The 5th degree",
          "The Major 7th (Leading Tone), sitting one semitone below the tonic",
          "The Major 2nd",
          "The Perfect 4th",
        ],
        correctIndex: 1,
        explanation:
          "Scale degree 7 lies just one half-step below 1, creating urgent upward tendency toward tonic stability.",
      },
    ],
    exerciseSteps: () => [
      "Engage the Root Drone (press D) and listen for 5 seconds without touching the guitar.",
      "Sing the target interval or rhythmic subdivision aloud before fretting a single note.",
      "Locate the sound on your guitar and press V to verify accuracy.",
    ],
    applicationPrompt: () =>
      "Write a short 2-bar vocal + guitar hook built deliberately around one wide expressive interval leap (such as a Minor 6th or Major 6th) over a static bass drone.",
  },
  {
    match: (r) => r.moduleId === "chord-vocabulary-voicings-voice-leading",
    theoryContext:
      "On guitar, playing 6-string bar chords for every harmony crowds the frequency spectrum and forces clumsy position jumps. As Randy Vincent and Tom Kolb demonstrate, stripping chords down to Open Triads (spread beyond one octave), 3-Note Shell Voicings (1–3–7), or Upper-Structure Triads allows effortless voice leading—retaining common tones while moving remaining voices by half or whole steps.",
    guitarInsight:
      "The 5th is the most acoustically redundant chord tone in 7th and extended chords. Omitting the 5th frees your four fretting fingers to voice expressive 3rds, 7ths, 9ths, sus2/add9 colors, and inversions cleanly.",
    visualAidTitle: "Voicing Architecture & Functional Chord Families",
    visualAidCaption:
      "Compact 6-string voicing formulas and diatonic functional families (Tonic, Subdominant, Dominant).",
    table: [
      {
        term: "Open Triad",
        formulaOrSymbol: "1 – 5 – 3 (spread > P8)",
        musicalFunction: "Wide, transparent piano-like clarity",
        guitarMapping: "Raise middle voice of close triad +1 octave",
      },
      {
        term: "3-Note Shell Voicing",
        formulaOrSymbol: "1 – 3 – 7 or 1 – 7 – 3",
        musicalFunction: "Essential harmonic DNA without clutter",
        guitarMapping: "Root on Str 6 or 5; guide tones on Str 4 & 3",
      },
      {
        term: "Sus2 / Sus4 / Add9",
        formulaOrSymbol: "1–2–5 / 1–4–5 / 1–3–5–9",
        musicalFunction: "Suspended ambiguity or shimmering color",
        guitarMapping: "Replaces 3rd (sus) or adds 9th alongside 3rd (add9)",
      },
      {
        term: "Tonic Family",
        formulaOrSymbol: "I, iii, vi",
        musicalFunction: "Home, rest, harmonic stability",
        guitarMapping: "Share 2 of 3 triad tones with I chord",
      },
      {
        term: "Subdominant / Dominant",
        formulaOrSymbol: "ii, IV  →  V7, vii°",
        musicalFunction: "Forward motion → tritone tension",
        guitarMapping: "Guide tones (3 & 7) swap smoothly by semitone in II–V–I",
      },
    ],
    extraQuiz: [
      {
        id: "omit-fifth",
        question:
          "When voicing 7th, 9th, or 13th chords on a 6-string guitar with 4 fingers, which chord tone is most commonly omitted without losing harmonic identity?",
        options: [
          "The 3rd",
          "The 7th",
          "The unaltered Perfect 5th",
          "The tension extension (9th/13th)",
        ],
        correctIndex: 2,
        explanation:
          "The 3rd defines major/minor quality and the 7th defines seventh function; the unaltered 5th reinforces the root overtone and can be safely omitted.",
      },
      {
        id: "open-triad",
        question:
          "How do you transform a cramped close-position triad (1–3–5) into an Open Triad on guitar?",
        options: [
          "Play all three notes on the same string",
          "Displace the middle voice up (or outer voice down) by an octave so the notes span more than an octave",
          "Add a flat-9th on top",
          "Remove the 3rd and double the 5th",
        ],
        correctIndex: 1,
        explanation:
          "Raising the middle note of a close triad by an octave creates an Open Triad (e.g., C–G–E), yielding lush Art-Rock separation.",
      },
    ],
    exerciseSteps: () => [
      "Audition Chord A and Chord B in the Voicing Bench below—notice which notes stay stationary (Teal common tones).",
      "Play the A → B transition slowly on your guitar, keeping common-tone fingers planted or gliding by 1–2 frets.",
      "Transpose the same 2-chord voice-led pair through three keys around the Circle of Fourths (C → F → Bb).",
    ],
    applicationPrompt: () =>
      "Replace a standard open/bar chord progression with Open Triads or 3-Note Shells, record 4 bars into the PCM Looper (R), and sing a topline in the space opened up in the midrange.",
  },
  {
    match: (r) => r.moduleId === "scales-modes-tonal-color",
    theoryContext:
      "A mode is not merely a fretboard finger pattern—it is a specific tonal center plus one signature 'differentiating scale degree' that colors the mood relative to standard Major (Ionian) or Natural Minor (Aeolian). Comparing modes in parallel (all from the same root, e.g., C Lydian vs. C Ionian vs. C Mixolydian) makes their emotional spectrum unmistakable.",
    guitarInsight:
      "To make a mode actually sound modal in composition, emphasize its differentiating degree against the tonic chord (e.g., natural 6 over i in Dorian; #4 over I in Lydian; b7 over I in Mixolydian) and avoid strong V7 → I cadences back to the relative major.",
    visualAidTitle: "Brightness-to-Darkness Modal Spectrum",
    visualAidCaption:
      "Parallel comparison of the seven diatonic modes ordered from brightest (Lydian) to darkest (Locrian).",
    table: [
      {
        term: "Lydian (Major Family)",
        formulaOrSymbol: "1 – 2 – 3 – #4 – 5 – 6 – 7",
        musicalFunction: "Dreamy, floating, cinematic lift",
        guitarMapping: "Differentiating degree: #4 (e.g. Imaj7 – II)",
      },
      {
        term: "Ionian (Major)",
        formulaOrSymbol: "1 – 2 – 3 – 4 – 5 – 6 – 7",
        musicalFunction: "Bright, resolved diatonic reference",
        guitarMapping: "Standard major key center (I – IV – V)",
      },
      {
        term: "Mixolydian (Major Family)",
        formulaOrSymbol: "1 – 2 – 3 – 4 – 5 – 6 – b7",
        musicalFunction: "Bluesy, earthy classic/art-rock swagger",
        guitarMapping: "Differentiating degree: b7 (e.g. I – bVII – IV)",
      },
      {
        term: "Dorian (Minor Family)",
        formulaOrSymbol: "1 – 2 – b3 – 4 – 5 – 6 – b7",
        musicalFunction: "Bittersweet, sophisticated groove minor",
        guitarMapping: "Differentiating degree: nat 6 (e.g. im7 – IV7)",
      },
      {
        term: "Aeolian / Phrygian",
        formulaOrSymbol: "b6 (Aeolian) / b2 (Phrygian)",
        musicalFunction: "Melancholic minor vs. dark Spanish tension",
        guitarMapping: "im – bVI – bVII (Aeolian) / im – bII (Phrygian)",
      },
    ],
    extraQuiz: [
      {
        id: "dorian-diff",
        question:
          "Which single 'differentiating scale degree' distinguishes Dorian from Natural Minor (Aeolian) and gives the im7 → IV7 progression its signature lift?",
        options: ["Sharp 4 (#4)", "Natural 6 (6)", "Flat 2 (b2)", "Major 7 (7)"],
        correctIndex: 1,
        explanation:
          "Natural Minor has a b6, whereas Dorian has a raised Natural 6—turning the iv chord into a bright IV major/dominant7 chord.",
      },
      {
        id: "mode-vs-pattern",
        question:
          "If you play a C Major scale pattern starting on D while the backing band holds a C Major chord, what mode are you actually hearing?",
        options: [
          "D Dorian",
          "Still C Ionian (Major), because the underlying harmonic tonal center is C",
          "D Phrygian",
          "G Mixolydian",
        ],
        correctIndex: 1,
        explanation:
          "Tonal gravity determines modality (Edwards / Kolb): starting on the 2nd note over a C Major chord simply produces C Major starting on its 9th.",
      },
    ],
    exerciseSteps: () => [
      "Turn on the Root Drone (D) and select the target mode on the Fretboard Map below.",
      "Play from root to octave slowly on a single string, pausing for 2 full beats on the coral Differentiating Degree.",
      "Alternate between the parallel Major/Minor scale and the target mode from the SAME root to feel the exact 1-note color shift.",
    ],
    applicationPrompt: () =>
      "Record a 2-chord modal vamp (such as Dm7 – G7 for D Dorian or C – D/C for C Lydian) in the Looper (R) and craft a sparse 4-note hook highlighting the differentiating degree.",
  },
  {
    match: (r) => r.moduleId === "phrasing-melody-articulation",
    theoryContext:
      "Great melodies are spoken in structured musical sentences, not endless streams of eighth notes. As Robert Hutchinson and Jimmy Kachulis detail, memorable hooks grow out of tiny 2-to-4-note Motives developed through rhythmic repetition, intervallic variation, target chord tones on strong beats, expressive non-chord tones (suspensions, appoggiaturas), and breathing space between phrases.",
    guitarInsight:
      "Your fretting fingers act as vocal cords: a quarter-step pre-bend, controlled vibrato, or slide into a 3rd or 7th target note carries far more emotional weight than playing three octaves of mechanical scale runs.",
    visualAidTitle: "Motif Development, Target Notes & Expressive Articulation",
    visualAidCaption:
      "How small melodic cells combine with chord-tone targeting and guitar articulation to create vocal phrasing.",
    table: [
      {
        term: "Motive (Motif)",
        formulaOrSymbol: "2–5 note rhythmic/pitch cell",
        musicalFunction: "Smallest memorable melodic DNA",
        guitarMapping: "Keep rhythm identical while shifting pitches to fit chords",
      },
      {
        term: "Target Note",
        formulaOrSymbol: "Chord tone (3rd / 7th / 1 / 5)",
        musicalFunction: "Outlines harmony without backing chords",
        guitarMapping: "Land on 3rd or 7th on beat 1 of each chord change",
      },
      {
        term: "Suspension / Appoggiatura",
        formulaOrSymbol: "Accented Non-Chord Tone → Step ↓",
        musicalFunction: "Heart-tugging melodic yearning",
        guitarMapping: "Hold 4→3 or 9→1 across the barline, then resolve",
      },
      {
        term: "Phrase Space (Breathing)",
        formulaOrSymbol: "Intentional rests between subphrases",
        musicalFunction: "Lets the listener absorb the statement",
        guitarMapping: "Mute strings cleanly at the end of every 2-bar call",
      },
      {
        term: "Vocal Articulation",
        formulaOrSymbol: "Bend / Slide / Legato / Vibrato",
        musicalFunction: "Humanizes attack & sustain envelope",
        guitarMapping: "Intonate bends to exact target pitch before adding vibrato",
      },
    ],
    extraQuiz: [
      {
        id: "phrasing-core",
        question:
          "According to Bill Edwards and Jimmy Kachulis, what primarily separates expressive melodic phrasing from mechanical scale playing?",
        options: [
          "Playing strictly in 32nd notes across all six strings",
          "Grouping notes into short breathable statements, developing small motives, and landing intentionally on target tones",
          "Never repeating a rhythm twice",
          "Avoiding all chord tones on strong beats",
        ],
        correctIndex: 1,
        explanation:
          "Phrasing organizes notes into punctuated musical sentences with deliberate rhythm, space, and harmonic target points.",
      },
      {
        id: "motive-variation",
        question:
          "Which technique develops a melodic motive across changing chords while keeping it instantly recognizable to the listener?",
        options: [
          "Changing both the rhythm and every interval randomly each bar",
          "Keeping the rhythmic signature intact while adjusting the pitch contour to target the new chord tones",
          "Playing at double tempo every measure",
          "Removing all rests",
        ],
        correctIndex: 1,
        explanation:
          "Rhythmic continuity ('Keep the Rhythm, Change the Shape' — Kachulis) anchors the listener's ear while pitches adapt to harmony.",
      },
    ],
    exerciseSteps: () => [
      "Limit yourself to ONLY 4 notes on two adjacent strings.",
      "Play a 2-bar 'Question' phrase ending on an unresolved chord tone (2, 5, or 7), leave 2 beats of total silence, then play an 'Answer' phrase landing on the 3rd or Root.",
      "Repeat the exact phrase three times: first plucked plain, second with slides/legato, third with a vocal bend + controlled vibrato.",
    ],
    applicationPrompt: () =>
      "Record a slow 4-bar chord loop (R) and compose a single catchy 4-note guitar riff or vocal hook that leaves at least 30% of every measure as open silence.",
  },
  {
    match: (r) =>
      r.moduleId === "songwriting-melody-lyrics-harmony" ||
      r.moduleId === "progressions-cadences-song-structure",
    theoryContext:
      "Songs move forward through intentional contrast across four interwoven layers: Lyrics, Melody (horizontal), Harmony (vertical), and Rhythm. Jimmy Kachulis and Pat Pattison show how chord choice re-colors the emotional subtext of the exact same sung word, how prosody aligns stressed syllables with strong beats or anticipations, and how surgical loop-breaking operations (Subtract, Add, Replace, Pedal Point) plus Cadences (Home & Away) turn a 4-bar loop into distinct Verse, Pre-Chorus, Chorus, and Bridge sections.",
    guitarInsight:
      "Keep Verses harmonically open or conversational (avoiding a heavy V→I cadence at the end of the verse) so your Chorus arrival on the title and Full Cadence hits with maximum emotional release.",
    visualAidTitle: "Song Architecture, Prosody & Loop-Breaker Operations",
    visualAidCaption:
      "How cadence choices, rhythmic phrasing, and pitch operations sculpt contrasting song sections from minimal material.",
    table: [
      {
        term: "Coloring a Word / Phrase",
        formulaOrSymbol: "Same vocal pitch + new bass/chord",
        musicalFunction: "Shifts emotional subtext of the lyric",
        guitarMapping: "Test note E over Cmaj7 (3rd), Am9 (5th), Fmaj7 (7th), Dm9 (9th)",
      },
      {
        term: "Loop-Breaker Operations",
        formulaOrSymbol: "Subtract · Add · Replace · Pedal",
        musicalFunction: "Derives contrasting sections from 1 loop",
        guitarMapping: "Hold a 5th-string A or D pedal under shifting upper triads",
      },
      {
        term: "Cadences (Home & Away)",
        formulaOrSymbol: "Full (V→I) / Half (→V) / Deceptive (V→vi)",
        musicalFunction: "Closure vs. cliffhanger vs. emotional twist",
        guitarMapping: "End Verse on Half/IV; save Full cadence for Chorus hook",
      },
      {
        term: "Prosody & Beat Strength",
        formulaOrSymbol: "4/4 Stress: Beat 1 > 3 > 2 & 4 > &",
        musicalFunction: "Makes lyrics sound natural, never forced",
        guitarMapping: "Place stressed title syllables on Beat 1 or upbeat anticipation",
      },
      {
        term: "Melody vs. Bass Motion",
        formulaOrSymbol: "Oblique & Contrary Counterpoint",
        musicalFunction: "Independent 2-voice depth while singing",
        guitarMapping: "Descending slash-chord bass while vocal melody ascends",
      },
    ],
    extraQuiz: [
      {
        id: "coloring-word",
        question:
          "In Kachulis's 'Coloring a Word' technique, how do you dramatically alter the emotional meaning of a held lyric word without changing the sung melody note?",
        options: [
          "Sing it twice as fast",
          "Reharmonize the underlying chord so the same sung note becomes a different chord degree (e.g., shifting from a stable root to a poignant maj7 or 9th)",
          "Mute the guitar completely",
          "Transpose the entire song up a tritone",
        ],
        correctIndex: 1,
        explanation:
          "Harmony supplies the emotional subtext: a single melody pitch takes on radically different colors depending on the chord beneath it.",
      },
      {
        id: "section-contrast",
        question:
          "Why do hit and art-rock songwriters frequently avoid a strong Full (V → I) cadence at the end of a Verse?",
        options: [
          "Because V chords are difficult to fret on guitar",
          "Leaving the Verse harmonically 'open' (Half or unresolved cadence) preserves forward momentum so the Chorus tonic arrival feels earned",
          "Verses are not allowed to use minor chords",
          "Full cadences only work in 3/4 meter",
        ],
        correctIndex: 1,
        explanation:
          "If the Verse already resolves completely home, the Chorus loses harmonic lift. Ending the Verse 'Away' makes the Chorus 'Home' land powerfully.",
      },
    ],
    exerciseSteps: () => [
      "Audition Version A (your 4-bar starter loop) in the Workshop grid below while singing or humming a simple 1-line vocal melody.",
      "Click one Loop-Breaker button (Add Pedal Tone or Replace) to create Version B, and sing the EXACT same melody over it to hear the emotional shift.",
      "Check prosody: make sure your most important word lands on Beat 1 or an eighth-note upbeat anticipation.",
    ],
    applicationPrompt: () =>
      "Turn one 4-bar loop into a connected 8-bar Verse → Pre-Chorus transition using a Pedal Point or Deceptive Cadence, record it into the Looper (R), and pin it to your Song Vault.",
  },
  {
    match: () => true, // Advanced Harmony & Experimental Vault fallback
    theoryContext:
      "Once diatonic harmony feels intuitive, composers expand their emotional palette through Chord-Family Substitution, Modal Interchange (borrowing chords like iv, bVI, bVII, or bIII from the parallel key), Secondary Dominants (V7/x), Tritone Substitutions (bII7 creating chromatic bass lines), Pivot-Chord Modulations, and 21st-century textures like Quartal/Secundal harmony, Impressionist planing, and Additive Minimalism.",
    guitarInsight:
      "On guitar, chromatic harmony and impressionist planing are uniquely intuitive: sliding a single Open Triad or Quartal 4ths voicing parallel up and down the neck produces Debussy- and Radiohead-like harmonic colors effortlessly.",
    visualAidTitle: "Chromatic Reharmonization, Mode Mixture & Modern Colors",
    visualAidCaption:
      "High-impact harmonic devices for injecting cinematic surprise and smooth chromatic voice leading.",
    table: [
      {
        term: "Modal Interchange (Mixture)",
        formulaOrSymbol: "Borrow iv, bVI, bVII, bIII in Major",
        musicalFunction: "Instant bittersweet nostalgia or drama",
        guitarMapping: "IV → iv → I (major 3rd of IV drops by 1 fret to b3)",
      },
      {
        term: "Secondary Dominant",
        formulaOrSymbol: "V7/ii, V7/V, V7/vi",
        musicalFunction: "Temporarily tonicizes a diatonic target",
        guitarMapping: "Turn iii7 into III7 (raise G→G#) pulling strongly into vi",
      },
      {
        term: "Tritone Substitution",
        formulaOrSymbol: "bII7 replaces V7 (shared 3 & b7)",
        musicalFunction: "Silky chromatic descending bass (ii → bII7 → I)",
        guitarMapping: "3-note shell of Db7 shares exact tritone (F & Cb/B) with G7",
      },
      {
        term: "Pivot-Chord Modulation",
        formulaOrSymbol: "Shared diatonic chord bridges Key A → Key B",
        musicalFunction: "Seamless key change between song sections",
        guitarMapping: "Am7 = vi7 in C Major → reinterpreted as ii7 in G Major",
      },
      {
        term: "Quartal / Planing / Minimalism",
        formulaOrSymbol: "Stacked 4ths (1–4–b7) / Parallel shifts",
        musicalFunction: "Open modern Art-Rock suspense & hypnosis",
        guitarMapping: "Bar 3 adjacent strings at one fret (4–3–2 adjusted +1 on B)",
      },
    ],
    extraQuiz: [
      {
        id: "tritone-sub",
        question:
          "Why can Db7 smoothly substitute for G7 when resolving down to Cmaj7 (Tritone Substitution)?",
        options: [
          "They share the exact same root note",
          "They share the exact same unstable tritone guide tones (B/Cb and F), with roles of 3rd and b7 swapped",
          "Db7 has no sharps or flats",
          "Both chords belong to the C Major diatonic scale",
        ],
        correctIndex: 1,
        explanation:
          "G7 has 3rd = B and b7 = F; Db7 has b7 = Cb (B) and 3rd = F. Sharing that tritone creates an effortless half-step bass descent Dm7 → Db7 → Cmaj7.",
      },
      {
        id: "mode-mixture",
        question:
          "Playing an F minor (iv) or Ab Major (bVI) chord inside a C Major song is a classic example of:",
        options: [
          "Modal Interchange / Mode Mixture (borrowing from parallel C Minor)",
          "Strict C Ionian diatonic harmony",
          "12-Tone Serialism",
          "An Authentic V → I cadence",
        ],
        correctIndex: 0,
        explanation:
          "Borrowing chords from the parallel minor key (C Aeolian) while keeping C as tonic is the definition of Modal Interchange / Mode Mixture.",
      },
    ],
    exerciseSteps: () => [
      "Play a clean diatonic 4-bar progression (e.g., Cmaj7 – Am7 – Fmaj7 – G7) to establish the listener's expectation.",
      "Inject ONE chromatic color from this subchapter (e.g., Fmaj7 → Fm6 borrowed iv, or E7 secondary dominant into Am7).",
      "Listen closely to the single chromatic voice moving by half-step across the change.",
    ],
    applicationPrompt: () =>
      "Write an 8-bar Art-Rock Bridge or Outro using one borrowed chord or chromatic substitution from this concept, loop it with R, and layer an ambient melody on top.",
  },
];

/**
 * Synthesizes a complete, canonical 5-step lesson for ANY of the 78 subchapters
 * combining its exact `app_index_v2.json` metadata (`highYieldFocus`, `sources`,
 * `suggestedFoundation`, `connectsTo`) with rich domain tables and a 3-question quiz.
 */
export function buildSubchapterLesson(ref: SubchapterRef): SubchapterLesson {
  const bp =
    DOMAIN_BLUEPRINTS.find((b) => b.match(ref)) ??
    DOMAIN_BLUEPRINTS[DOMAIN_BLUEPRINTS.length - 1];

  const { subchapter } = ref;

  // Question 1 is always custom-anchored to this exact subchapter's highYieldFocus
  const customQ1: QuizQuestion = {
    id: `${subchapter.id}-q1`,
    question: `What is the core musical focus of "${subchapter.title}"?`,
    options: [
      subchapter.highYieldFocus,
      "Memorizing isolated finger patterns as fast as possible without listening to harmonic context",
      "Restricting all guitar parts strictly to open-string root notes in one key",
      "Avoiding chord tones and rhythmic structure when writing songs",
    ],
    correctIndex: 0,
    explanation: `Grounded directly in ${subchapter.sources.join(", ")}: ${subchapter.highYieldFocus}`,
  };

  // Deterministic rotation so option 0 isn't always the correct slot!
  const shift =
    subchapter.id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 4;
  const rotatedOptions = [...customQ1.options];
  const answerText = rotatedOptions[0];
  rotatedOptions.splice(0, 1);
  rotatedOptions.splice(shift, 0, answerText);
  const q1Final: QuizQuestion = {
    ...customQ1,
    options: rotatedOptions,
    correctIndex: shift,
  };

  return {
    theoryParagraphs: [
      subchapter.highYieldFocus,
      bp.theoryContext,
      bp.guitarInsight,
    ],
    keyRules: [
      `Primary Lens: ${subchapter.nodeTypes.join(" + ")}${subchapter.guitarAdaptation ? " (6-String Ergonomic Adaptation)" : ""}`,
      subchapter.suggestedFoundation.length > 0
        ? `Builds Upon: ${subchapter.suggestedFoundation.join(", ")}`
        : "Entry Point: Direct foundational concept — no prerequisites required.",
      subchapter.connectsTo.length > 0
        ? `Unlocks Next: ${subchapter.connectsTo.join(", ")}`
        : "Capstone concept ready for direct songwriting application.",
    ],
    visualAidTitle: bp.visualAidTitle,
    visualAidCaption: bp.visualAidCaption,
    nomenclatureTable: bp.table,
    quiz: [q1Final, bp.extraQuiz[0], bp.extraQuiz[1]],
    exerciseSteps: bp.exerciseSteps(subchapter.title),
    applicationChallenge: bp.applicationPrompt(subchapter.title),
  };
}
