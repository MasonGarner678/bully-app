/**
 * Profile tab — identity, focus mode, intensity, notifications, achievements,
 * accountability, Plus teaser, account/data actions.
 *
 * Rebuilt on `@/components/primitives` + `@/theme`. All existing handlers,
 * services (`@/shared/services/storage`, `notificationService`), Plus, modes
 * and routes are preserved.
 */

import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import {
  AppButton,
  AppCard,
  HeroStat,
  ProgressBar,
  StreakRing,
} from '@/components/primitives';
import { useAccountInfo } from '@/features/account/hooks/useAccountInfo';
import { accountEntryLabel } from '@/features/account/services/accountLabels';
import { useAchievementsList } from '@/features/achievements/hooks/useAchievementsList';
import { useStoredPreferences } from '@/features/auth/hooks/useStoredPreferences';
import { useProfileAggregate } from '@/features/profile/hooks/useProfileAggregate';
import { useAppearance } from '@/shared/contexts/AppearanceContext';
import { getModeById, type ModeId } from '@/shared/data/modes';
import {
  refreshNotificationSchedule,
  requestNotificationPermissions,
} from '@/shared/services/notificationService';
import {
  clearAllLocalAppData,
  getAccountabilityCheckInTime,
  getAccountabilityReminderTime,
  getAccountabilityWakeTime,
  getNotificationPrefs,
  getNotificationsEnabled,
  getProfileAvatarUri,
  getProfileDisplayName,
  getProfileUsername,
  patchNotificationPrefs,
  setAccountabilityCheckInTime,
  setAccountabilityReminderTime,
  setAccountabilityWakeTime,
  setNotificationsEnabled,
  setOnboardingDone,
  setProfileAvatarUri,
  setProfileDisplayName,
  setProfileUsername,
  type BullyIntensity,
  type NotificationPrefs,
} from '@/shared/services/storage';
import { useTheme } from '@/theme';

const FOCUS_MODES: ModeId[] = ['gym', 'school', 'money'];

const INTENSITY_META: {
  id: BullyIntensity;
  label: string;
  description: string;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
}[] = [
  {
    id: 'light',
    label: 'Light',
    description: 'More supportive. Same standards, softer delivery.',
    icon: 'sentiment-satisfied',
  },
  {
    id: 'medium',
    label: 'Medium',
    description: 'Balanced pressure — sharp but fair.',
    icon: 'bolt',
  },
  {
    id: 'ruthless',
    label: 'Ruthless',
    description: 'Harshest tone. Zero fluff.',
    icon: 'local-fire-department',
  },
];

const NOTIF_GROUPS: {
  group: 'core' | 'mode';
  title: string;
  subtitle: string;
  rows: {
    key: keyof NotificationPrefs;
    label: string;
    hint: string;
    icon: React.ComponentProps<typeof MaterialIcons>['name'];
  }[];
}[] = [
  {
    group: 'core',
    title: 'Daily pressure',
    subtitle: 'Core nudges that keep you honest.',
    rows: [
      {
        key: 'morning',
        label: 'Morning reminder',
        hint: 'Don\u2019t drift into the day.',
        icon: 'wb-sunny',
      },
      {
        key: 'random',
        label: 'Random check-in',
        hint: 'One surprise nudge, daily.',
        icon: 'shuffle',
      },
      {
        key: 'streakWarning',
        label: 'Streak warning',
        hint: 'Catch the streak before you drop it.',
        icon: 'local-fire-department',
      },
      {
        key: 'missedDay',
        label: 'Missed-day reminder',
        hint: 'Midday + evening accountability.',
        icon: 'event-busy',
      },
    ],
  },
  {
    group: 'mode',
    title: 'Mode-specific',
    subtitle: 'Targeted heat for each lane.',
    rows: [
      {
        key: 'finance',
        label: 'Finance alerts',
        hint: 'Budget / overspend signals.',
        icon: 'attach-money',
      },
      {
        key: 'study',
        label: 'Study nudges',
        hint: 'Afternoon study block reminder.',
        icon: 'menu-book',
      },
      {
        key: 'gym',
        label: 'Gym nudges',
        hint: 'When a session is abandoned.',
        icon: 'fitness-center',
      },
    ],
  },
];

