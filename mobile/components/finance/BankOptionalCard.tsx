import { View, Text, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface BankOptionalCardProps {
  accentColor: string;
}

/** Placeholder for future bank link — never blocks manual tracking. */
export function BankOptionalCard({ accentColor }: BankOptionalCardProps) {
  return (
    <View style={[styles.card, cardShadow]}>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: `${accentColor}18` }]}>
          <MaterialIcons name="account-balance" size={22} color={accentColor} />
        </View>
        <View style={styles.text}>
          <Text style={styles.title}>Connect your bank (optional)</Text>
          <Text style={styles.body}>
            Auto-import transactions later. Right now manual logging is enough — you’re not blocked.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  row: { flexDirection: 'row', gap: spacing.md },
  icon: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
  title: { ...typography.bodyStrong, color: colors.text, marginBottom: spacing.xs },
  body: { ...typography.caption, color: colors.textSecondary, lineHeight: 20 },
});
