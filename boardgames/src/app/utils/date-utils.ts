/**
 * Date and time helpers.
 *
 * Plays store dates as 'YYYY-MM-DD' strings and times as 'HH:mm' (24h) strings.
 * Plain strings sort correctly, avoid time zone surprises, and are easy to
 * store in IndexedDB. These helpers convert them for display.
 */

const pad = (n: number): string => String(n).padStart(2, '0');

/** A Date as a LOCAL 'YYYY-MM-DD' string (not UTC, unlike toISOString). */
export function toISODate(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(): string {
  return toISODate();
}

/** A Date as a local 'HH:mm' string. */
export function toHHmm(d: Date = new Date()): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function daysAgoISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toISODate(d);
}

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** Minutes from start to end. If end is earlier than start, it crosses midnight. */
export function minutesBetween(start: string, end: string): number {
  const diff = toMinutes(end) - toMinutes(start);
  return diff >= 0 ? diff : diff + 24 * 60;
}

/** '2026-11-02' -> '11/2/26' (matches the wireframes) */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${m}/${d}/${String(y).slice(-2)}`;
}

/** '15:02' -> '3:02 PM' */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${pad(m)} ${suffix}`;
}

/** 31 -> '31 min', 302 -> '5hr 2m', 120 -> '2hr' */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}hr ${m}m` : `${h}hr`;
}

/* ---------- Month helpers for the Game Logs month navigator ---------- */

/** '2026-11-02' -> '2026-11' */
export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export function currentMonthKey(): string {
  return monthKey(todayISO());
}

/** shiftMonth('2026-12', 1) -> '2027-01' */
export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/** '2026-11' -> 'November 2026' */
export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}