function normalizeTimeInput(raw: string): string | null {
  const t = raw.trim();
  const m = /^(\d{1,2}):(\d{2})$/.exec(t);
  if (!m) return null;
  const h = Math.min(23, Math.max(0, parseInt(m[1]!, 10)));
  const min = Math.min(59, Math.max(0, parseInt(m[2]!, 10)));
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export default function ProfileScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { palette, mode: themeMode, setMode } = useAppearance();
  const {
    selectedModeId,
    bullyIntensity,
    setBullyIntensity,
    setSelectedModeId,
    isLoading: prefsLoading,
  } = useStoredPreferences();
  const { data: stats, loading: statsLoading } = useProfileAggregate();
  const { unlockedCount, totalCount, items: achItems } = useAchievementsList();
  const { account } = useAccountInfo();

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
    const [en, prefs] = await Promise.all([
      getNotificationsEnabled(),
      getNotificationPrefs(),
    ]);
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
  const accent = theme.colors.accent;

  if (prefsLoading) {
    return (
      <SafeAreaView
        style={[styles.safe, { backgroundColor: theme.colors.background }]}
        edges={['top']}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.accent} />
          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.textMuted },
            ]}
          >
            Loading…
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const nextLockedAch = achItems.find((a) => !a.unlocked);
  const profileIncomplete = !displayName.trim() && !username.trim() && !avatarUri;

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.colors.background }]}
      edges={['top']}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* === Identity hero =================================================== */}
        <AppCard variant="elevated" style={styles.heroCard}>
          <View style={styles.heroRow}>
            <Pressable
              onPress={pickAvatar}
              style={[styles.avatarWrap, { borderColor: accent }]}
              accessibilityLabel="Change profile photo"
              accessibilityRole="button"
            >
              {avatarUri ? (
                <Image
                  source={{ uri: avatarUri }}
                  style={styles.avatarImg}
                  contentFit="cover"
                />
              ) : (
                <View
                  style={[
                    styles.avatarFallback,
                    { backgroundColor: theme.colors.surfaceElevated },
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.h1,
                      { color: accent, fontSize: 26 },
                    ]}
                  >
                    {initials}
                  </Text>
                </View>
              )}
              <View
                style={[
                  styles.avatarBadge,
                  { backgroundColor: accent },
                ]}
              >
                <MaterialIcons
                  name="photo-camera"
                  size={14}
                  color={theme.colors.background}
                />
              </View>
            </Pressable>

            <View style={styles.heroText}>
              <Text
                style={[
                  theme.typography.h1,
                  { color: theme.colors.text, fontSize: 22 },
                ]}
                numberOfLines={1}
              >
                {displayName.trim() || 'Your name'}
              </Text>
              {username.trim() ? (
                <Text
                  style={[
                    theme.typography.body,
                    { color: theme.colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  @{username.trim()}
                </Text>
              ) : null}
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textMuted, marginTop: 4 },
                ]}
              >
                {profileIncomplete
                  ? 'Profile looking unfinished. Fix the brand.'
                  : 'Your setup. Your standards.'}
              </Text>
            </View>
          </View>

          <View style={styles.heroActions}>
            <AppButton
              variant="secondary"
              size="sm"
              onPress={openEdit}
              iconLeft={
                <MaterialIcons
                  name="edit"
                  size={16}
                  color={theme.colors.text}
                />
              }
            >
              Edit profile
            </AppButton>
            {currentMode ? (
              <View
                style={[
                  styles.modeChipMini,
                  {
                    backgroundColor: `${accent}1f`,
                    borderColor: `${accent}55`,
                  },
                ]}
              >
                <View
                  style={[
                    styles.modeChipDot,
                    {
                      backgroundColor:
                        currentMode.primaryColor ?? currentMode.color,
                    },
                  ]}
                />
                <Text
                  style={[
                    theme.typography.captionStrong,
                    { color: theme.colors.text },
                  ]}
                  numberOfLines={1}
                >
                  {currentMode.title}
                </Text>
              </View>
            ) : null}
          </View>
        </AppCard>

        {/* === Today snapshot =================================================== */}
        {statsLoading || !stats ? (
          <View style={styles.statsLoading}>
            <ActivityIndicator color={theme.colors.accent} />
          </View>
        ) : (
          <AppCard
            variant="elevated"
            title="Today's snapshot"
            subtitle={stats.disciplineLabel}
            rightSlot={
              <MaterialIcons
                name="insights"
                size={20}
                color={theme.colors.accent}
              />
            }
          >
            <View style={styles.snapshotRow}>
              <StreakRing
                value={stats.streakCurrent}
                max={Math.max(stats.streakLongest, 7)}
                size={104}
                label={String(stats.streakCurrent)}
                sublabel={
                  stats.streakLongest > 0
                    ? `best ${stats.streakLongest}`
                    : 'no streak flex yet'
                }
              />
              <View style={styles.snapshotColumn}>
                <HeroStat
                  value={stats.disciplineScore}
                  label="DISCIPLINE"
                  sublabel={stats.disciplineLabel}
                  compact
                />
                <HeroStat
                  value={stats.totalTasks}
                  label="TASKS LOGGED"
                  sublabel="all time"
                  compact
                />
              </View>
            </View>
            {stats.streakCurrent === 0 ? (
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: theme.colors.textMuted,
                    marginTop: 12,
                    fontStyle: 'italic',
                  },
                ]}
              >
                No streak flex yet. Earn one.
              </Text>
            ) : null}
          </AppCard>
        )}

        {/* === Focus mode ===================================================== */}
        <Text
          style={[
            theme.typography.label,
            styles.sectionKicker,
            { color: theme.colors.textMuted },
          ]}
        >
          FOCUS MODE
        </Text>
        <AppCard variant="elevated">
          <Text
            style={[
              theme.typography.h3,
              { color: theme.colors.text, marginBottom: 4 },
            ]}
          >
            {currentMode?.title ?? selectedModeId}
          </Text>
          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.textSecondary, marginBottom: 14 },
            ]}
          >
            {currentMode?.description ?? 'Pick where you want pressure applied.'}
          </Text>
          <View style={styles.modeChips}>
            {FOCUS_MODES.map((id) => {
              const m = getModeById(id)!;
              const sel = selectedModeId === id;
              const dotColor = m.primaryColor ?? m.color;
              return (
                <Pressable
                  key={id}
                  onPress={() => void setSelectedModeId(id)}
                  style={[
                    styles.modeChip,
                    {
                      borderColor: sel ? dotColor : theme.colors.border,
                      backgroundColor: sel
                        ? `${dotColor}14`
                        : 'transparent',
                    },
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: sel }}
                >
                  <View
                    style={[styles.modeDot, { backgroundColor: dotColor }]}
                  />
                  <Text
                    style={[
                      theme.typography.bodyStrong,
                      {
                        color: sel ? theme.colors.text : theme.colors.textSecondary,
                        fontSize: 14,
                      },
                    ]}
                  >
                    {m.title}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <AppButton
            variant="ghost"
            size="md"
            onPress={() => router.push('/modes')}
            iconRight={
              <MaterialIcons
                name="arrow-forward"
                size={16}
                color={theme.colors.accent}
              />
            }
            style={styles.modeMoreBtn}
          >
            All modes &amp; details
          </AppButton>
        </AppCard>

        {/* === Achievements teaser ============================================ */}
        <Text
          style={[
            theme.typography.label,
            styles.sectionKicker,
            { color: theme.colors.textMuted },
          ]}
        >
          ACHIEVEMENTS
        </Text>
        <AppCard
          variant="elevated"
          onPress={() => router.push('/achievements' as never)}
          rightSlot={
            <MaterialIcons
              name="chevron-right"
              size={24}
              color={theme.colors.textMuted}
            />
          }
        >
          <View style={styles.achHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  theme.typography.h3,
                  { color: theme.colors.text },
                ]}
              >
                {unlockedCount === 0
                  ? 'No badges yet. You gotta do something first.'
                  : `${unlockedCount}/${totalCount} unlocked`}
              </Text>
              {nextLockedAch ? (
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.accent, marginTop: 4 },
                  ]}
                  numberOfLines={1}
                >
                  {`Next: ${nextLockedAch.title} \u00b7 ${nextLockedAch.current}/${nextLockedAch.target}`}
                </Text>
              ) : unlockedCount === totalCount && totalCount > 0 ? (
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.success, marginTop: 4 },
                  ]}
                >
                  Collection cleared. New ones coming.
                </Text>
              ) : null}
            </View>
            <MaterialIcons
              name="emoji-events"
              size={28}
              color={theme.colors.accent}
            />
          </View>
          <View style={styles.achProgress}>
            <ProgressBar
              value={unlockedCount}
              max={Math.max(totalCount, 1)}
              animated
              height={6}
            />
          </View>
        </AppCard>

        {/* === Crew =========================================================== */}
        <Text
          style={[
            theme.typography.label,
            styles.sectionKicker,
            { color: theme.colors.textMuted },
          ]}
        >
          CREW
        </Text>
        <AppCard
          variant="default"
          onPress={() => router.push('/group' as never)}
          rightSlot={
            <MaterialIcons
              name="chevron-right"
              size={22}
              color={theme.colors.textMuted}
            />
          }
        >
          <View style={styles.crewRow}>
            <MaterialIcons name="groups" size={22} color={theme.colors.accent} />
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  theme.typography.bodyStrong,
                  { color: theme.colors.text },
                ]}
              >
                Groups &amp; challenges
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Drag a friend into the discipline.
              </Text>
            </View>
          </View>
        </AppCard>

        {/* === Bully intensity =============================================== */}
        <Text
          style={[
            theme.typography.label,
            styles.sectionKicker,
            { color: theme.colors.textMuted },
          ]}
        >
          BULLY INTENSITY
        </Text>
        <AppCard variant="elevated">
          {INTENSITY_META.map((opt, idx) => {
            const sel = bullyIntensity === opt.id;
            return (
              <Pressable
                key={opt.id}
                onPress={() => void setBullyIntensity(opt.id)}
                style={[
                  styles.intensityRow,
                  idx === 0 && { marginTop: 0 },
                  {
                    borderColor: sel ? accent : theme.colors.border,
                    backgroundColor: sel
                      ? `${accent}10`
                      : 'transparent',
                  },
                ]}
                accessibilityRole="radio"
                accessibilityState={{ selected: sel }}
              >
                <View
                  style={[
                    styles.intensityIcon,
                    {
                      backgroundColor: sel
                        ? `${accent}26`
                        : theme.colors.surfaceElevated,
                    },
                  ]}
                >
                  <MaterialIcons
                    name={opt.icon}
                    size={20}
                    color={sel ? accent : theme.colors.textMuted}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      theme.typography.bodyStrong,
                      { color: theme.colors.text },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textSecondary, marginTop: 2 },
                    ]}
                  >
                    {opt.description}
                  </Text>
                </View>
                <View
                  style={[
                    styles.intensityRadio,
                    { borderColor: sel ? accent : theme.colors.border },
                  ]}
                >
                  {sel ? (
                    <View
                      style={[
                        styles.intensityRadioFill,
                        { backgroundColor: accent },
                      ]}
                    />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </AppCard>

        {/* === Appearance ===================================================== */}
        <Text
          style={[
            theme.typography.label,
            styles.sectionKicker,
            { color: theme.colors.textMuted },
          ]}
        >
          APPEARANCE
        </Text>
        <AppCard variant="elevated">
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary, marginBottom: 10 },
            ]}
          >
            Matches your home header toggle — same saved setting.
          </Text>
          <View style={styles.themeToggle}>
            <Pressable
              onPress={() => void setMode('light')}
              style={[
                styles.themeOption,
                {
                  borderColor:
                    themeMode === 'light' ? accent : theme.colors.border,
                  backgroundColor:
                    themeMode === 'light'
                      ? `${accent}10`
                      : 'transparent',
                },
              ]}
              accessibilityRole="radio"
              accessibilityState={{ selected: themeMode === 'light' }}
            >
              <MaterialIcons
                name="light-mode"
                size={22}
                color={themeMode === 'light' ? accent : theme.colors.text}
              />
              <Text
                style={[
                  theme.typography.bodyStrong,
                  { color: theme.colors.text },
                ]}
              >
                Light
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void setMode('dark')}
              style={[
                styles.themeOption,
                {
                  borderColor:
                    themeMode === 'dark' ? accent : theme.colors.border,
                  backgroundColor:
                    themeMode === 'dark'
                      ? `${accent}10`
                      : 'transparent',
                },
              ]}
              accessibilityRole="radio"
              accessibilityState={{ selected: themeMode === 'dark' }}
            >
              <MaterialIcons
                name="dark-mode"
                size={22}
                color={themeMode === 'dark' ? accent : theme.colors.text}
              />
              <Text
                style={[
                  theme.typography.bodyStrong,
                  { color: theme.colors.text },
                ]}
              >
                Dark
              </Text>
            </Pressable>
          </View>
        </AppCard>

        {/* === Notifications ================================================== */}
        <Text
          style={[
            theme.typography.label,
            styles.sectionKicker,
            { color: theme.colors.textMuted },
          ]}
        >
          NOTIFICATIONS
        </Text>
        <AppCard variant="elevated">
          {Platform.OS === 'web' ? (
            <View style={styles.notifEmpty}>
              <MaterialIcons
                name="notifications-off"
                size={28}
                color={theme.colors.textMuted}
              />
              <Text
                style={[
                  theme.typography.bodyStrong,
                  { color: theme.colors.text, marginTop: 6 },
                ]}
              >
                Quiet inbox. Don&apos;t get comfortable.
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: theme.colors.textSecondary,
                    marginTop: 2,
                    textAlign: 'center',
                  },
                ]}
              >
                Push is available on iOS and Android builds.
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      theme.typography.bodyStrong,
                      { color: theme.colors.text },
                    ]}
                  >
                    Allow notifications
                  </Text>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textSecondary, marginTop: 2 },
                    ]}
                  >
                    Master switch — required for any nudge below.
                  </Text>
                </View>
                <Switch
                  value={notifEnabled}
                  onValueChange={onToggleMasterNotif}
                  disabled={notifBusy}
                  trackColor={{
                    false: theme.colors.border,
                    true: theme.colors.accent,
                  }}
                  thumbColor={theme.colors.card}
                />
              </View>

              {!notifEnabled ? (
                <View style={styles.notifEmpty}>
                  <MaterialIcons
                    name="notifications-paused"
                    size={26}
                    color={theme.colors.textMuted}
                  />
                  <Text
                    style={[
                      theme.typography.bodyStrong,
                      { color: theme.colors.text, marginTop: 6 },
                    ]}
                  >
                    Quiet inbox. Don&apos;t get comfortable.
                  </Text>
                  <Text
                    style={[
                      theme.typography.caption,
                      {
                        color: theme.colors.textMuted,
                        marginTop: 2,
                        textAlign: 'center',
                      },
                    ]}
                  >
                    Flip the switch to let Bully drag you back when you slack.
                  </Text>
                </View>
              ) : notifPrefs ? (
                <View style={styles.notifGroups}>
                  {NOTIF_GROUPS.map((g) => (
                    <View key={g.group} style={styles.notifGroup}>
                      <Text
                        style={[
                          theme.typography.label,
                          {
                            color: theme.colors.textMuted,
                            fontSize: 10,
                          },
                        ]}
                      >
                        {g.title.toUpperCase()}
                      </Text>
                      <Text
                        style={[
                          theme.typography.caption,
                          {
                            color: theme.colors.textSecondary,
                            marginBottom: 6,
                          },
                        ]}
                      >
                        {g.subtitle}
                      </Text>
                      {g.rows.map((row) => (
                        <View key={row.key} style={styles.notifRow}>
                          <View
                            style={[
                              styles.notifIconWrap,
                              {
                                backgroundColor: notifPrefs[row.key]
                                  ? `${accent}1f`
                                  : theme.colors.surfaceElevated,
                              },
                            ]}
                          >
                            <MaterialIcons
                              name={row.icon}
                              size={16}
                              color={
                                notifPrefs[row.key]
                                  ? accent
                                  : theme.colors.textMuted
                              }
                            />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text
                              style={[
                                theme.typography.bodyStrong,
                                {
                                  color: theme.colors.text,
                                  fontSize: 15,
                                },
                              ]}
                            >
                              {row.label}
                            </Text>
                            <Text
                              style={[
                                theme.typography.caption,
                                { color: theme.colors.textSecondary },
                              ]}
                            >
                              {row.hint}
                            </Text>
                          </View>
                          <Switch
                            value={notifPrefs[row.key]}
                            onValueChange={(v) =>
                              void patchNotif({ [row.key]: v })
                            }
                            disabled={notifBusy || !notifEnabled}
                            trackColor={{
                              false: theme.colors.border,
                              true: theme.colors.accent,
                            }}
                            thumbColor={theme.colors.card}
                          />
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              ) : null}
            </>
          )}
        </AppCard>

        {/* === Accountability ================================================ */}
        <Text
          style={[
            theme.typography.label,
            styles.sectionKicker,
            { color: theme.colors.textMuted },
          ]}
        >
          ACCOUNTABILITY
        </Text>
        <AppCard variant="elevated">
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary, marginBottom: 8 },
            ]}
          >
            Saved for smarter scheduling later. Use 24h format (e.g. 07:00).
          </Text>
          <TimeField
            label="Wake / start"
            value={wakeTime}
            onChange={setWakeTime}
            onBlur={onSaveWake}
          />
          <TimeField
            label="Check-in time"
            value={checkInTime}
            onChange={setCheckInTime}
            onBlur={onSaveCheckIn}
          />
          <TimeField
            label="Preferred reminder"
            value={reminderTime}
            onChange={setReminderTime}
            onBlur={onSaveReminder}
          />
          <Text
            style={[
              theme.typography.caption,
              {
                color: theme.colors.textMuted,
                marginTop: 8,
                fontStyle: 'italic',
              },
            ]}
          >
            Focus mode above is your primary lane; times tune future nudges.
          </Text>
        </AppCard>

        {/* === Bully Plus teaser ============================================== */}
        <AppCard
          variant="accent"
          style={styles.plusCard}
          onPress={() => router.push('/plus' as never)}
        >
          <Text
            style={[
              theme.typography.label,
              { color: theme.colors.accent },
            ]}
          >
            BULLY PLUS
          </Text>
          <Text
            style={[
              theme.typography.h2,
              { color: theme.colors.text, marginTop: 4 },
            ]}
          >
            Unlock the heavy artillery
          </Text>
          <View style={styles.plusBullets}>
            {[
              'AI-powered roasts tuned to you',
              'Streak protection & recovery',
              'Advanced analytics & trends',
              'Deeper themes & widgets',
              'Bank sync & money coach (later)',
            ].map((line) => (
              <View key={line} style={styles.plusBulletRow}>
                <MaterialIcons
                  name="check-circle"
                  size={16}
                  color={theme.colors.accent}
                />
                <Text
                  style={[
                    theme.typography.body,
                    { color: theme.colors.textSecondary, flex: 1 },
                  ]}
                >
                  {line}
                </Text>
              </View>
            ))}
          </View>
          <AppButton
            variant="primary"
            size="md"
            onPress={() => router.push('/plus' as never)}
            iconRight={
              <MaterialIcons name="arrow-forward" size={16} color="#fff" />
            }
            style={styles.plusCta}
          >
            See Plus
          </AppButton>
        </AppCard>

        {/* === Account & data ================================================ */}
        <Text
          style={[
            theme.typography.label,
            styles.sectionKicker,
            { color: theme.colors.textMuted },
          ]}
        >
          ACCOUNT &amp; DATA
        </Text>
        <AppCard variant="elevated" padding={0}>
          <AccountRow
            icon={account && !account.isAnonymous ? 'verified-user' : 'person-outline'}
            label={accountEntryLabel(account)}
            onPress={() =>
              router.push((account?.needsSignIn ? '/account?mode=signin' : '/account') as never)
            }
          />
          <RowDivider />
          <AccountRow
            icon="hide-image"
            label="Clear profile photo"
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
          />
          <RowDivider />
          <AccountRow
            icon="replay"
            label="Reset onboarding"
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
          />
          <RowDivider />
          <AccountRow
            icon="delete-forever"
            label="Reset all local data"
            destructive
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
          />
        </AppCard>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* === Edit modal ===================================================== */}
      <Modal
        visible={editOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setEditOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalBackdrop}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setEditOpen(false)}
          />
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.colors.card },
            ]}
          >
            <Text
              style={[
                theme.typography.h2,
                { color: theme.colors.text, marginBottom: 16 },
              ]}
            >
              Edit profile
            </Text>
            <Text
              style={[
                theme.typography.label,
                { color: theme.colors.textMuted, marginBottom: 6 },
              ]}
            >
              DISPLAY NAME
            </Text>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              placeholder="How should we call you?"
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.modalInput,
                {
                  color: theme.colors.text,
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.surfaceElevated,
                },
              ]}
            />
            <Text
              style={[
                theme.typography.label,
                {
                  color: theme.colors.textMuted,
                  marginTop: 12,
                  marginBottom: 6,
                },
              ]}
            >
              USERNAME (OPTIONAL)
            </Text>
            <TextInput
              value={draftUsername}
              onChangeText={setDraftUsername}
              placeholder="handle (no @)"
              placeholderTextColor={theme.colors.textMuted}
              autoCapitalize="none"
              style={[
                styles.modalInput,
                {
                  color: theme.colors.text,
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.surfaceElevated,
                },
              ]}
            />
            <View style={styles.modalActions}>
              <AppButton
                variant="ghost"
                onPress={() => setEditOpen(false)}
              >
                Cancel
              </AppButton>
              <AppButton variant="primary" onPress={() => void saveEdit()}>
                Save
              </AppButton>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* preserved legacy reference, not rendered */}
      {false ? <View style={[{ backgroundColor: palette.background }]} /> : null}
    </SafeAreaView>
  );
}

