import React from 'react';
import { ScrollView, View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import { MODES } from '@/shared/data/modes';
import type { ModeId } from '@/shared/data/modes';
import { OnboardingStepDots } from '@/features/auth/components/onboarding-step-dots';

const { colors, spacing, borderRadius, typography } = theme;

const ICON_MAP: Record<string, React.ComponentProps<typeof MaterialIcons>['name']> = {
  fitness: 'fitness-center',
  'attach-money': 'attach-money',
  school: 'school',
  schedule: 'schedule',
  psychology: 'psychology',
};

export default function FocusScreen() {
  const router = useRouter();

  const handleSelect = (id: ModeId) => {
    router.push({ pathname: '/onboarding/intensity', params: { modeId: id } });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <OnboardingStepDots step={2} total={4} />
      </View>
      <View style={styles.header}>
        <Text style={styles.title}>Choose your focus</Text>
        <Text style={styles.subtitle}>Pick the area you want to improve in first.</Text>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {MODES.map((mode) => {
          const iconName = ICON_MAP[mode.icon] ?? 'circle';
          return (
            <Pressable
              key={mode.id}
              onPress={() => handleSelect(mode.id)}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
            >
              <View style={[styles.iconWrap, { backgroundColor: mode.color + '20' }]}>
                <MaterialIcons name={iconName} size={24} color={mode.color} />
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.cardTitle}>{mode.title}</Text>
                <Text style={styles.cardDesc}>{mode.shortDescription}</Text>
              </View>
              <MaterialIcons name="chevron-right" size={24} color={colors.textMuted} />
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  top: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xs },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  title: { ...typography.h1, color: colors.text },
  subtitle: { ...typography.body, color: colors.textSecondary, marginTop: spacing.xs },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing.lg, paddingTop: spacing.sm },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardPressed: { opacity: 0.9 },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  cardContent: { flex: 1 },
  cardTitle: { ...typography.bodyStrong, color: colors.text },
  cardDesc: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
});
