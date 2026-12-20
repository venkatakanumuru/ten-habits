import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import notifee, {RepeatFrequency, TriggerType} from '@notifee/react-native';
import {
  HABITS,
  History,
  dateKey,
  dayProgress,
  habitStreak,
  isDone,
  isPerfectDay,
  monthGrid,
  nextAlarm,
  perfectDayStreak,
  toggleHabit,
  weeklyCount,
} from './src/habits';

const STORAGE_KEY = 'ten-habits-history-v1';
const ALARM_KEY = 'ten-habits-alarm-v1';
const ALARM_ID = 'ten-habits-no-snooze-alarm';
const GREEN = '#16a34a';
const INK = '#111827';
const MUTED = '#6b7280';
const BG = '#faf7f2';
const CARD = '#ffffff';
const LINE = '#e7e0d4';

const ICONS: Record<string, string> = {
  'no-snooze': '⏰',
  outside: '🌅',
  steps: '👟',
  train: '🏋️',
  protein: '🍳',
  health: '💧',
  focus: '🎯',
  energy: '🔋',
  read: '📖',
  sleep: '🌙',
};

type Tab = 'today' | 'calendar' | 'alarm';
interface AlarmState {
  enabled: boolean;
  hour: number;
  minute: number;
}

function fmtTime(hour: number, minute: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}

async function scheduleAlarm(alarm: AlarmState): Promise<void> {
  await notifee.cancelTriggerNotification(ALARM_ID).catch(() => {});
  if (!alarm.enabled) return;
  const perm = await notifee.requestPermission();
  if (perm.authorizationStatus === 0) {
    throw new Error('Notifications off. Enable in iPhone Settings → Ten Habits.');
  }
  const when = nextAlarm(alarm.hour, alarm.minute, new Date());
  await notifee.createTriggerNotification(
    {
      id: ALARM_ID,
      title: '⏰ Get up. No snooze.',
      body: 'Alarm rings once. Feet on floor, outside light, discipline starts here.',
      ios: {sound: 'default', foregroundPresentationOptions: {alert: true, badge: true, sound: true}},
    },
    {type: TriggerType.TIMESTAMP, timestamp: when.getTime(), repeatFrequency: RepeatFrequency.DAILY},
  );
}

