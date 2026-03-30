import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';
import type { AppearancePalette } from '@/lib/appearancePalette';
import { darkPalette } from '@/lib/appearancePalette';
import { ModeAccentCard } from '@/components/ui/ModeAccentCard';

const { spacing, borderRadius, typography } = theme;

interface BankOptionalCardProps {
  accentColor: string;
  palette?: AppearancePalette;
  isDark?: boolean;
}

/** Placeholder for future bank link — never blocks manual tracking. */
export function BankOptionalCard({
  accentColor,
  palette: paletteProp,
  isDark: isDarkProp,
}: BankOptionalCardProps) {
  const palette = paletteProp ?? darkPalette;
  const isDark = isDarkProp ?? true;

  return (
    <ModeAccentCard palette={palette} accentColor={accentColor} isDark={isDark}>
      <View
        style={[
          styles.pad,
          { borderWidth: 1, borderStyle: 'dashed', borderColor: palette.borderLight },
        ]}
      >
        <View style={styles.row}>
          <View style={[styles.icon, { backgroundColor: `${accentColor}18` }]}>
            <MaterialIcons name="account-balance" size={22} color={accentColor} />
          </View>
          <View style={styles.text}>
            <Text style={[styles.title, { color: palette.text }]}>Connect your bank (optional)</Text>
            <Text style={[styles.body, { color: palette.textSecondary }]}>
              Auto-import transactions later. Right now manual logging is enough — you’re not blocked.
            </Text>
          </View>
        </View>
      </View>
    </ModeAccentCard>
  );
}

const styles = StyleSheet.create({
  pad: { padding: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  icon: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
  title: { ...typography.bodyStrong, marginBottom: spacing.xs },
  body: { ...typography.caption, lineHeight: 20 },
});
