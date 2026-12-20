import {
  HABITS,
  dateKey,
  addDays,
  last7Days,
  toggleHabit,
  dayProgress,
  habitStreak,
  isPerfectDay,
  perfectDayStreak,
  weekKeys,
  weeklyCount,
  History,
} from '../src/habits';

const dailyIds = HABITS.filter(h => !h.weeklyTarget).map(h => h.id);

test('dateKey uses local calendar date, zero-padded', () => {
  expect(dateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  expect(dateKey(new Date(2026, 11, 19))).toBe('2026-12-19');
});

test('addDays crosses month and year boundaries', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  expect(addDays('2024-02-28', 1)).toBe('2024-02-29'); // leap year
});

test('last7Days ends today, oldest first', () => {
  expect(last7Days('2026-12-19')).toEqual([
    '2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16',
    '2026-12-17', '2026-12-18', '2026-12-19',
  ]);
});

test('toggleHabit adds then removes, without mutating input', () => {
  const empty: History = {};
  const one = toggleHabit(empty, '2026-12-19', 'read');
  expect(one['2026-12-19']).toEqual(['read']);
  expect(empty).toEqual({});
  expect(toggleHabit(one, '2026-12-19', 'read')['2026-12-19']).toEqual([]);
});

test('dayProgress counts only known habits', () => {
  const h: History = {'2026-12-19': ['read', 'sleep', 'bogus']};
  expect(dayProgress(h, '2026-12-19')).toEqual({done: 2, total: 10, pct: 20});
  expect(dayProgress(h, '2026-12-18')).toEqual({done: 0, total: 10, pct: 0});
});

test('habitStreak: today pending does not break yesterday streak', () => {
  const h: History = {
    '2026-12-17': ['steps'],
    '2026-12-18': ['steps'],
  };
  expect(habitStreak(h, 'steps', '2026-12-19')).toBe(2);
  const doneToday = toggleHabit(h, '2026-12-19', 'steps');
  expect(habitStreak(doneToday, 'steps', '2026-12-19')).toBe(3);
  expect(habitStreak(h, 'read', '2026-12-19')).toBe(0);
});

test('habitStreak stops at a gap', () => {
  const h: History = {
    '2026-12-15': ['steps'],
    '2026-12-17': ['steps'],
    '2026-12-18': ['steps'],
    '2026-12-19': ['steps'],
  };
  expect(habitStreak(h, 'steps', '2026-12-19')).toBe(3);
});

test('perfect day excludes weekly train habit', () => {
  const h: History = {'2026-12-19': dailyIds};
  expect(isPerfectDay(h, '2026-12-19')).toBe(true);
  const missingOne: History = {'2026-12-19': dailyIds.slice(1).concat('train')};
  expect(isPerfectDay(missingOne, '2026-12-19')).toBe(false);
});

test('perfectDayStreak counts consecutive perfect days', () => {
  const h: History = {
    '2026-12-17': dailyIds,
    '2026-12-18': dailyIds,
    '2026-12-19': ['read'],
  };
  expect(perfectDayStreak(h, '2026-12-19')).toBe(2);
});

test('weekKeys is Monday-start; weeklyCount tallies train sessions', () => {
  // 2026-12-19 is a Saturday; its week starts Mon 2026-12-14.
  expect(weekKeys('2026-12-19')[0]).toBe('2026-12-14');
  expect(weekKeys('2026-12-19')[6]).toBe('2026-12-20');
  const h: History = {
    '2026-12-14': ['train'],
    '2026-12-16': ['train'],
    '2026-12-19': ['train'],
    '2026-12-13': ['train'], // previous week, excluded
  };
  expect(weeklyCount(h, 'train', '2026-12-19')).toBe(3);
});

import {monthGrid, nextAlarm} from '../src/habits';

describe('calendar + alarm', () => {
  it('monthGrid Dec 2026 Monday-start', () => {
    const g = monthGrid(2026, 11);
    expect(g[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(g.flat().filter(Boolean)).toHaveLength(31);
  });
  it('nextAlarm rolls to tomorrow when past', () => {
    const now = new Date(2026, 11, 19, 23, 0);
    expect(nextAlarm(6, 0, now).getDate()).toBe(20);
    expect(nextAlarm(23, 30, now).getDate()).toBe(19);
  });
});
