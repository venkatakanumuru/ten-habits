import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  HABITS,
  History,
  dateKey,
  dayProgress,
  habitStreak,
  isDone,
  last7Days,
  perfectDayStreak,
  toggleHabit,
  weeklyCount,
} from './src/habits';

const STORAGE_KEY = 'ten-habits-history-v1';
const ACCENT = '#4ade80';

export default function App(): React.JSX.Element {
  const [history, setHistory] = useState<History>({});
  const [today, setToday] = useState(() => dateKey(new Date()));

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(raw => {
        if (raw) {
          setHistory(JSON.parse(raw) as History);
        }
      })
      .catch(() => {});
    const timer = setInterval(() => setToday(dateKey(new Date())), 60_000);
    (timer as unknown as {unref?: () => void}).unref?.();
    return () => clearInterval(timer);
  }, []);

  const toggle = useCallback(
    (habitId: string) => {
      setHistory(prev => {
        const next = toggleHabit(prev, today, habitId);
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
        return next;
      });
    },
    [today],
  );

  const progress = useMemo(() => dayProgress(history, today), [history, today]);
  const perfectStreak = useMemo(
    () => perfectDayStreak(history, today),
    [history, today],
  );
  const week = useMemo(() => last7Days(today), [today]);
  const trainThisWeek = useMemo(
    () => weeklyCount(history, 'train', today),
    [history, today],
  );

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Ten Habits</Text>
        <Text style={styles.subtitle}>{today}</Text>

        <View style={styles.progressRow}>
          <Text style={styles.progressText}>
            {progress.done}/10 · {progress.pct}%
          </Text>
          <Text style={styles.streakText}>
            🔥 {perfectStreak} perfect-day streak
          </Text>
        </View>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, {width: `${progress.pct}%`}]} />
        </View>
        <Text style={styles.trainText}>
          Train this week: {trainThisWeek}/4–5
          {trainThisWeek >= 4 ? ' ✓ target hit' : ''}
        </Text>

        {HABITS.map((habit, i) => {
          const done = isDone(history, today, habit.id);
          const streak = habitStreak(history, habit.id, today);
          return (
            <Pressable
              key={habit.id}
              onPress={() => toggle(habit.id)}
              style={[styles.card, done && styles.cardDone]}
              accessibilityRole="checkbox"
              accessibilityState={{checked: done}}
              accessibilityLabel={habit.title}>
              <View style={[styles.check, done && styles.checkDone]}>
                <Text style={styles.checkMark}>{done ? '✓' : ''}</Text>
              </View>
              <View style={styles.cardText}>
                <Text
                  style={[styles.habitTitle, done && styles.habitTitleDone]}>
                  {i + 1}. {habit.title}
                </Text>
                <Text style={styles.habitDetail}>{habit.detail}</Text>
              </View>
              {streak > 0 && <Text style={styles.habitStreak}>{streak}🔥</Text>}
            </Pressable>
          );
        })}

        <Text style={styles.sectionTitle}>Last 7 days</Text>
        <View style={styles.grid}>
          <View style={styles.gridRow}>
            <Text style={[styles.gridLabel, styles.gridHead]}>{''}</Text>
            {week.map(key => (
              <Text key={key} style={[styles.gridCell, styles.gridHead]}>
                {key.slice(8)}
              </Text>
            ))}
          </View>
          {HABITS.map(habit => (
            <View key={habit.id} style={styles.gridRow}>
              <Text style={styles.gridLabel} numberOfLines={1}>
                {habit.title}
              </Text>
              {week.map(key => (
                <Text
                  key={key}
                  style={[
                    styles.gridCell,
                    isDone(history, key, habit.id)
                      ? styles.dotOn
                      : styles.dotOff,
                  ]}>
                  ●
                </Text>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: '#000'},
  content: {padding: 20, paddingBottom: 40},
  title: {color: '#fff', fontSize: 34, fontWeight: '800'},
  subtitle: {color: '#888', fontSize: 15, marginTop: 2, marginBottom: 20},
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressText: {color: '#fff', fontSize: 22, fontWeight: '700'},
  streakText: {color: ACCENT, fontSize: 15, fontWeight: '600'},
  barTrack: {height: 8, borderRadius: 4, backgroundColor: '#222', marginTop: 10},
  barFill: {height: 8, borderRadius: 4, backgroundColor: ACCENT},
  trainText: {color: '#aaa', fontSize: 14, marginTop: 10, marginBottom: 18},
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#222',
  },
  cardDone: {borderColor: ACCENT},
  check: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: '#555',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  checkDone: {backgroundColor: ACCENT, borderColor: ACCENT},
  checkMark: {color: '#000', fontSize: 17, fontWeight: '800'},
  cardText: {flex: 1},
  habitTitle: {color: '#fff', fontSize: 16, fontWeight: '700'},
  habitTitleDone: {color: ACCENT},
  habitDetail: {color: '#999', fontSize: 13, marginTop: 2},
  habitStreak: {color: '#fff', fontSize: 14, marginLeft: 8},
  sectionTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginTop: 24,
    marginBottom: 12,
  },
  grid: {backgroundColor: '#111', borderRadius: 14, padding: 12},
  gridRow: {flexDirection: 'row', alignItems: 'center', paddingVertical: 3},
  gridLabel: {flex: 1, color: '#ccc', fontSize: 12},
  gridCell: {width: 30, textAlign: 'center', fontSize: 13},
  gridHead: {color: '#777', fontSize: 12},
  dotOn: {color: ACCENT},
  dotOff: {color: '#333'},
});
