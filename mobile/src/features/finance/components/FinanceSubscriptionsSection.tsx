import { View, Text, StyleSheet, Pressable } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import type { SubscriptionEntry } from '@/features/finance/types/finance';
import { ModeAccentCard } from '@/features/dashboard/components/ModeAccentCard';

const { spacing, borderRadius, typography } = theme;

function fmt(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
}

function fmtSoon(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

type Props = {
  subscriptions: SubscriptionEntry[];
  accentColor: string;
  palette: AppearancePalette;
  isDark: boolean;
  onDelete: (id: string) => void;
};

export function FinanceSubscriptionsSection({
  subscriptions,
  accentColor,
  palette,
  isDark,
  onDelete,
}: Props) {
  const router = useRouter();
  const monthly = subscriptions.reduce((s, x) => s + x.monthlyAmount, 0);
  const sorted = [...subscriptions].sort((a, b) => a.nextChargeDate.localeCompare(b.nextChargeDate));
  const upcoming = sorted.slice(0, 3);

  return (
    <ModeAccentCard palette={palette} accentColor={accentColor} isDark={isDark} radius={borderRadius.xxl}>
      <View style={styles.pad}>
        <View style={styles.headRow}>
          <View>
            <Text style={[styles.kicker, { color: accentColor }]}>SUBSCRIPTIONS</Text>
            <Text style={[styles.summary, { color: palette.text }]}>
              You&apos;re spending {fmt(monthly)}/month on subscriptions
            </Text>
          </View>
          <Pressable
            onPress={() => router.push('/finance/add-subscription' as never)}
            style={({ pressed }) => [
              styles.addBtn,
              { backgroundColor: `${accentColor}22`, borderColor: accentColor },
              pressed && { opacity: 0.88 },
            ]}
          >
            <MaterialIcons name="add" size={22} color={accentColor} />
          </Pressable>
        </View>

        {subscriptions.length === 0 ? (
          <Text style={[styles.hint, { color: palette.textMuted }]}>
            Manual tracker — add Netflix, gym app, whatever drains you monthly.
          </Text>
        ) : (
          <>
            {upcoming.map((s, idx) => (
              <View
                key={s.id}
                style={[
                  styles.row,
                  idx > 0 && {
                    borderTopColor: palette.border,
                    borderTopWidth: StyleSheet.hairlineWidth,
                  },
                ]}
              >
                <View style={styles.rowMain}>
                  <Text style={[styles.name, { color: palette.text }]} numberOfLines={1}>
                    {s.name}
                  </Text>
                  <Text style={[styles.meta, { color: palette.textMuted }]}>
                    Next {fmtSoon(s.nextChargeDate)} · {fmt(s.monthlyAmount)}/mo
                  </Text>
                </View>
                <Pressable onPress={() => onDelete(s.id)} hitSlop={10} accessibilityLabel={`Remove ${s.name}`}>
                  <MaterialIcons name="close" size={20} color={palette.textMuted} />
                </Pressable>
              </View>
            ))}
          </>
        )}
      </View>
    </ModeAccentCard>
  );
}

const styles = StyleSheet.create({
  pad: { padding: spacing.lg, gap: spacing.sm },
  headRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  kicker: { ...typography.label, marginBottom: 4 },
  summary: { ...typography.bodyStrong, flex: 1 },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: { ...typography.caption, marginTop: spacing.xs },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  rowMain: { flex: 1, minWidth: 0 },
  name: { ...typography.bodyStrong },
  meta: { ...typography.caption, marginTop: 2 },
});
