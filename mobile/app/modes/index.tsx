import React from 'react';
import { ScrollView, View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';
import { MODES } from '@/data/modes';
import type { ModeId } from '@/data/modes';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

const ICON_MAP: Record<string, React.ComponentProps<typeof MaterialIcons>['name']> = {
  fitness: 'fitness-center',
  'attach-money': 'attach-money',
  school: 'school',
  schedule: 'schedule',
  psychology: 'psychology',
};

export default function ModeSelectScreen() {
  const router = useRouter();

  const handleSelect = (id: ModeId) => {
    router.push(`/modes/${id}`);
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Choose your focus</Text>
        <Text style={styles.subtitle}>Pick the area you want to get bullied in.</Text>
      </View>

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

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xxl },
  header: { marginBottom: spacing.section },
  title: { ...typography.h1, color: colors.text },
  subtitle: { ...typography.body, color: colors.textSecondary, marginTop: spacing.sm },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  cardPressed: { opacity: 0.92 },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  cardContent: { flex: 1 },
  cardTitle: { ...typography.bodyStrong, color: colors.text },
  cardDesc: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  bottomSpacer: { height: spacing.xxl },
});
