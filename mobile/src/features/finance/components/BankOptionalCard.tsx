import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { darkPalette } from '@/shared/theme/appearancePalette';
import { ModeAccentCard } from '@/features/dashboard/components/ModeAccentCard';

const { spacing, borderRadius, typography } = theme;

interface BankOptionalCardProps {
  accentColor: string;
  palette?: AppearancePalette;
  isDark?: boolean;
}

/**
 * Finance Mode — bank link surface (Plaid prep).
 * TODO: integrate Plaid — open Link from plaidClient; TODO: auto categorize transactions in bank/transactions.
 */
export function BankOptionalCard({
  accentColor,
  palette: paletteProp,
  isDark: isDarkProp,
}: BankOptionalCardProps) {
  const router = useRouter();
  const palette = paletteProp ?? darkPalette;
  const isDark = isDarkProp ?? true;

  return (
    <ModeAccentCard palette={palette} accentColor={accentColor} isDark={isDark}>
      <Pressable
        onPress={() => router.push('/plus?trigger=bank')}
        style={({ pressed }) => [pressed && { opacity: 0.92 }]}
      >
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
              <View style={styles.titleRow}>
                <Text style={[styles.title, { color: palette.text }]}>Connect your bank (Plus)</Text>
                <MaterialIcons name="workspace-premium" size={16} color={accentColor} />
              </View>
              <Text style={[styles.body, { color: palette.textSecondary }]}>
                Plaid-powered sync and auto-import will ship with Plus. Manual logging still runs the show today.
              </Text>
              <Text style={[styles.cta, { color: accentColor }]}>View Plus →</Text>
            </View>
          </View>
        </View>
      </Pressable>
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
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.xs },
  title: { ...typography.bodyStrong },
  body: { ...typography.caption, lineHeight: 20 },
  cta: { ...typography.caption, fontWeight: '700', marginTop: spacing.sm },
});
