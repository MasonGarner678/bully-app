import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface GymDashboardSectionProps {
  accentColor: string;
}

const GROUPS: { title: string; items: string[] }[] = [
  { title: 'Chest', items: ['Bench press', 'Incline dumbbell press', 'Cable fly'] },
  { title: 'Back', items: ['Pull-ups', 'Barbell row', 'Lat pulldown'] },
  { title: 'Legs', items: ['Squats', 'Leg press', 'Romanian deadlift'] },
  { title: 'Shoulders', items: ['Overhead press', 'Lateral raises', 'Face pulls'] },
  { title: 'Cardio', items: ['Treadmill 20 min', 'Row 10 min', 'Bike 15 min'] },
];

export function GymDashboardSection({ accentColor }: GymDashboardSectionProps) {
  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: accentColor }]}>Suggested workouts</Text>
      <View style={styles.groupGrid}>
        {GROUPS.map((group) => (
          <View key={group.title} style={styles.groupCard}>
            <Text style={styles.groupTitle}>{group.title}</Text>
            {group.items.map((item) => (
              <Text key={item} style={styles.groupItem}>
                • {item}
              </Text>
            ))}
          </View>
        ))}
      </View>

      <View style={styles.plannerCard}>
        <View style={styles.plannerHeader}>
          <Text style={styles.plannerTitle}>Workout planner</Text>
          <Text style={styles.plannerSubtitle}>Treat this like a real training app.</Text>
        </View>
        <View style={styles.plannerActions}>
          <Pressable style={[styles.primaryBtn, { backgroundColor: accentColor }]}>
            <MaterialIcons name="play-arrow" size={18} color={colors.text} />
            <Text style={styles.primaryBtnLabel}>Start workout</Text>
          </Pressable>
          <Pressable style={styles.secondaryBtn}>
            <MaterialIcons name="edit" size={16} color={colors.textSecondary} />
            <Text style={styles.secondaryBtnLabel}>Log exercises</Text>
          </Pressable>
          <Pressable style={styles.secondaryBtn}>
            <MaterialIcons name="checklist" size={16} color={colors.textSecondary} />
            <Text style={styles.secondaryBtnLabel}>Track sets</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.section,
  },
  sectionTitle: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  groupGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  groupCard: {
    flexBasis: '48%',
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  groupTitle: {
    ...typography.bodyStrong,
    color: colors.text,
    marginBottom: spacing.xs,
  },
  groupItem: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  plannerCard: {
    marginTop: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...cardShadow,
  },
  plannerHeader: {
    marginBottom: spacing.md,
  },
  plannerTitle: {
    ...typography.bodyStrong,
    color: colors.text,
  },
  plannerSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  plannerActions: {
    gap: spacing.sm,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    gap: spacing.xs,
  },
  primaryBtnLabel: {
    ...typography.bodyStrong,
    color: colors.text,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  secondaryBtnLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
});

