import { STUDIO_PATHS } from "../config";

/**
 * Maps canonical citation prefixes (`[Author · Book, ...]`) to their exact
 * local filenames inside `Guitar App/Bibliography/` (all 18 books).
 */
const BOOK_FILE_MAP: Array<{ match: string; filename: string; label: string }> = [
  {
    match: "Edwards · Fretboard Logic",
    filename:
      "Fretboard Logic SE The Reasoning Behind the Guitars Unique Tuning + Chords Scales and Arpeggios Complete (The Fretboard Logic… (Bill Edwards) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "Fretboard Logic SE — Bill Edwards",
  },
  {
    match: "Kolb · Theory",
    filename: "Music Theory for Guitarists (Tom Kolb) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "Music Theory for Guitarists — Tom Kolb",
  },
  {
    match: "Vogl · Theory",
    filename: "Guitarists Music Theory Book (Peter Vogl) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "Guitarists Music Theory Book — Peter Vogl",
  },
  {
    match: "Vogl · Scales",
    filename: "The Guitarists Scale Book (Peter Vogl) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "The Guitarist's Scale Book — Peter Vogl",
  },
  {
    match: "Kachulis · Harmony",
    filename:
      "The songwriters workshop. Harmony (Kachulis, Jimmy, Feist, Jonathan) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "The Songwriter's Workshop: Harmony — Jimmy Kachulis",
  },
  {
    match: "Kachulis · Melody",
    filename:
      "ilide.info-jimmy-kachulis-the-songwriter-s-workshop-melody-pr_3c02e0920e7d909d12cdc3b39ae63dce.pdf",
    label: "The Songwriter's Workshop: Melody — Jimmy Kachulis",
  },
  {
    match: "Goodrick · Advancing",
    filename: "pdfcoffee.com_the-advancing-guitarist-mick-goodrickpdf-6-pdf-free.pdf",
    label: "The Advancing Guitarist — Mick Goodrick",
  },
  {
    match: "Govan · Creative 1",
    filename: "guthrie_govan_creative_guitar_1_cutting_edge_techniques.pdf",
    label: "Creative Guitar 1 — Guthrie Govan",
  },
  {
    match: "Govan · Creative 2",
    filename:
      "ilide.info-guthrie-govan-creative-guitar-2-advanced-techniques-pdf-pr_73510752424be9ea569c8280a4b6b23c.pdf",
    label: "Creative Guitar 2 — Guthrie Govan",
  },
  {
    match: "Vincent · Three-Note Voicings",
    filename: "Three-Note Voicings and Beyond (Randy Vincent) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "Three-Note Voicings and Beyond — Randy Vincent",
  },
  {
    match: "Shipway · Complete",
    filename:
      "Music Theory for Guitarists, the Complete Method Book (James Shipway) (z-library.sk, 1lib.sk, z-lib.sk).epub",
    label: "Music Theory for Guitarists (Vols. 1–3) — James Shipway",
  },
  {
    match: "Tagliarino · Workbook",
    filename: "Guitar Fretboard Workbook (Barrett Tagliarino) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "Guitar Fretboard Workbook — Barrett Tagliarino",
  },
  {
    match: "Alexander · Practical",
    filename:
      "The Practical Guide to Modern Music Theory for Guitarists Second Edition (Joseph Alexander) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "Practical Guide to Modern Music Theory — Joseph Alexander",
  },
  {
    match: "Harrison · CMT 1",
    filename: "pdfcoffee.com_contemporary-music-theory-level-i-pdf-free (1).pdf",
    label: "Contemporary Music Theory Level One — Mark Harrison",
  },
  {
    match: "Harrison · CMT 2",
    filename: "658144917-Contemporary-music-theory-level-two.pdf",
    label: "Contemporary Music Theory Level Two — Mark Harrison",
  },
  {
    match: "Hutchinson · 21st-Century",
    filename: "MusicTheory.pdf",
    label: "Music Theory for the 21st-Century Classroom — Robert Hutchinson",
  },
  {
    match: "Berklee · Songwriting",
    filename: "ilide.info-berklee-song-writing-pdf-pr_186efdf5c33a04e18fcda5e0776f4398.pdf",
    label: "Berklee Online Songwriting Degree Handbook",
  },
  {
    match: "George · Color Theory",
    filename: "ilide.info-music-theory-pr_35c0e6622a61992aa5d8923b70a45177.pdf",
    label: "Music Theory in Full Color — Mike George",
  },
];

export function resolveCitationToFilePath(
  citation: string,
): { fullPath: string; label: string } | null {
  const lower = citation.toLowerCase();
  for (const entry of BOOK_FILE_MAP) {
    if (lower.includes(entry.match.toLowerCase())) {
      return {
        fullPath: `${STUDIO_PATHS.bibliographyDir}/${entry.filename}`,
        label: entry.label,
      };
    }
  }
  return null;
}
