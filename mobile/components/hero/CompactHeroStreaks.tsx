import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';
import type { AppearancePalette } from '@/lib/appearancePalette';

const { spacing, typography } = theme;

type BaseProps = { palette: AppearancePalette; accentColor: string };

export function GymHeroStreakStrip({ palette, accentColor, streakDays }: BaseProps & { streakDays: number }) {
  return (
    <View style={[styles.strip, { borderTopColor: `${accentColor}33` }]}>
      <MaterialIcons name="local-fire-department" size={18} color={accentColor} />
      <View>
        <Text style={[styles.label, { color: palette.textMuted }]}>Gym streak</Text>
        <Text style={[styles.value, { color: palette.text }]}>
          {streakDays} day{streakDays === 1 ? '' : 's'}
        </Text>
      </View>
    </View>
  );
}

export function SchoolHeroStreakStrip({
  palette,
  accentColor,
  sessionsToday,
  streakDays,
}: BaseProps & { sessionsToday: number; streakDays: number }) {
  return (
    <View style={[styles.stripRow, { borderTopColor: `${accentColor}33` }]}>
      <MaterialIcons name="local-fire-department" size={16} color={accentColor} />
      <Text style={[styles.combined, { color: accentColor }]}>
        {sessionsToday} session{sessionsToday === 1 ? '' : 's'} · {streakDays} day streak
      </Text>
    </View>
  );
}

export function DefaultHeroStreakStrip({ palette, accentColor, streakDays }: BaseProps & { streakDays: number }) {
  return (
    <View style={[styles.strip, { borderTopColor: `${accentColor}33` }]}>
      <MaterialIcons name="local-fire-department" size={18} color={accentColor} />
      <View>
        <Text style={[styles.label, { color: palette.textMuted }]}>Streak</Text>
        <Text style={[styles.value, { color: palette.text }]}>
          {streakDays} day{streakDays === 1 ? '' : 's'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    marginTop: spacing.xs,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
  },
  stripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.md,
    marginTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
  },
  label: {
    ...typography.caption,
  },
  value: {
    ...typography.captionStrong,
  },
  combined: {
    ...typography.captionStrong,
    flex: 1,
  },
});
