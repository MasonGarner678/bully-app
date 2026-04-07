import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ProgressRing } from '@/shared/ui/primitives/ProgressRing';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';

const { spacing, borderRadius, typography } = theme;

interface StreakWidgetProps {
  current: number;
  longest: number;
  accentColor: string;
  palette: AppearancePalette;
}

/** Compact streak readout with ring — feature-specific, not a generic card. */
export function StreakWidget({ current, longest, accentColor, palette }: StreakWidgetProps) {
  const ringProgress = longest > 0 ? Math.round((current / longest) * 100) : 0;
  return (
    <View style={[styles.shell, { borderColor: palette.border, backgroundColor: palette.surfaceElevated }]}>
      <View style={styles.header}>
        <Text style={[styles.kicker, { color: accentColor }]}>STREAK</Text>
        <Text style={[styles.meta, { color: palette.textSecondary }]}>
          {current} day{current === 1 ? '' : 's'} in a row
        </Text>
      </View>
      <View style={styles.row}>
        <ProgressRing
          progress={ringProgress}
          size={72}
          strokeWidth={6}
          fillColor={accentColor}
        />
        <View style={styles.col}>
          <View style={styles.inline}>
            <MaterialIcons name="local-fire-department" size={20} color={accentColor} />
            <Text style={[styles.big, { color: palette.text }]}>{current}</Text>
            <Text style={[styles.sub, { color: palette.textMuted }]}>current</Text>
          </View>
          <View style={styles.inline}>
            <Text style={[styles.big, { color: palette.text }]}>{longest}</Text>
            <Text style={[styles.sub, { color: palette.textMuted }]}>longest</Text>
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
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  kicker: { ...typography.label },
  meta: { ...typography.caption },
  row: { flexDirection: 'row', alignItems: 'center' },
  col: { flex: 1, marginLeft: spacing.md, gap: spacing.sm },
  inline: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  big: { ...typography.h2 },
  sub: { ...typography.caption },
});
