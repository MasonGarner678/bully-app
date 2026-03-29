import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/lib/theme';

const { colors, spacing, typography, borderRadius, cardShadow } = theme;

const ROW_HEIGHT = 76;
const TRACK_WIDTH = 10;

type Props = {
  series: { dateStr: string; score: number | null }[];
  accentColor: string;
};

export function DisciplineScoreWeekBars({ series, accentColor }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>DISCIPLINE · LAST 7 DAYS</Text>
      <View style={styles.row}>
        {series.map(({ dateStr, score }) => {
          const barH =
            score == null ? 6 : Math.max(10, Math.round((score / 100) * ROW_HEIGHT));
          const dayNum = dateStr.slice(8, 10);
          return (
            <View key={dateStr} style={styles.cell}>
              <View style={styles.track}>
                <View
                  style={[
                    styles.bar,
                    {
                      height: barH,
                      backgroundColor: score == null ? colors.border : accentColor,
                    },
                  ]}
                />
              </View>
              <Text style={styles.day}>{dayNum}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  label: {
    ...typography.label,
    color: colors.textMuted,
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
    backgroundColor: colors.border,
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
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
});