function TimeField({
  label,
  value,
  onChange,
  onBlur,
}: {
  label: string;
  value: string;
  onChange: (s: string) => void;
  onBlur: () => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.timeField}>
      <Text
        style={[
          theme.typography.label,
          { color: theme.colors.textMuted, marginBottom: 4 },
        ]}
      >
        {label.toUpperCase()}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        onBlur={onBlur}
        placeholder="07:00"
        placeholderTextColor={theme.colors.textMuted}
        style={[
          styles.timeInput,
          theme.typography.body,
          {
            color: theme.colors.text,
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.surfaceElevated,
          },
        ]}
      />
    </View>
  );
}

function AccountRow({
  icon,
  label,
  onPress,
  destructive,
}: {
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  const theme = useTheme();
  const color = destructive ? theme.colors.error : theme.colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.accountRow,
        pressed && { backgroundColor: theme.colors.surfaceElevated },
      ]}
    >
      <MaterialIcons
        name={icon}
        size={22}
        color={destructive ? theme.colors.error : theme.colors.textSecondary}
      />
      <Text style={[theme.typography.body, { flex: 1, color }]}>{label}</Text>
      {!destructive ? (
        <MaterialIcons
          name="chevron-right"
          size={22}
          color={theme.colors.textMuted}
        />
      ) : null}
    </Pressable>
  );
}