export default function App(): React.JSX.Element {
  const [tab, setTab] = useState<Tab>('today');
  const [history, setHistory] = useState<History>({});
  const [today, setToday] = useState(() => dateKey(new Date()));
  const [alarm, setAlarm] = useState<AlarmState>({enabled: false, hour: 6, minute: 0});
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [selected, setSelected] = useState(today);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(raw => raw && setHistory(JSON.parse(raw) as History))
      .catch(() => {});
    AsyncStorage.getItem(ALARM_KEY)
      .then(raw => raw && setAlarm(JSON.parse(raw) as AlarmState))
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

  const saveAlarm = useCallback(async (next: AlarmState) => {
    setAlarm(next);
    await AsyncStorage.setItem(ALARM_KEY, JSON.stringify(next)).catch(() => {});
    try {
      await scheduleAlarm(next);
      if (next.enabled) {
        Alert.alert('Alarm set', `${fmtTime(next.hour, next.minute)} daily. No snooze button.`);
      }
    } catch (e) {
      Alert.alert('Alarm not set', e instanceof Error ? e.message : 'Try again.');
    }
  }, []);

  const progress = useMemo(() => dayProgress(history, today), [history, today]);
  const perfectStreak = useMemo(() => perfectDayStreak(history, today), [history, today]);
  const trainThisWeek = useMemo(() => weeklyCount(history, 'train', today), [history, today]);
  const grid = useMemo(() => monthGrid(calYear, calMonth), [calYear, calMonth]);
  const selProgress = dayProgress(history, selected);
  const monthName = new Date(calYear, calMonth, 1).toLocaleString('en-US', {month: 'long', year: 'numeric'});

  const moveMonth = (dir: number) => {
    const d = new Date(calYear, calMonth + dir, 1);
    setCalYear(d.getFullYear());
    setCalMonth(d.getMonth());
  };

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.content}>
        {tab === 'today' && (
          <>
            <Text style={styles.kicker}>{today}</Text>
            <Text style={styles.title}>Ten Habits</Text>
            <View style={styles.hero}>
              <Text style={styles.heroBig}>{progress.done}/10</Text>
              <View style={styles.heroSide}>
                <Text style={styles.heroText}>{progress.pct}% today</Text>
                <Text style={styles.heroText}>🔥 {perfectStreak} perfect-day streak</Text>
                <Text style={styles.heroText}>🏋️ Train {trainThisWeek}/4–5 this week</Text>
              </View>
            </View>
            <View style={styles.barTrack}>
              <View style={[styles.barFill, {width: `${progress.pct}%`}]} />
            </View>
            {HABITS.map(habit => {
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
                  <Text style={styles.icon}>{ICONS[habit.id]}</Text>
                  <View style={styles.cardText}>
                    <Text style={[styles.habitTitle, done && styles.habitTitleDone]}>{habit.title}</Text>
                    <Text style={styles.habitDetail}>{habit.detail}</Text>
                  </View>
                  {streak > 0 && <Text style={styles.streak}>{streak}🔥</Text>}
                  <View style={[styles.check, done && styles.checkDone]}>
                    <Text style={styles.checkMark}>{done ? '✓' : ''}</Text>
                  </View>
                </Pressable>
              );
            })}
          </>
        )}

        {tab === 'calendar' && (
          <>
            <Text style={styles.kicker}>History</Text>
            <Text style={styles.title}>Calendar</Text>
            <View style={styles.monthRow}>
              <Pressable onPress={() => moveMonth(-1)} style={styles.navBtn}><Text style={styles.navText}>‹</Text></Pressable>
              <Text style={styles.monthName}>{monthName}</Text>
              <Pressable onPress={() => moveMonth(1)} style={styles.navBtn}><Text style={styles.navText}>›</Text></Pressable>
            </View>
            <View style={styles.calCard}>
              <View style={styles.calRow}>
                {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => (
                  <Text key={d} style={styles.calHead}>{d}</Text>
                ))}
              </View>
              {grid.map((week, wi) => (
                <View key={wi} style={styles.calRow}>
                  {week.map((key, di) => {
                    if (!key) return <View key={di} style={styles.calCell} />;
                    const p = dayProgress(history, key);
                    const perfect = isPerfectDay(history, key);
                    return (
                      <Pressable
                        key={key}
                        onPress={() => setSelected(key)}
                        style={[
                          styles.calCell,
                          perfect && styles.calPerfect,
                          !perfect && p.done > 0 && styles.calSome,
                          key === today && styles.calToday,
                          key === selected && styles.calSelected,
                        ]}>
                        <Text style={[styles.calDay, perfect && styles.calDayPerfect]}>{Number(key.slice(8))}</Text>
                        <Text style={[styles.calCount, perfect && styles.calDayPerfect]}>{p.done > 0 ? `${p.done}/10` : ''}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>
            <Text style={styles.sectionTitle}>{selected} · {selProgress.done}/10</Text>
            {HABITS.map(habit => {
              const done = isDone(history, selected, habit.id);
              return (
                <View key={habit.id} style={styles.miniRow}>
                  <Text style={styles.icon}>{ICONS[habit.id]}</Text>
                  <Text style={[styles.miniTitle, done && styles.habitTitleDone]}>{habit.title}</Text>
                  <Text style={done ? styles.miniDone : styles.miniMiss}>{done ? '✓' : '—'}</Text>
                </View>
              );
            })}
          </>
        )}

        {tab === 'alarm' && (
          <>
            <Text style={styles.kicker}>Habit 1</Text>
            <Text style={styles.title}>No Snooze Alarm</Text>
            <Text style={styles.lead}>
              “No snooze” means: alarm rings, you get up immediately. No 9-minute snooze, no second alarm. One ring, feet on floor.
            </Text>
            <View style={styles.alarmCard}>
              <Text style={styles.alarmTime}>{fmtTime(alarm.hour, alarm.minute)}</Text>
              <Text style={styles.habitDetail}>{alarm.enabled ? 'Daily · no snooze' : 'Off'}</Text>
              <View style={styles.stepRow}>
                <Stepper label="Hour" onMinus={() => saveAlarm({...alarm, hour: (alarm.hour + 23) % 24})} onPlus={() => saveAlarm({...alarm, hour: (alarm.hour + 1) % 24})} />
                <Stepper label="Minute" onMinus={() => saveAlarm({...alarm, minute: (alarm.minute + 55) % 60})} onPlus={() => saveAlarm({...alarm, minute: (alarm.minute + 5) % 60})} />
              </View>
              <Pressable
                style={[styles.alarmBtn, alarm.enabled && styles.alarmBtnOff]}
                onPress={() => saveAlarm({...alarm, enabled: !alarm.enabled})}>
                <Text style={styles.alarmBtnText}>{alarm.enabled ? 'Turn alarm off' : 'Turn alarm on'}</Text>
              </Pressable>
            </View>
            <Text style={styles.lead}>iPhone notification alarm. Allow notifications when asked. Keep phone across room for real no-snooze.</Text>
          </>
        )}
      </ScrollView>

      <View style={styles.tabBar}>
        {(
          [
            ['today', '✓', 'Today'],
            ['calendar', '📅', 'Calendar'],
            ['alarm', '⏰', 'Alarm'],
          ] as [Tab, string, string][]
        ).map(([key, icon, label]) => (
          <Pressable key={key} onPress={() => setTab(key)} style={styles.tabBtn}>
            <Text style={[styles.tabIcon, tab === key && styles.tabActive]}>{icon}</Text>
            <Text style={[styles.tabLabel, tab === key && styles.tabActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

function Stepper({label, onMinus, onPlus}: {label: string; onMinus: () => void; onPlus: () => void}): React.JSX.Element {
  return (
    <View style={styles.stepper}>
      <Text style={styles.habitDetail}>{label}</Text>
      <View style={styles.stepBtns}>
        <Pressable onPress={onMinus} style={styles.navBtn}><Text style={styles.navText}>−</Text></Pressable>
        <Pressable onPress={onPlus} style={styles.navBtn}><Text style={styles.navText}>+</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: BG},
  content: {padding: 20, paddingBottom: 32},
  kicker: {color: GREEN, fontSize: 13, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase'},
  title: {color: INK, fontSize: 36, fontWeight: '900', marginTop: 4, marginBottom: 16},
  lead: {color: MUTED, fontSize: 16, lineHeight: 23, marginBottom: 16},
  hero: {flexDirection: 'row', alignItems: 'center', backgroundColor: INK, borderRadius: 20, padding: 18},
  heroBig: {color: '#fff', fontSize: 48, fontWeight: '900', marginRight: 18},
  heroSide: {flex: 1, gap: 4},
  heroText: {color: '#e5e7eb', fontSize: 15, fontWeight: '600'},
  barTrack: {height: 10, borderRadius: 5, backgroundColor: LINE, marginVertical: 14, overflow: 'hidden'},
  barFill: {height: 10, borderRadius: 5, backgroundColor: GREEN},
  card: {flexDirection: 'row', alignItems: 'center', backgroundColor: CARD, borderRadius: 18, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: LINE},
  cardDone: {borderColor: GREEN, backgroundColor: '#f0fdf4'},
  icon: {fontSize: 24, marginRight: 12},
  cardText: {flex: 1},
  habitTitle: {color: INK, fontSize: 17, fontWeight: '800'},
  habitTitleDone: {color: GREEN},
  habitDetail: {color: MUTED, fontSize: 13, marginTop: 3, lineHeight: 18},
  streak: {color: INK, fontSize: 14, marginRight: 10},
  check: {width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: '#d1d5db', alignItems: 'center', justifyContent: 'center'},
  checkDone: {backgroundColor: GREEN, borderColor: GREEN},
  checkMark: {color: '#fff', fontSize: 18, fontWeight: '900'},
  monthRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12},
  monthName: {color: INK, fontSize: 20, fontWeight: '800'},
  navBtn: {width: 42, height: 42, borderRadius: 21, backgroundColor: CARD, borderWidth: 1, borderColor: LINE, alignItems: 'center', justifyContent: 'center'},
  navText: {color: INK, fontSize: 24, fontWeight: '800'},
  calCard: {backgroundColor: CARD, borderRadius: 20, borderWidth: 1, borderColor: LINE, padding: 12},
  calRow: {flexDirection: 'row'},
  calHead: {flex: 1, textAlign: 'center', color: MUTED, fontSize: 12, fontWeight: '800', paddingVertical: 6},
  calCell: {flex: 1, aspectRatio: 0.82, alignItems: 'center', justifyContent: 'center', borderRadius: 12, margin: 2},
  calSome: {backgroundColor: '#dcfce7'},
  calPerfect: {backgroundColor: GREEN},
  calToday: {borderWidth: 2, borderColor: INK},
  calSelected: {borderWidth: 2, borderColor: '#f59e0b'},
  calDay: {color: INK, fontSize: 16, fontWeight: '800'},
  calDayPerfect: {color: '#fff'},
  calCount: {color: MUTED, fontSize: 10, fontWeight: '700'},
  sectionTitle: {color: INK, fontSize: 20, fontWeight: '900', marginTop: 22, marginBottom: 10},
  miniRow: {flexDirection: 'row', alignItems: 'center', backgroundColor: CARD, borderRadius: 14, borderWidth: 1, borderColor: LINE, padding: 12, marginBottom: 8},
  miniTitle: {flex: 1, color: INK, fontSize: 15, fontWeight: '700'},
  miniDone: {color: GREEN, fontSize: 18, fontWeight: '900'},
  miniMiss: {color: '#d1d5db', fontSize: 18, fontWeight: '900'},
  alarmCard: {backgroundColor: CARD, borderRadius: 24, borderWidth: 1, borderColor: LINE, padding: 24, alignItems: 'center', marginBottom: 16},
  alarmTime: {color: INK, fontSize: 56, fontWeight: '900'},
  stepRow: {flexDirection: 'row', gap: 28, marginVertical: 20},
  stepper: {alignItems: 'center', gap: 8},
  stepBtns: {flexDirection: 'row', gap: 10},
  alarmBtn: {backgroundColor: GREEN, borderRadius: 999, paddingHorizontal: 28, paddingVertical: 14},
  alarmBtnOff: {backgroundColor: INK},
  alarmBtnText: {color: '#fff', fontSize: 17, fontWeight: '900'},
  tabBar: {flexDirection: 'row', backgroundColor: CARD, borderTopWidth: 1, borderTopColor: LINE, paddingTop: 8, paddingBottom: 10},
  tabBtn: {flex: 1, alignItems: 'center', gap: 2},
  tabIcon: {fontSize: 22, color: MUTED},
  tabLabel: {fontSize: 12, fontWeight: '800', color: MUTED},
  tabActive: {color: GREEN},
});
