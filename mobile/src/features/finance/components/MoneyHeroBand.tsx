import { View, Text, StyleSheet, Pressable } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import { getTodayLabel } from '@/shared/utils/utils';
import type { FinanceStreakState } from '@/features/finance/types/finance';

const { colors, spacing, borderRadius, typography } = theme;

function formatLast(d: string | null): string {
  if (!d) return '—';
  const [y, m, day] = d.split('-').map(Number);
  if (!y || !m || !day) return d;
  return new Date(y, m - 1, day).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

interface MoneyHeroBandProps {
  accentColor: string;
  rotatingLine: string;
  streak: FinanceStreakState;
  modePill: React.ReactNode;
}

/**
 * Money-mode hero: clear hierarchy — no streak stacked under the mode pill.
 */
export function MoneyHeroBand({ accentColor, rotatingLine, streak, modePill }: MoneyHeroBandProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.topRow}>
        <View style={styles.bullyCol}>
          <Text style={styles.bullyTitle}>Bully</Text>
          <Text style={styles.heroDate}>{getTodayLabel()}</Text>
        </View>
        <View style={styles.pillCol}>{modePill}</View>
      </View>
      <Text style={[styles.slogan, { color: accentColor }]} numberOfLines={2}>
        {rotatingLine}
      </Text>
      {/* Flat strip — no boxed “card” on the gradient (avoids floating / overlap feel). */}
      <View style={[styles.streakStrip, { borderTopColor: `${accentColor}33` }]}>
        <MaterialIcons name="local-fire-department" size={20} color={accentColor} />
        <View style={styles.streakMain}>
          <Text style={styles.streakStrong}>
            {streak.current} day{streak.current === 1 ? '' : 's'}{' '}
            <Text style={styles.streakMuted}>· best {streak.longest}</Text>
          </Text>
          <Text style={styles.checkInInline}>
            Last check-in <Text style={styles.checkInValue}>{formatLast(streak.lastActivityDate)}</Text>
          </Text>
        </View>
      </View>
    </View>
  );
}

/** Re-export pill builder helper style for parent */
export function MoneyModePill({
  accentColor,
  modeTitle,
  icon,
  onPress,
}: {
  accentColor: string;
  modeTitle: string;
  icon: React.ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.modePill,
        { borderColor: accentColor },
        pressed && styles.pressed,
      ]}
    >
      {icon}
      <Text style={[styles.modePillLabel, { color: accentColor }]}>{modeTitle}</Text>
      <MaterialIcons name="expand-more" size={16} color={accentColor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  bullyCol: { flex: 1, minWidth: 0 },
  pillCol: { flexShrink: 0 },
  bullyTitle: {
    ...typography.hero,
    color: colors.text,
  },
  heroDate: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  slogan: {
    ...typography.body,
    fontWeight: '600',
    lineHeight: 22,
    minHeight: 44,
  },
  streakStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.md,
    marginTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
  },
  streakMain: { flex: 1 },
  streakStrong: { ...typography.bodyStrong, color: colors.text },
  streakMuted: { ...typography.caption, color: colors.textMuted, fontWeight: '400' },
  checkInInline: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  checkInValue: { ...typography.captionStrong, color: colors.textSecondary },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    backgroundColor: colors.card,
  },
  modePillLabel: { ...typography.captionStrong },
  pressed: { opacity: 0.92 },
});
