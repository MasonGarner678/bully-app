import { View, Text, Pressable, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ProgressRing } from '@/shared/ui/primitives/ProgressRing';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { theme } from '@/shared/theme/theme';
import { getPrimaryCardShadow } from '@/shared/theme/cardElevation';
import * as Haptics from 'expo-haptics';

const { spacing, borderRadius, typography } = theme;

interface FocusCardProps {
  accentColor: string;
  palette: AppearancePalette;
  progress: number;
  timeLabel: string;
  phaseLabel: string;
  sessionsToday: number;
  isRunning: boolean;
  showCompleteBanner: boolean;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  isDark?: boolean;
}

/** Pomodoro focus surface — distinct from generic cards. */
export function FocusCard({
  accentColor,
  palette,
  progress,
  timeLabel,
  phaseLabel,
  sessionsToday,
  isRunning,
  showCompleteBanner,
  onStart,
  onPause,
  onReset,
  isDark = true,
}: FocusCardProps) {
  const bump = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  const lift = getPrimaryCardShadow(isDark);

  return (
    <View
      style={[
        styles.shell,
        { borderColor: palette.border, backgroundColor: palette.card },
        lift,
      ]}
    >
      <View style={styles.header}>
        <Text style={[styles.kicker, { color: accentColor }]}>BEGIN FOCUS BLOCK</Text>
        <Text style={[styles.phase, { color: palette.textSecondary }]}>{phaseLabel}</Text>
      </View>
      {showCompleteBanner ? (
        <View style={[styles.banner, { borderColor: accentColor }]}>
          <Text style={[styles.bannerTitle, { color: palette.text }]}>Block finished</Text>
          <Text style={[styles.bannerSub, { color: accentColor }]}>Do not quit between rounds.</Text>
        </View>
      ) : null}
      <View style={styles.body}>
        <ProgressRing progress={progress} size={88} strokeWidth={7} fillColor={accentColor} />
        <View style={styles.side}>
          <Text style={[styles.time, { color: palette.text }]}>{timeLabel}</Text>
          <Text style={[styles.sessions, { color: accentColor }]}>
            {sessionsToday} session{sessionsToday === 1 ? '' : 's'} today
          </Text>
          <View style={styles.actions}>
            <Pressable
              style={[styles.btn, { borderColor: accentColor }]}
              onPress={() => {
                bump();
                if (isRunning) onPause();
                else onStart();
              }}
            >
              <MaterialIcons name={isRunning ? 'pause' : 'play-arrow'} size={20} color={accentColor} />
              <Text style={[styles.btnLabel, { color: accentColor }]}>
                {isRunning ? 'Pause' : 'Start'}
              </Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.btn,
                { borderColor: palette.border },
                pressed && styles.btnPressed,
              ]}
              onPress={() => {
                bump();
                onReset();
              }}
            >
              <MaterialIcons name="replay" size={18} color={palette.textSecondary} />
              <Text style={[styles.btnLabelMuted, { color: palette.textSecondary }]}>Reset</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderRadius: borderRadius.xxl,
    borderWidth: 1,
    padding: spacing.cardPad,
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  kicker: { ...typography.label },
  phase: { ...typography.captionStrong },
  banner: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  bannerTitle: { ...typography.captionStrong },
  bannerSub: { ...typography.caption, marginTop: 2 },
  body: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  side: { flex: 1, gap: spacing.xs },
  time: { ...typography.h2 },
  sessions: { ...typography.captionStrong },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  btnLabel: { ...typography.captionStrong },
  btnLabelMuted: { ...typography.captionStrong },
  btnPressed: { opacity: 0.88 },
});
