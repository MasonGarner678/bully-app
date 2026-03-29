import React, { useCallback } from 'react';
import { ScrollView, View, StyleSheet, Pressable, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FinanceTrainerSection } from '@/components/finance';
import { useFinance } from '@/hooks/useFinance';
import { getModeById } from '@/data/modes';
import { theme } from '@/lib/theme';

const { colors, spacing, typography } = theme;

const MONEY = getModeById('money');
const ACCENT = MONEY?.secondaryColor ?? MONEY?.color ?? '#22c55e';

export default function FinanceHomeScreen() {
  const router = useRouter();
  const { recordFinanceActivity } = useFinance();

  useFocusEffect(
    useCallback(() => {
      recordFinanceActivity();
    }, [recordFinanceActivity])
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backRow}>
          <MaterialIcons name="arrow-back" size={22} color={colors.text} />
          <Text style={styles.backText}>Back</Text>
        </Pressable>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <FinanceTrainerSection accentColor={ACCENT} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xs },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  backText: { ...typography.bodyStrong, color: colors.text },
  scroll: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
});
