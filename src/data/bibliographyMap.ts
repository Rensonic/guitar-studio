import { STUDIO_PATHS } from "../config";

export interface BookEntry {
  match: string;
  filename: string;
  label: string;
  format: "pdf" | "epub";
  /**
   * Approximate front-matter page offset (PDF 1-based page = printed page + offset)
   * used when a citation specifies printed `p. X` rather than `PDF p. X`.
   */
  pdfOffset: number;
  totalPages: number;
}

export const BOOK_FILE_MAP: BookEntry[] = [
  {
    match: "Edwards · Fretboard Logic",
    filename:
      "Fretboard Logic SE The Reasoning Behind the Guitars Unique Tuning + Chords Scales and Arpeggios Complete (The Fretboard Logic… (Bill Edwards) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "Fretboard Logic SE — Bill Edwards",
    format: "pdf",
    pdfOffset: 2,
    totalPages: 113,
  },
  {
    match: "Kolb · Theory",
    filename:
      "Music Theory for Guitarists (Tom Kolb) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "Music Theory for Guitarists — Tom Kolb",
    format: "pdf",
    pdfOffset: 2,
    totalPages: 107,
  },
  {
    match: "Vogl · Theory",
    filename:
      "Guitarists Music Theory Book (Peter Vogl) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "Guitarist's Music Theory Book — Peter Vogl",
    format: "pdf",
    pdfOffset: 3,
    totalPages: 88,
  },
  {
    match: "Vogl · Scales",
    filename:
      "The Guitarists Scale Book (Peter Vogl) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "The Guitarist's Scale Book — Peter Vogl",
    format: "pdf",
    pdfOffset: 1,
    totalPages: 89,
  },
  {
    match: "Kachulis · Harmony",
    filename:
      "The songwriters workshop. Harmony (Kachulis, Jimmy, Feist, Jonathan) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "The Songwriter's Workshop: Harmony — Jimmy Kachulis",
    format: "pdf",
    pdfOffset: 14,
    totalPages: 226,
  },
  {
    match: "Kachulis · Melody",
    filename:
      "ilide.info-jimmy-kachulis-the-songwriter-s-workshop-melody-pr_3c02e0920e7d909d12cdc3b39ae63dce.pdf",
    label: "The Songwriter's Workshop: Melody — Jimmy Kachulis",
    format: "pdf",
    pdfOffset: 10,
    totalPages: 164,
  },
  {
    match: "Goodrick · Advancing",
    filename:
      "pdfcoffee.com_the-advancing-guitarist-mick-goodrickpdf-6-pdf-free.pdf",
    label: "The Advancing Guitarist — Mick Goodrick",
    format: "pdf",
    pdfOffset: 0,
    totalPages: 109,
  },
  {
    match: "Govan · Creative 1",
    filename: "guthrie_govan_creative_guitar_1_cutting_edge_techniques.pdf",
    label: "Creative Guitar 1 — Guthrie Govan",
    format: "pdf",
    pdfOffset: 0,
    totalPages: 118,
  },
  {
    match: "Govan · Creative 2",
    filename:
      "ilide.info-guthrie-govan-creative-guitar-2-advanced-techniques-pdf-pr_73510752424be9ea569c8280a4b6b23c.pdf",
    label: "Creative Guitar 2 — Guthrie Govan",
    format: "pdf",
    pdfOffset: 0,
    totalPages: 132,
  },
  {
    match: "Vincent · Three-Note Voicings",
    filename:
      "Three-Note Voicings and Beyond (Randy Vincent) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "Three-Note Voicings and Beyond — Randy Vincent",
    format: "pdf",
    pdfOffset: 6,
    totalPages: 200,
  },
  {
    match: "Shipway · Complete",
    filename:
      "Music Theory for Guitarists, the Complete Method Book (James Shipway) (z-library.sk, 1lib.sk, z-lib.sk).epub",
    label: "Music Theory for Guitarists (Vols. 1–3) — James Shipway",
    format: "epub",
    pdfOffset: 0,
    totalPages: 64,
  },
  {
    match: "Tagliarino · Workbook",
    filename:
      "Guitar Fretboard Workbook (Barrett Tagliarino) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "Guitar Fretboard Workbook — Barrett Tagliarino",
    format: "pdf",
    pdfOffset: 2,
    totalPages: 80,
  },
  {
    match: "Alexander · Practical",
    filename:
      "The Practical Guide to Modern Music Theory for Guitarists Second Edition (Joseph Alexander) (z-library.sk, 1lib.sk, z-lib.sk).pdf",
    label: "Practical Guide to Modern Music Theory — Joseph Alexander",
    format: "pdf",
    pdfOffset: 0,
    totalPages: 108,
  },
  {
    match: "Harrison · CMT 1",
    filename: "pdfcoffee.com_contemporary-music-theory-level-i-pdf-free (1).pdf",
    label: "Contemporary Music Theory Level One — Mark Harrison",
    format: "pdf",
    pdfOffset: 0,
    totalPages: 285,
  },
  {
    match: "Harrison · CMT 2",
    filename: "658144917-Contemporary-music-theory-level-two.pdf",
    label: "Contemporary Music Theory Level Two — Mark Harrison",
    format: "pdf",
    pdfOffset: 8,
    totalPages: 383,
  },
  {
    match: "Hutchinson · 21st-Century",
    filename: "MusicTheory.pdf",
    label: "Music Theory for the 21st-Century Classroom — Robert Hutchinson",
    format: "pdf",
    pdfOffset: 10,
    totalPages: 553,
  },
  {
    match: "Berklee · Songwriting",
    filename:
      "ilide.info-berklee-song-writing-pdf-pr_186efdf5c33a04e18fcda5e0776f4398.pdf",
    label: "Berklee Online Songwriting Degree Handbook",
    format: "pdf",
    pdfOffset: 0,
    totalPages: 25,
  },
  {
    match: "George · Color Theory",
    filename: "ilide.info-music-theory-pr_35c0e6622a61992aa5d8923b70a45177.pdf",
    label: "Music Theory in Full Color — Mike George",
    format: "pdf",
    pdfOffset: 0,
    totalPages: 27,
  },
];

