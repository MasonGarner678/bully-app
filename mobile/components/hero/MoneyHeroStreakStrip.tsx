import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';
import type { AppearancePalette } from '@/lib/appearancePalette';
import type { FinanceStreakState } from '@/types/finance';

const { spacing, typography } = theme;

function formatLast(d: string | null): string {
  if (!d) return '—';
  const [y, m, day] = d.split('-').map(Number);
  if (!y || !m || !day) return d;
  return new Date(y, m - 1, day).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

type Props = {
  palette: AppearancePalette;
  accentColor: string;
  streak: FinanceStreakState;
};

export function MoneyHeroStreakStrip({ palette, accentColor, streak }: Props) {
  return (
    <View style={[styles.streakStrip, { borderTopColor: `${accentColor}33` }]}>
      <MaterialIcons name="local-fire-department" size={20} color={accentColor} />
      <View style={styles.streakMain}>
        <Text style={[styles.streakStrong, { color: palette.text }]}>
          {streak.current} day{streak.current === 1 ? '' : 's'}{' '}
          <Text style={[styles.streakMuted, { color: palette.textMuted }]}>· best {streak.longest}</Text>
        </Text>
        <Text style={[styles.checkInInline, { color: palette.textMuted }]}>
          Last check-in{' '}
          <Text style={[styles.checkInValue, { color: palette.textSecondary }]}>
            {formatLast(streak.lastActivityDate)}
          </Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  streakStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.md,
    marginTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
  },
  streakMain: { flex: 1 },
  streakStrong: { ...typography.bodyStrong },
  streakMuted: { ...typography.caption, fontWeight: '400' },
  checkInInline: { ...typography.caption, marginTop: 2 },
  checkInValue: { ...typography.captionStrong },
});
