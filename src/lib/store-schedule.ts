/**
 * The store profile stores one human-readable schedule string
 * (`stores.opening_hours`), but the merchant picks it from a day range and two
 * clock controls. Keeping the composition and the parsing here means the form,
 * the seed and the public profile cannot drift into different formats.
 */

/**
 * The barrios Kennedy defines as reference points (migration 04). Used as the
 * fallback when the list cannot be read, so the select is never empty.
 */
export const KENNEDY_BARRIOS = [
  "Bavaria",
  "Castilla",
  "Kennedy Central",
  "Patio Bonito",
  "Tierra Buena",
  "Timiza",
  "Tintal",
] as const;

/** Day ranges offered by the schedule control. */
export const OPENING_DAYS = [
  "Lun–Vie",
  "Lun–Sáb",
  "Lun–Dom",
  "Sáb–Dom",
  "Todos los días",
] as const;

export type OpeningDays = (typeof OPENING_DAYS)[number];

/**
 * The barrio select is fed from `barrio_reference_points`; a failed or empty
 * read falls back to the canonical list so registration never blocks on it.
 */
export function readBarrioOptions(rows: unknown): string[] {
  if (!Array.isArray(rows)) return [...KENNEDY_BARRIOS];

  const values = rows
    .map((row) =>
      row && typeof row === "object" && "barrio" in row
        ? String((row as { barrio: unknown }).barrio ?? "").trim()
        : "",
    )
    .filter((value) => value.length > 0);

  return values.length > 0 ? values : [...KENNEDY_BARRIOS];
}

export type OpeningHours = {
  days: string;
  /** 24-hour "HH:MM", as the native time control submits it. */
  opensAt: string;
  closesAt: string;
};

const CLOCK = /^(\d{1,2}):(\d{2})$/;

/** "06:00" → "6:00 a.m."; anything else is returned untouched. */
export function formatClock(value: string): string {
  const match = CLOCK.exec(value);
  if (!match) return value;

  const hours = Number(match[1]);
  const minutes = match[2];
  const suffix = hours < 12 ? "a.m." : "p.m.";
  const twelveHour = hours % 12 === 0 ? 12 : hours % 12;

  return `${twelveHour}:${minutes} ${suffix}`;
}

/** The value persisted in `stores.opening_hours`. Incomplete input yields "". */
export function composeOpeningHours(hours: Partial<OpeningHours>): string {
  const { days, opensAt, closesAt } = hours;
  if (!days || !opensAt || !closesAt) return "";

  return `${days} · ${formatClock(opensAt)} – ${formatClock(closesAt)}`;
}

/**
 * Reads the stored string back into the three controls so an edit form opens
 * with the merchant's own schedule. Accepts the seed format
 * (`Lun–Dom · 6:00 a.m. – 8:00 p.m.`) and 24-hour text
 * (`Lun a Sáb 6:00-13:00`); anything else returns null and the merchant has to
 * pick again instead of silently keeping a value the form cannot represent.
 */
export function parseOpeningHours(value: string): OpeningHours | null {
  const normalized = value
    .trim()
    .replace(/(\d)\s*a\.\s?m\.?/gi, "$1am")
    .replace(/(\d)\s*p\.\s?m\.?/gi, "$1pm");
  if (!normalized) return null;

  const firstClock = normalized.search(/\d{1,2}:\d{2}/);
  if (firstClock < 0) return null;

  const days = normalized
    .slice(0, firstClock)
    .replace(/[·,\-–\s]+$/u, "")
    .replace(/\s+a\s+/i, "–")
    .trim();
  if (!OPENING_DAYS.includes(days as OpeningDays)) return null;

  const times: string[] = [];
  for (const match of normalized
    .slice(firstClock)
    .matchAll(/(\d{1,2}):(\d{2})\s*(am|pm)?/gi)) {
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    const meridiem = match[3]?.toLowerCase();
    const clock = toClock(hours, minutes, meridiem);
    if (!clock) return null;
    times.push(clock);
  }

  if (times.length < 2) return null;
  return { days, opensAt: times[0], closesAt: times[1] };
}

function toClock(
  hours: number,
  minutes: number,
  meridiem: string | undefined,
): string | null {
  if (!Number.isInteger(minutes) || minutes > 59) return null;

  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    const base = hours % 12;
    const value = meridiem === "pm" ? base + 12 : base;
    return `${String(value).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  }

  if (hours > 23) return null;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