export interface ResolvedCitation {
  fullPath: string;
  label: string;
  match: string;
  format: "pdf" | "epub";
  pdfPage: number;
  printedPage: number | null;
}

/**
 * Parses inline citation strings such as `[Kolb · Theory, Ch. 2, p. 16]` or
 * `[Vincent · Three-Note Voicings, PDF p. 148]` into exact local file path and 1-based PDF page.
 */
export function resolveCitationToFilePath(
  citation: string,
  explicitPdfPage?: number,
): ResolvedCitation | null {
  const lower = citation.toLowerCase();
  for (const entry of BOOK_FILE_MAP) {
    if (lower.includes(entry.match.toLowerCase())) {
      const fullPath = `${STUDIO_PATHS.bibliographyDir}/${entry.filename}`;
      if (explicitPdfPage && explicitPdfPage >= 1) {
        return {
          fullPath,
          label: entry.label,
          match: entry.match,
          format: entry.format,
          pdfPage: Math.min(entry.totalPages, Math.max(1, explicitPdfPage)),
          printedPage: explicitPdfPage,
        };
      }

      const pdfMatch = citation.match(/PDF\s*pp?\.\s*(\d+)/i);
      if (pdfMatch) {
        const pg = Number(pdfMatch[1]);
        return {
          fullPath,
          label: entry.label,
          match: entry.match,
          format: entry.format,
          pdfPage: Math.min(entry.totalPages, Math.max(1, pg)),
          printedPage: pg,
        };
      }

      const pageMatch = citation.match(/\bpp?\.\s*(\d+)/i);
      if (pageMatch) {
        const printed = Number(pageMatch[1]);
        const computed = Math.min(
          entry.totalPages,
          Math.max(1, printed + entry.pdfOffset),
        );
        return {
          fullPath,
          label: entry.label,
          match: entry.match,
          format: entry.format,
          pdfPage: computed,
          printedPage: printed,
        };
      }

      return {
        fullPath,
        label: entry.label,
        match: entry.match,
        format: entry.format,
        pdfPage: Math.max(1, 1 + entry.pdfOffset),
        printedPage: null,
      };
    }
  }
  return null;
}
