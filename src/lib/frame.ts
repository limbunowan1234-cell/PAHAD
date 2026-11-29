// FRAME (pahad.org/frame): how videos are grouped and credited. Set per video in Admin → Videos.
export const FRAME_CATEGORIES = ["Short Film", "Documentary", "Music Video", "Teaser", "Nepali Webseries", "Slam Poetry", "Comedy"] as const;
export const FRAME_CONTRIBUTORS = ["FRAME", "Producer", "Creator", "Individual", "Company", "Student"] as const;

/** The rows on the FRAME page and the categories each one gathers. */
export const FRAME_ROWS = [
  { key: "hill", eyebrow: "Hill narrative cinema", title: "Webseries & short films", categories: ["Nepali Webseries", "Short Film"] },
  { key: "docs", eyebrow: "Non-fiction & first looks", title: "Documentaries & teasers", categories: ["Documentary", "Teaser"] },
  { key: "stage", eyebrow: "Live stage & sound", title: "Music videos, slam poetry & comedy", categories: ["Music Video", "Slam Poetry", "Comedy"] },
] as const;

export const pick = <T extends string>(v: string, list: readonly T[]): T | "" => (list.includes(v as T) ? (v as T) : "");
