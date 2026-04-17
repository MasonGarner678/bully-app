import React, { useCallback, useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Switch,
  Platform,
  Pressable,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import { useStoredPreferences } from '@/features/auth/hooks/useStoredPreferences';
import { getModeById, type ModeId } from '@/shared/data/modes';
import { useAppearance } from '@/shared/contexts/AppearanceContext';
import { getCardShadow } from '@/shared/theme/cardElevation';
import { useProfileAggregate } from '@/features/profile/hooks/useProfileAggregate';
import {
  getNotificationsEnabled,
  setNotificationsEnabled,
  getNotificationPrefs,
  patchNotificationPrefs,
  type NotificationPrefs,
  type BullyIntensity,
  getProfileDisplayName,
  setProfileDisplayName,
  getProfileUsername,
  setProfileUsername,
  getProfileAvatarUri,
  setProfileAvatarUri,
  getAccountabilityWakeTime,
  setAccountabilityWakeTime,
  getAccountabilityCheckInTime,
  setAccountabilityCheckInTime,
  getAccountabilityReminderTime,
  setAccountabilityReminderTime,
  setOnboardingDone,
  clearAllLocalAppData,
} from '@/shared/services/storage';
import {
  requestNotificationPermissions,
  refreshNotificationSchedule,
} from '@/shared/services/notificationService';

const { spacing, typography, borderRadius } = theme;

const FOCUS_MODES: ModeId[] = ['gym', 'school', 'money'];

const INTENSITY_META: { id: BullyIntensity; label: string; description: string }[] = [
  { id: 'light', label: 'Light', description: 'More supportive. Same standards, softer delivery.' },
  { id: 'medium', label: 'Medium', description: 'Balanced pressure — sharp but fair.' },
  { id: 'ruthless', label: 'Ruthless', description: 'Harshest tone. Zero fluff.' },
];

function normalizeTimeInput(raw: string): string | null {
  const t = raw.trim();
  const m = /^(\d{1,2}):(\d{2})$/.exec(t);
  if (!m) return null;
  const h = Math.min(23, Math.max(0, parseInt(m[1]!, 10)));
  const min = Math.min(59, Math.max(0, parseInt(m[2]!, 10)));
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

function SectionCard({
  children,
  palette,
  isDark,
  style,
}: {
  children: React.ReactNode;
  palette: ReturnType<typeof useAppearance>['palette'];
  isDark: boolean;
  style?: object;
}) {
  const lift = getCardShadow(isDark);
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: palette.card, borderColor: palette.border },
        lift,
        style,
      ]}
    >
      {children}
    </View>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const { palette, isDark, mode: themeMode, setMode } = useAppearance();
  const {
    selectedModeId,
    bullyIntensity,
    setBullyIntensity,
    setSelectedModeId,
    isLoading: prefsLoading,
  } = useStoredPreferences();
  const { data: stats, loading: statsLoading } = useProfileAggregate();

  const [displayName, setDisplayNameState] = useState('');
  const [username, setUsernameState] = useState('');
  const [avatarUri, setAvatarUriState] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftUsername, setDraftUsername] = useState('');

  const [notifEnabled, setNotifEnabled] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs | null>(null);
  const [notifBusy, setNotifBusy] = useState(false);

  const [wakeTime, setWakeTime] = useState('07:00');
  const [checkInTime, setCheckInTime] = useState('21:00');
  const [reminderTime, setReminderTime] = useState('08:00');

  const loadIdentity = useCallback(async () => {
    const [n, u, a, w, c, r] = await Promise.all([
      getProfileDisplayName(),
      getProfileUsername(),
      getProfileAvatarUri(),
      getAccountabilityWakeTime(),
      getAccountabilityCheckInTime(),
      getAccountabilityReminderTime(),
    ]);
    setDisplayNameState(n);
    setUsernameState(u);
    setAvatarUriState(a);
    setWakeTime(w);
    setCheckInTime(c);
    setReminderTime(r);
  }, []);

  const loadNotifs = useCallback(async () => {
    const [en, prefs] = await Promise.all([getNotificationsEnabled(), getNotificationPrefs()]);
    setNotifEnabled(en);
    setNotifPrefs(prefs);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadIdentity();
      void loadNotifs();
    }, [loadIdentity, loadNotifs])
  );

  const openEdit = useCallback(() => {
    setDraftName(displayName);
    setDraftUsername(username);
    setEditOpen(true);
  }, [displayName, username]);

  const saveEdit = useCallback(async () => {
    await setProfileDisplayName(draftName);
    await setProfileUsername(draftUsername);
    setDisplayNameState(draftName.trim());
    setUsernameState(draftUsername.trim());
    setEditOpen(false);
  }, [draftName, draftUsername]);

  const pickAvatar = useCallback(async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Not available', 'Photo picker works on iOS and Android.');
      return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo access to set your profile picture.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      await setProfileAvatarUri(res.assets[0].uri);
      setAvatarUriState(res.assets[0].uri);
    }
  }, []);

  const onToggleMasterNotif = useCallback(async (value: boolean) => {
    if (Platform.OS === 'web') return;
    setNotifBusy(true);
    try {
      if (value) {
        const ok = await requestNotificationPermissions();
        if (!ok) {
          setNotifEnabled(false);
          await setNotificationsEnabled(false);
          return;
        }
        await setNotificationsEnabled(true);
        setNotifEnabled(true);
        await getNotificationPrefs();
      } else {
        await setNotificationsEnabled(false);
        setNotifEnabled(false);
      }
      await refreshNotificationSchedule();
      const prefs = await getNotificationPrefs();
      setNotifPrefs(prefs);
    } finally {
      setNotifBusy(false);
    }
  }, []);

  const patchNotif = useCallback(async (patch: Partial<NotificationPrefs>) => {
    if (Platform.OS === 'web') return;
    setNotifBusy(true);
    try {
      const next = await patchNotificationPrefs(patch);
      setNotifPrefs(next);
      await refreshNotificationSchedule();
    } finally {
      setNotifBusy(false);
    }
  }, []);

  const onSaveWake = useCallback(async () => {
    const n = normalizeTimeInput(wakeTime);
    if (n) {
      setWakeTime(n);
      await setAccountabilityWakeTime(n);
    }
  }, [wakeTime]);

  const onSaveCheckIn = useCallback(async () => {
    const n = normalizeTimeInput(checkInTime);
    if (n) {
      setCheckInTime(n);
      await setAccountabilityCheckInTime(n);
    }
  }, [checkInTime]);

  const onSaveReminder = useCallback(async () => {
    const n = normalizeTimeInput(reminderTime);
    if (n) {
      setReminderTime(n);
      await setAccountabilityReminderTime(n);
    }
  }, [reminderTime]);

  const initials =
    (displayName || username || 'You').trim().slice(0, 2).toUpperCase() ||
    (username ? username.slice(0, 2).toUpperCase() : 'YOU');

  const currentMode = getModeById(selectedModeId);
  const accent = currentMode?.primaryColor ?? currentMode?.color ?? palette.tabActive;

  if (prefsLoading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={palette.tabActive} />
          <Text style={[styles.loadingText, { color: palette.textMuted }]}>Loading…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.heroRow}>
          <Pressable onPress={pickAvatar} style={[styles.avatarWrap, { borderColor: accent }]}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatarImg} contentFit="cover" />
            ) : (
              <View style={[styles.avatarFallback, { backgroundColor: palette.surface }]}>
                <Text style={[styles.avatarInitials, { color: accent }]}>{initials}</Text>
              </View>
            )}
            <View style={[styles.avatarBadge, { backgroundColor: palette.tabActive }]}>
              <MaterialIcons name="photo-camera" size={14} color={palette.background} />
            </View>
          </Pressable>
          <View style={styles.heroText}>
            <Text style={[styles.displayName, { color: palette.text }]}>
              {displayName.trim() || 'Your name'}
            </Text>
            {username.trim() ? (
              <Text style={[styles.username, { color: palette.textSecondary }]}>@{username.trim()}</Text>
            ) : null}
            <Text style={[styles.tagline, { color: palette.textMuted }]}>Your setup. Your standards.</Text>
            <Pressable onPress={openEdit} hitSlop={8} style={styles.editLink}>
              <Text style={[styles.editLinkText, { color: palette.tabActive }]}>Edit profile</Text>
              <MaterialIcons name="chevron-right" size={18} color={palette.tabActive} />
            </Pressable>
          </View>
        </View>

        {!statsLoading && stats ? (
          <SectionCard palette={palette} isDark={isDark}>
            <Text style={[styles.cardTitle, { color: palette.textMuted }]}>TODAY&apos;S SNAPSHOT</Text>
            <View style={styles.statRow}>
              <View style={[styles.statPill, { backgroundColor: palette.surface }]}>
                <Text style={[styles.statValue, { color: palette.text }]}>{stats.disciplineScore}</Text>
                <Text style={[styles.statLabel, { color: palette.textSecondary }]} numberOfLines={1}>
                  Discipline
                </Text>
                <Text style={[styles.statMicro, { color: palette.textMuted }]} numberOfLines={1}>
                  {stats.disciplineLabel}
                </Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: palette.surface }]}>
                <Text style={[styles.statValue, { color: palette.text }]}>
                  {stats.streakCurrent}
                  <Text style={[styles.statSub, { color: palette.textMuted }]}> / {stats.streakLongest}</Text>
                </Text>
                <Text style={[styles.statLabel, { color: palette.textSecondary }]}>Streak</Text>
                <Text style={[styles.statMicro, { color: palette.textMuted }]}>current · best</Text>
              </View>
              <View style={[styles.statPill, { backgroundColor: palette.surface }]}>
                <Text style={[styles.statValue, { color: palette.text }]}>{stats.totalTasks}</Text>
                <Text style={[styles.statLabel, { color: palette.textSecondary }]}>Tasks</Text>
                <Text style={[styles.statMicro, { color: palette.textMuted }]}>all time</Text>
              </View>
            </View>
            <View style={[styles.achRow, { borderTopColor: palette.border }]}>
              <MaterialIcons name="emoji-events" size={20} color={palette.tabActive} />
              <Text style={[styles.achText, { color: palette.textSecondary }]}>
                {stats.stickersUnlocked}/{stats.stickersTotal} stickers · {stats.trophiesUnlocked}/
                {stats.trophiesTotal} trophies
              </Text>
            </View>
          </SectionCard>
        ) : (
          <View style={styles.statsLoading}>
            <ActivityIndicator color={palette.tabActive} />
          </View>
        )}

        <Text style={[styles.sectionKicker, { color: palette.textMuted }]}>FOCUS MODE</Text>
        <SectionCard palette={palette} isDark={isDark}>
          <Text style={[styles.modeHeadline, { color: palette.text }]}>{currentMode?.title ?? selectedModeId}</Text>
          <Text style={[styles.modeDesc, { color: palette.textSecondary }]}>
            {currentMode?.description ?? 'Pick where you want pressure applied.'}
          </Text>
          <View style={styles.modeChips}>
            {FOCUS_MODES.map((id) => {
              const m = getModeById(id)!;
              const sel = selectedModeId === id;
              return (
                <Pressable
                  key={id}
                  onPress={() => void setSelectedModeId(id)}
                  style={[
                    styles.modeChip,
                    {
                      borderColor: sel ? m.primaryColor ?? m.color : palette.border,
                      backgroundColor: sel ? palette.surface : 'transparent',
                    },
                  ]}
                >
                  <View style={[styles.modeDot, { backgroundColor: m.primaryColor ?? m.color }]} />
                  <Text style={[styles.modeChipLabel, { color: sel ? palette.text : palette.textSecondary }]}>
                    {m.title}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            onPress={() => router.push('/modes')}
            style={[styles.moreModes, { borderColor: palette.borderLight }]}
          >
            <Text style={[styles.moreModesText, { color: palette.tabActive }]}>All modes & details</Text>
            <MaterialIcons name="arrow-forward" size={18} color={palette.tabActive} />
          </Pressable>
        </SectionCard>

        <Text style={[styles.sectionKicker, { color: palette.textMuted }]}>CREW</Text>
        <SectionCard palette={palette} isDark={isDark}>
          <Pressable
            onPress={() => router.push('/group' as never)}
            style={[styles.moreModes, { borderColor: palette.borderLight }]}
          >
            <MaterialIcons name="groups" size={20} color={palette.tabActive} />
            <Text style={[styles.moreModesText, { color: palette.tabActive }]}>Groups & challenges</Text>
            <MaterialIcons name="arrow-forward" size={18} color={palette.tabActive} />
          </Pressable>
        </SectionCard>

        <Text style={[styles.sectionKicker, { color: palette.textMuted }]}>BULLY INTENSITY</Text>
        <SectionCard palette={palette} isDark={isDark}>
          {INTENSITY_META.map((opt) => {
            const sel = bullyIntensity === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => void setBullyIntensity(opt.id)}
                style={[
                  styles.intensityRow,
                  {
                    borderColor: sel ? palette.tabActive : palette.border,
                    backgroundColor: sel ? palette.surface : 'transparent',
                  },
                ]}
              >
                <View style={[styles.intensityRadio, { borderColor: sel ? palette.tabActive : palette.border }]}>
                  {sel ? <View style={[styles.intensityRadioFill, { backgroundColor: palette.tabActive }]} /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.intensityLabel, { color: palette.text }]}>{opt.label}</Text>
                  <Text style={[styles.intensityDesc, { color: palette.textSecondary }]}>{opt.description}</Text>
                </View>
              </Pressable>
            );
          })}
        </SectionCard>

        <Text style={[styles.sectionKicker, { color: palette.textMuted }]}>APPEARANCE</Text>
        <SectionCard palette={palette} isDark={isDark}>
          <Text style={[styles.cardBody, { color: palette.textSecondary }]}>
            Matches your home header toggle — same saved setting.
          </Text>
          <View style={styles.themeToggle}>
            <Pressable
              onPress={() => void setMode('light')}
              style={[
                styles.themeOption,
                themeMode === 'light' && { backgroundColor: palette.surface, borderColor: palette.tabActive },
                { borderColor: palette.border },
              ]}
            >
              <MaterialIcons name="light-mode" size={22} color={palette.text} />
              <Text style={[styles.themeOptionText, { color: palette.text }]}>Light</Text>
            </Pressable>
            <Pressable
              onPress={() => void setMode('dark')}
              style={[
                styles.themeOption,
                themeMode === 'dark' && { backgroundColor: palette.surface, borderColor: palette.tabActive },
                { borderColor: palette.border },
              ]}
            >
              <MaterialIcons name="dark-mode" size={22} color={palette.text} />
              <Text style={[styles.themeOptionText, { color: palette.text }]}>Dark</Text>
            </Pressable>
          </View>
        </SectionCard>

        <Text style={[styles.sectionKicker, { color: palette.textMuted }]}>NOTIFICATIONS</Text>
        <SectionCard palette={palette} isDark={isDark}>
          {Platform.OS === 'web' ? (
            <Text style={[styles.cardBody, { color: palette.textSecondary }]}>
              Push is available on iOS and Android builds.
            </Text>
          ) : (
            <>
              <View style={styles.rowBetween}>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { color: palette.text }]}>Allow notifications</Text>
                  <Text style={[styles.hint, { color: palette.textSecondary }]}>
                    Master switch — required for any nudge below.
                  </Text>
                </View>
                <Switch
                  value={notifEnabled}
                  onValueChange={onToggleMasterNotif}
                  disabled={notifBusy}
                  trackColor={{ false: palette.border, true: palette.tabActive }}
                  thumbColor={palette.card}
                />
              </View>
              {notifPrefs ? (
                <View style={[styles.notifGrid, { opacity: notifEnabled ? 1 : 0.4 }]}>
                  {(
                    [
                      { key: 'morning' as const, label: 'Morning reminder', hint: 'Start-of-day ping.' },
                      { key: 'random' as const, label: 'Random check-in', hint: 'One surprise nudge daily.' },
                      { key: 'streakWarning' as const, label: 'Streak warning', hint: 'Before you drop the streak.' },
                      { key: 'missedDay' as const, label: 'Missed-day reminder', hint: 'Midday + evening accountability.' },
                      { key: 'finance' as const, label: 'Finance alerts', hint: 'Budget / overspend signals.' },
                      { key: 'study' as const, label: 'Study nudges', hint: 'Afternoon study block reminder.' },
                      { key: 'gym' as const, label: 'Gym nudges', hint: 'When a session is abandoned.' },
                    ] as const
                  ).map(({ key, label, hint }) => (
                    <View key={key} style={styles.notifRow}>
                      <View style={styles.rowText}>
                        <Text style={[styles.rowTitleSm, { color: palette.text }]}>{label}</Text>
                        <Text style={[styles.hint, { color: palette.textSecondary }]}>{hint}</Text>
                      </View>
                      <Switch
                        value={notifPrefs[key]}
                        onValueChange={(v) => void patchNotif({ [key]: v })}
                        disabled={notifBusy || !notifEnabled}
                        trackColor={{ false: palette.border, true: palette.tabActive }}
                        thumbColor={palette.card}
                      />
                    </View>
                  ))}
                </View>
              ) : null}
            </>
          )}
        </SectionCard>

        <Text style={[styles.sectionKicker, { color: palette.textMuted }]}>ACHIEVEMENTS</Text>
        <Pressable
          onPress={() => router.push('/achievements')}
          style={({ pressed }) => [
            styles.achCard,
            { backgroundColor: palette.card, borderColor: palette.border, opacity: pressed ? 0.92 : 1 },
            getCardShadow(isDark),
          ]}
        >
          <View style={styles.achCardInner}>
            <View>
              <Text style={[styles.achCardTitle, { color: palette.text }]}>Achievements</Text>
              {stats ? (
                <>
                  <Text style={[styles.achCardSub, { color: palette.textSecondary }]}>
                    {stats.stickersUnlocked} stickers · {stats.trophiesUnlocked} trophies
                  </Text>
                  <Text style={[styles.achCardNext, { color: palette.tabActive }]}>{stats.nextUnlockLine}</Text>
                </>
              ) : (
                <Text style={[styles.achCardSub, { color: palette.textSecondary }]}>Open to view collection</Text>
              )}
            </View>
            <MaterialIcons name="chevron-right" size={28} color={palette.textMuted} />
          </View>
        </Pressable>

        <Text style={[styles.sectionKicker, { color: palette.textMuted }]}>ACCOUNTABILITY</Text>
        <SectionCard palette={palette} isDark={isDark}>
          <Text style={[styles.cardBody, { color: palette.textSecondary }]}>
            Saved for smarter scheduling later. Use 24h format (e.g. 07:00).
          </Text>
          <View style={styles.timeField}>
            <Text style={[styles.timeLabel, { color: palette.textMuted }]}>Wake / start</Text>
            <TextInput
              value={wakeTime}
              onChangeText={setWakeTime}
              onBlur={onSaveWake}
              placeholder="07:00"
              placeholderTextColor={palette.textMuted}
              style={[styles.timeInput, { color: palette.text, borderColor: palette.border }]}
            />
          </View>
          <View style={styles.timeField}>
            <Text style={[styles.timeLabel, { color: palette.textMuted }]}>Check-in time</Text>
            <TextInput
              value={checkInTime}
              onChangeText={setCheckInTime}
              onBlur={onSaveCheckIn}
              placeholder="21:00"
              placeholderTextColor={palette.textMuted}
              style={[styles.timeInput, { color: palette.text, borderColor: palette.border }]}
            />
          </View>
          <View style={styles.timeField}>
            <Text style={[styles.timeLabel, { color: palette.textMuted }]}>Preferred reminder</Text>
            <TextInput
              value={reminderTime}
              onChangeText={setReminderTime}
              onBlur={onSaveReminder}
              placeholder="08:00"
              placeholderTextColor={palette.textMuted}
              style={[styles.timeInput, { color: palette.text, borderColor: palette.border }]}
            />
          </View>
          <Text style={[styles.hint, { color: palette.textMuted, marginTop: spacing.sm }]}>
            Focus mode above is your primary lane; times tune future nudges.
          </Text>
        </SectionCard>

        <LinearGradient
          colors={
            isDark
              ? ['#1e1b4b', '#312e81', '#1e293b']
              : ['#eef2ff', '#e0e7ff', '#f8fafc']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.plusCard, { borderColor: palette.borderLight }]}
        >
          <Text style={[styles.plusKicker, { color: isDark ? '#a5b4fc' : '#4338ca' }]}>BULLY PLUS</Text>
          <Text style={[styles.plusTitle, { color: palette.text }]}>Unlock the heavy artillery</Text>
          <Text style={[styles.plusLine, { color: palette.textSecondary }]}>
            · AI-powered roasts tuned to you{'\n'}· Streak protection & recovery{'\n'}· Advanced analytics & trends
            {'\n'}· Deeper themes & widgets{'\n'}· Bank sync & AI money coach (later)
          </Text>
          <Pressable
            onPress={() => router.push('/plus')}
            style={[styles.plusCta, { backgroundColor: palette.tabActive }]}
          >
            <Text style={[styles.plusCtaText, { color: palette.background }]}>See Plus</Text>
          </Pressable>
        </LinearGradient>

        <Text style={[styles.sectionKicker, { color: palette.textMuted }]}>ACCOUNT & DATA</Text>
        <SectionCard palette={palette} isDark={isDark}>
          <Pressable
            style={styles.accountRow}
            onPress={() => Alert.alert('Sign in', 'Accounts and cloud sync are coming later. Everything stays on-device for now.')}
          >
            <MaterialIcons name="person-outline" size={22} color={palette.textSecondary} />
            <Text style={[styles.accountRowText, { color: palette.text }]}>Sign in (coming soon)</Text>
            <MaterialIcons name="chevron-right" size={22} color={palette.textMuted} />
          </Pressable>
          <Pressable
            style={styles.accountRow}
            onPress={() => {
              Alert.alert('Clear profile photo?', '', [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Clear',
                  style: 'destructive',
                  onPress: async () => {
                    await setProfileAvatarUri(null);
                    setAvatarUriState(null);
                  },
                },
              ]);
            }}
          >
            <MaterialIcons name="hide-image" size={22} color={palette.textSecondary} />
            <Text style={[styles.accountRowText, { color: palette.text }]}>Clear profile photo</Text>
          </Pressable>
          <Pressable
            style={styles.accountRow}
            onPress={() => {
              Alert.alert('Replay onboarding?', 'You can walk through setup again.', [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Reset',
                  onPress: async () => {
                    await setOnboardingDone(false);
                    router.replace('/onboarding');
                  },
                },
              ]);
            }}
          >
            <MaterialIcons name="replay" size={22} color={palette.textSecondary} />
            <Text style={[styles.accountRowText, { color: palette.text }]}>Reset onboarding</Text>
          </Pressable>
          <Pressable
            style={styles.accountRow}
            onPress={() => {
              Alert.alert(
                'Erase all local data?',
                'Removes tasks, streaks, finance entries, achievements, and settings on this device. This cannot be undone.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Erase',
                    style: 'destructive',
                    onPress: async () => {
                      await clearAllLocalAppData();
                      router.replace('/');
                    },
                  },
                ]
              );
            }}
          >
            <MaterialIcons name="delete-forever" size={22} color="#f87171" />
            <Text style={[styles.accountRowText, { color: '#f87171' }]}>Reset all local data</Text>
          </Pressable>
        </SectionCard>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      <Modal visible={editOpen} animationType="slide" transparent onRequestClose={() => setEditOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setEditOpen(false)} />
          <View style={[styles.modalSheet, { backgroundColor: palette.card }]}>
            <Text style={[styles.modalTitle, { color: palette.text }]}>Edit profile</Text>
            <Text style={[styles.modalLabel, { color: palette.textMuted }]}>Display name</Text>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              placeholder="How should we call you?"
              placeholderTextColor={palette.textMuted}
              style={[styles.modalInput, { color: palette.text, borderColor: palette.border }]}
            />
            <Text style={[styles.modalLabel, { color: palette.textMuted }]}>Username (optional)</Text>
            <TextInput
              value={draftUsername}
              onChangeText={setDraftUsername}
              placeholder="handle (no @)"
              placeholderTextColor={palette.textMuted}
              autoCapitalize="none"
              style={[styles.modalInput, { color: palette.text, borderColor: palette.border }]}
            />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setEditOpen(false)} style={styles.modalCancel}>
                <Text style={{ color: palette.textSecondary }}>Cancel</Text>
              </Pressable>
              <Pressable onPress={() => void saveEdit()} style={[styles.modalSave, { backgroundColor: palette.tabActive }]}>
                <Text style={{ color: palette.background, fontWeight: '700' }}>Save</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  loadingText: { ...typography.body },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingBottom: 120 },
  heroRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  avatarWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarFallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  avatarInitials: { ...typography.h2, fontSize: 26 },
  avatarBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroText: { flex: 1, justifyContent: 'center' },
  displayName: { ...typography.h2, fontSize: 22 },
  username: { ...typography.body, marginTop: 2 },
  tagline: { ...typography.caption, marginTop: spacing.sm },
  editLink: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm, gap: 2 },
  editLinkText: { ...typography.bodyStrong, fontSize: 15 },
  card: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  cardTitle: { ...typography.label, marginBottom: spacing.md },
  cardBody: { ...typography.caption, marginBottom: spacing.sm, lineHeight: 20 },
  statRow: { flexDirection: 'row', gap: spacing.sm },
  statPill: {
    flex: 1,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
  },
  statValue: { ...typography.h2, fontSize: 20 },
  statSub: { ...typography.body, fontSize: 14 },
  statLabel: { ...typography.caption, marginTop: 4, textAlign: 'center' },
  statMicro: { ...typography.caption, fontSize: 10, marginTop: 2, textAlign: 'center' },
  achRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  achText: { ...typography.caption, flex: 1 },
  statsLoading: { paddingVertical: spacing.lg, alignItems: 'center' },
  sectionKicker: { ...typography.label, marginBottom: spacing.sm, marginTop: spacing.sm },
  modeHeadline: { ...typography.h3, marginBottom: spacing.xs },
  modeDesc: { ...typography.body, lineHeight: 22, marginBottom: spacing.md },
  modeChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
  },
  modeDot: { width: 8, height: 8, borderRadius: 4 },
  modeChipLabel: { ...typography.bodyStrong, fontSize: 14 },
  moreModes: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: borderRadius.md,
  },
  moreModesText: { ...typography.bodyStrong, fontSize: 14 },
  intensityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  intensityRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  intensityRadioFill: { width: 10, height: 10, borderRadius: 5 },
  intensityLabel: { ...typography.bodyStrong },
  intensityDesc: { ...typography.caption, marginTop: 4, lineHeight: 18 },
  themeToggle: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  themeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  themeOptionText: { ...typography.bodyStrong },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  rowText: { flex: 1 },
  rowTitle: { ...typography.bodyStrong, marginBottom: 4 },
  rowTitleSm: { ...typography.bodyStrong, fontSize: 15, marginBottom: 2 },
  hint: { ...typography.caption, lineHeight: 18 },
  notifGrid: { marginTop: spacing.lg, gap: spacing.md },
  notifRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  achCard: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  achCardInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  achCardTitle: { ...typography.h3, fontSize: 18 },
  achCardSub: { ...typography.caption, marginTop: 4 },
  achCardNext: { ...typography.caption, marginTop: spacing.sm, fontWeight: '600' },
  timeField: { marginTop: spacing.md },
  timeLabel: { ...typography.caption, marginBottom: spacing.xs },
  timeInput: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body,
  },
  plusCard: {
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderWidth: 1,
  },
  plusKicker: { ...typography.label, marginBottom: spacing.xs },
  plusTitle: { ...typography.h3, marginBottom: spacing.sm },
  plusLine: { ...typography.body, lineHeight: 24, marginBottom: spacing.lg },
  plusCta: { alignSelf: 'flex-start', paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
  },
  plusCtaText: { ...typography.bodyStrong },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(128,128,128,0.2)',
  },
  accountRowText: { flex: 1, ...typography.body },
  bottomSpacer: { height: spacing.xxl },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalSheet: {
    borderTopLeftRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  modalTitle: { ...typography.h3, marginBottom: spacing.lg },
  modalLabel: { ...typography.caption, marginBottom: spacing.xs, marginTop: spacing.sm },
  modalInput: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    ...typography.body,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.md, marginTop: spacing.lg },
  modalCancel: { padding: spacing.md },
  modalSave: { paddingVertical: spacing.sm, paddingHorizontal: spacing.lg, borderRadius: borderRadius.md },
});
