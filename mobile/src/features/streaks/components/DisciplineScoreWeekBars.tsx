import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { darkPalette } from '@/shared/theme/appearancePalette';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { getCardShadow } from '@/shared/theme/cardElevation';

const { spacing, typography, borderRadius } = theme;

const ROW_HEIGHT = 76;
const TRACK_WIDTH = 10;

type Props = {
  series: { dateStr: string; score: number | null }[];
  accentColor: string;
  palette?: AppearancePalette;
  isDark?: boolean;
};

export function DisciplineScoreWeekBars({ series, accentColor, palette, isDark = true }: Props) {
  const p = palette ?? darkPalette;
  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: p.card, borderColor: p.border },
        getCardShadow(isDark),
      ]}
    >
      <Text style={[styles.label, { color: p.textMuted }]}>DISCIPLINE · LAST 7 DAYS</Text>
      <View style={styles.row}>
        {series.map(({ dateStr, score }) => {
          const barH =
            score == null ? 6 : Math.max(10, Math.round((score / 100) * ROW_HEIGHT));
          const dayNum = dateStr.slice(8, 10);
          return (
            <View key={dateStr} style={styles.cell}>
              <View style={[styles.track, { backgroundColor: p.border }]}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: barH,
                      backgroundColor: score == null ? p.border : accentColor,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.day, { color: p.textSecondary }]}>{dayNum}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.xs,
  },
  cell: {
    alignItems: 'center',
    flex: 1,
    maxWidth: 44,
  },
  track: {
    width: TRACK_WIDTH,
    height: ROW_HEIGHT,
    borderRadius: TRACK_WIDTH / 2,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },
  bar: {
    width: '100%',
    borderTopLeftRadius: TRACK_WIDTH / 2,
    borderTopRightRadius: TRACK_WIDTH / 2,
  },
  day: {
    ...typography.caption,
    fontVariant: ['tabular-nums'],
  },
});
