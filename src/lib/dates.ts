// Calendar days as the market keeps them: India time, ISO yyyy-mm-dd.

const IST = "Asia/Kolkata";
const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: IST, year: "numeric", month: "2-digit", day: "2-digit" });
const hm = new Intl.DateTimeFormat("en-GB", { timeZone: IST, hour: "2-digit", minute: "2-digit" });
const named = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
const short = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", day: "numeric", month: "short" });
const week = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", weekday: "short" });

const utc = (iso: string) => new Date(iso + "T00:00:00Z");

/** The India-time day of a moment (seconds since 1970). */
export const istDay = (sec: number) => ymd.format(new Date(sec * 1000));
/** The India-time clock of a moment, 24-hour. */
export const istTime = (sec: number) => hm.format(new Date(sec * 1000));

/** "Today", "Tomorrow", "Yesterday", else "Mon, 8 Dec". */
export function dayLabel(iso: string, today: string) {
  const d = Math.round((utc(iso).getTime() - utc(today).getTime()) / 864e5);
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d === -1) return "Yesterday";
  return named.format(utc(iso));
}

/** "8 Dec". */
export const shortDate = (iso: string) => short.format(utc(iso));
/** "Mon". */
export const weekday = (iso: string) => week.format(utc(iso));
/** Day of the week, 0 Sunday. */
export const dow = (iso: string) => utc(iso).getUTCDay();
/** Day of the month. */
export const dom = (iso: string) => utc(iso).getUTCDate();

/** Calendar days from a to b. */
export const daysBetween = (a: string, b: string) => Math.round((utc(b).getTime() - utc(a).getTime()) / 864e5);
/** The day n days after. */
export const addDays = (iso: string, n: number) => new Date(utc(iso).getTime() + n * 864e5).toISOString().slice(0, 10);
