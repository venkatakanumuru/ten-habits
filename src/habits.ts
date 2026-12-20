export interface Habit {
  id: string;
  title: string;
  detail: string;
  /** Train is a weekly target (4–5x), not a daily must. */
  weeklyTarget?: {min: number; max: number};
}

export const HABITS: Habit[] = [
  {id: 'no-snooze', title: 'No Snooze Button', detail: 'Get up when the alarm rings. Discipline starts here.'},
  {id: 'outside', title: 'Get Outside Every Morning', detail: 'Start the day with fresh air and natural light.'},
  {id: 'steps', title: 'Walk 8,000–10,000 Steps', detail: 'Make your daily goal non-negotiable.'},
  {id: 'train', title: 'Train 4–5x a Week', detail: 'Pack your gym bag the night before. Show up even when you don’t feel like it.', weeklyTarget: {min: 4, max: 5}},
  {id: 'protein', title: 'Eat High-Protein, Real Food', detail: 'Meal prep every Sunday. Home-cooked, whole foods.'},
  {id: 'health', title: 'Stay on Top of Your Health', detail: 'Drink 2–3L of water daily and take your vitamins.'},
  {id: 'focus', title: 'Do Focused Work Every Day', detail: 'Uninterrupted time toward your studies, business, or a skill.'},
  {id: 'energy', title: 'Protect Your Time and Energy', detail: 'Limit mindless scrolling. Say no to things that drain you.'},
  {id: 'read', title: 'Read 5–10 Pages a Day', detail: 'Make learning part of your daily routine.'},
  {id: 'sleep', title: 'Protect Your Sleep', detail: 'Get 7–9 hours and stick to a consistent sleep schedule.'},
];

/** dateKey (YYYY-MM-DD, local) -> completed habit ids that day */
export type History = Record<string, string[]>;

export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d + n));
}

/** Last 7 date keys ending at `today`, oldest first. */
export function last7Days(today: string): string[] {
  return Array.from({length: 7}, (_, i) => addDays(today, i - 6));
}

export function isDone(history: History, key: string, habitId: string): boolean {
  return (history[key] ?? []).includes(habitId);
}

export function toggleHabit(history: History, key: string, habitId: string): History {
  const day = history[key] ?? [];
  const next = day.includes(habitId) ? day.filter(id => id !== habitId) : [...day, habitId];
  return {...history, [key]: next};
}

export function dayProgress(history: History, key: string): {done: number; total: number; pct: number} {
  const done = (history[key] ?? []).filter(id => HABITS.some(h => h.id === id)).length;
  return {done, total: HABITS.length, pct: Math.round((done / HABITS.length) * 100)};
}

/**
 * Consecutive days ending today (or yesterday, if today isn't done yet —
 * the streak isn't broken until the day ends).
 */
export function habitStreak(history: History, habitId: string, today: string): number {
  let cursor = isDone(history, today, habitId) ? today : addDays(today, -1);
  let streak = 0;
  while (isDone(history, cursor, habitId)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Perfect day = all 9 daily habits done (train is weekly, so excluded). */
export function isPerfectDay(history: History, key: string): boolean {
  return HABITS.filter(h => !h.weeklyTarget).every(h => isDone(history, key, h.id));
}

export function perfectDayStreak(history: History, today: string): number {
  let cursor = isPerfectDay(history, today) ? today : addDays(today, -1);
  let streak = 0;
  while (isPerfectDay(history, cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Monday-start week containing `today`. */
export function weekKeys(today: string): string[] {
  const [y, m, d] = today.split('-').map(Number);
  const dow = new Date(y, m - 1, d).getDay(); // 0 Sun .. 6 Sat
  const monday = addDays(today, -((dow + 6) % 7));
  return Array.from({length: 7}, (_, i) => addDays(monday, i));
}

export function weeklyCount(history: History, habitId: string, today: string): number {
  return weekKeys(today).filter(key => isDone(history, key, habitId)).length;
}

/** Calendar month grid: weeks of dateKeys, Monday-start, null = blank. */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells: (string | null)[] = [
    ...Array.from({length: lead}, () => null),
    ...Array.from({length: daysInMonth}, (_, i) => dateKey(new Date(year, month, i + 1))),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

/** Next alarm Date for HH:MM local, today if future else tomorrow. */
export function nextAlarm(hour: number, minute: number, now: Date): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0);
  if (d.getTime() <= now.getTime()) d.setDate(d.getDate() + 1);
  return d;
}
