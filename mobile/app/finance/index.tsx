import React, { useCallback } from 'react';
import { ScrollView, View, StyleSheet, Pressable, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FinanceTrainerSection } from '@/features/finance/components';
import { useFinance } from '@/features/finance/hooks/useFinance';
import { getModeById } from '@/shared/data/modes';
import { theme } from '@/shared/theme/theme';
import { useAppearance } from '@/shared/contexts/AppearanceContext';

const { spacing, typography } = theme;

const MONEY = getModeById('money');
const ACCENT = MONEY?.secondaryColor ?? MONEY?.color ?? '#22c55e';

export default function FinanceHomeScreen() {
  const router = useRouter();
  const { palette, isDark } = useAppearance();
  const { recordFinanceActivity } = useFinance();

  useFocusEffect(
    useCallback(() => {
      recordFinanceActivity();
    }, [recordFinanceActivity])
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backRow}>
          <MaterialIcons name="arrow-back" size={22} color={palette.text} />
          <Text style={[styles.backText, { color: palette.text }]}>Back</Text>
        </Pressable>
      </View>
      <ScrollView
        style={[styles.scroll, { backgroundColor: palette.background }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <FinanceTrainerSection accentColor={ACCENT} palette={palette} isDark={isDark} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xs },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  backText: { ...typography.bodyStrong },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
});
