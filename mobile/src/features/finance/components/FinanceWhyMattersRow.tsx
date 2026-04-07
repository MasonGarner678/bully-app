import { View, Text, StyleSheet } from 'react-native';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { darkPalette } from '@/shared/theme/appearancePalette';
import { ModeAccentCard } from '@/features/dashboard/components/ModeAccentCard';

const { spacing, typography } = theme;

interface FinanceWhyMattersRowProps {
  label: string;
  value: string;
  subLabel?: string;
  subValue?: string;
  accentColor: string;
  palette?: AppearancePalette;
  isDark?: boolean;
}

export function FinanceWhyMattersRow({
  label,
  value,
  subLabel,
  subValue,
  accentColor,
  palette: paletteProp,
  isDark: isDarkProp,
}: FinanceWhyMattersRowProps) {
  const palette = paletteProp ?? darkPalette;
  const isDark = isDarkProp ?? true;

  return (
    <ModeAccentCard palette={palette} accentColor={accentColor} isDark={isDark}>
      <View style={styles.pad}>
        <Text style={[styles.kicker, { color: accentColor }]}>WHY THIS MATTERS</Text>
        <View style={styles.row}>
          <Text style={[styles.label, { color: palette.textMuted }]}>{label}</Text>
          <Text style={[styles.value, { color: accentColor }]}>{value}</Text>
        </View>
        {subLabel != null && subValue != null ? (
          <View
            style={[
              styles.row,
              styles.subRow,
              { borderTopColor: palette.border },
            ]}
          >
            <Text style={[styles.label, { color: palette.textMuted }]}>{subLabel}</Text>
            <Text style={[styles.subValue, { color: palette.textSecondary }]}>{subValue}</Text>
          </View>
        ) : null}
      </View>
    </ModeAccentCard>
  );
}

const styles = StyleSheet.create({
  pad: {
    padding: spacing.md,
  },
  kicker: { ...typography.label, marginBottom: spacing.sm },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  subRow: { marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1 },
  label: { ...typography.caption, flex: 1 },
  value: { ...typography.bodyStrong, textAlign: 'right', flexShrink: 0 },
  subValue: { ...typography.captionStrong, textAlign: 'right', flexShrink: 0 },
});
