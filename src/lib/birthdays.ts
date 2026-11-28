import type { Birthday } from "./types";

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Days in each month (February has 29 so 29 February birthdays can be saved). */
export const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const validDay = (month: number, day: number) => Number.isInteger(month) && Number.isInteger(day) && month >= 1 && month <= 12 && day >= 1 && day <= DAYS_IN_MONTH[month - 1];

export const birthdayLabel = (b: Pick<Birthday, "month" | "day">) => `${b.day} ${MONTHS[b.month - 1] ?? ""}`;

/** Days from `today` (YYYY-MM-DD, India time) to the next time this birthday comes round: 0 = today. */
export function daysUntil(b: Pick<Birthday, "month" | "day">, today: string): number {
  const [y, m, d] = today.split("-").map(Number);
  const start = Date.UTC(y, m - 1, d);
  for (const year of [y, y + 1]) {
    // 29 February is celebrated on 28 February in other years.
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    const day = b.month === 2 && b.day === 29 && !isLeap ? 28 : b.day;
    const next = Date.UTC(year, b.month - 1, day);
    if (next >= start) return Math.round((next - start) / 86_400_000);
  }
  return 366;
}

/** Today's birthdays, the coming week, and the rest of the next 30 days. */
export function birthdayGroups(all: Birthday[], today: string) {
  const withDays = all.filter((b) => b.active).map((b) => ({ ...b, inDays: daysUntil(b, today) })).sort((a, b) => a.inDays - b.inDays || a.name.localeCompare(b.name));
  return {
    today: withDays.filter((b) => b.inDays === 0),
    week: withDays.filter((b) => b.inDays >= 1 && b.inDays <= 7),
    later: withDays.filter((b) => b.inDays > 7 && b.inDays <= 30),
  };
}