function RowDivider() {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.divider,
        { backgroundColor: theme.colors.border },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  scroll: { flex: 1 },
  scrollContent: {
    padding: 20,
    paddingBottom: 120,
    gap: 12,
  },
  heroCard: {
    gap: 14,
  },
  heroRow: {
    flexDirection: 'row',
    gap: 14,
  },
  avatarWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  heroText: {
    flex: 1,
    justifyContent: 'center',
    gap: 2,
  },
  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  modeChipMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  modeChipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statsLoading: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  snapshotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  snapshotColumn: {
    flex: 1,
    gap: 14,
  },
  sectionKicker: {
    marginTop: 8,
    marginBottom: 8,
  },
  modeChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  modeDot: { width: 8, height: 8, borderRadius: 4 },
  modeMoreBtn: {
    marginTop: 14,
    alignSelf: 'flex-start',
  },
  achHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  achProgress: {
    marginTop: 14,
  },
  crewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  intensityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 8,
  },
  intensityIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  intensityRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  intensityRadioFill: { width: 10, height: 10, borderRadius: 5 },
  themeToggle: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  themeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  notifEmpty: {
    alignItems: 'center',
    paddingVertical: 22,
    gap: 4,
  },
  notifGroups: {
    marginTop: 16,
    gap: 18,
  },
  notifGroup: {
    gap: 4,
  },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  notifIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeField: { marginTop: 12 },
  timeInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  plusCard: {
    marginTop: 8,
    gap: 6,
  },
  plusBullets: {
    marginTop: 10,
    marginBottom: 14,
    gap: 6,
  },
  plusBulletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  plusCta: {
    alignSelf: 'flex-start',
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 16,
    opacity: 0.5,
  },
  bottomSpacer: { height: 48 },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 20,
  },
});
