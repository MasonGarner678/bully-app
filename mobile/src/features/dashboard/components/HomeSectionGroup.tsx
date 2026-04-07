import { View, Text, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
const { spacing, typography } = theme;

type Props = {
  title: string;
  subtitle?: string;
  accentColor: string;
  palette: Pick<AppearancePalette, 'textSecondary' | 'textMuted'>;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Groups related home content under one hierarchy level (reference: “Your plan”).
 */
export function HomeSectionGroup({ title, subtitle, accentColor, palette, children, style }: Props) {
  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: accentColor }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: palette.textSecondary }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.body}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {},
  header: {
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  title: {
    ...typography.h3,
    letterSpacing: -0.2,
  },
  subtitle: {
    ...typography.caption,
    lineHeight: 18,
  },
  body: {
    gap: spacing.md,
  },
});
