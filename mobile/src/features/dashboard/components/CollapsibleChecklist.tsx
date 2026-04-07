import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, LayoutAnimation, Platform, UIManager } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import { ProgressBar } from '@/shared/ui/primitives/ProgressBar';

const { colors, typography, spacing } = theme;

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface CollapsibleChecklistProps {
  title: string;
  /** Optional warning line (e.g. overdue tasks). */
  subtitle?: string;
  completedCount: number;
  totalCount: number;
  progress: number;
  fillColor: string;
  accentColor: string;
  /** Progress track (defaults theme border). */
  trackColor?: string;
  /** Counter text next to title (defaults theme secondary). */
  metaColor?: string;
  collapsible?: boolean;
  defaultExpanded?: boolean;
  /** Smooth height change when expanding/collapsing (LayoutAnimation). */
  animateCollapse?: boolean;
  /** Finance checklist: larger header so it reads but stays collapsed by default. */
  checklistTitleSize?: 'default' | 'large';
  children: React.ReactNode;
}

export function CollapsibleChecklist({
  title,
  subtitle,
  completedCount,
  totalCount,
  progress,
  fillColor,
  accentColor,
  trackColor = colors.border,
  metaColor = colors.textSecondary,
  collapsible = false,
  defaultExpanded = true,
  animateCollapse = false,
  checklistTitleSize = 'default',
  children,
}: CollapsibleChecklistProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  const toggle = () => {
    if (animateCollapse) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    }
    setExpanded((e) => !e);
  };

  const header = (
    <View style={styles.header}>
      <View style={styles.titleBlock}>
        <Text
          style={[
            styles.title,
            checklistTitleSize === 'large' && styles.titleLarge,
            { color: accentColor },
          ]}
          numberOfLines={2}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: fillColor }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.headerRight}>
        <Text style={[styles.meta, { color: metaColor }]}>
          {completedCount}/{totalCount}
          {completedCount === totalCount && totalCount > 0 ? ' ✓' : ''}
        </Text>
        {collapsible && (
          <MaterialIcons
            name={expanded ? 'expand-less' : 'expand-more'}
            size={22}
            color={accentColor}
            style={styles.chevron}
          />
        )}
      </View>
    </View>
  );

  return (
    <View style={styles.wrapper}>
      {collapsible ? (
        <Pressable onPress={toggle} style={styles.headerPressable}>
          {header}
        </Pressable>
      ) : (
        header
      )}
      <ProgressBar
        progress={progress}
        fillColor={progress >= 100 ? colors.success : fillColor}
        backgroundColor={trackColor}
        style={styles.bar}
      />
      {(!collapsible || expanded) && children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {},
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  headerPressable: {},
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    ...typography.bodyStrong,
    fontSize: 17,
  },
  titleLarge: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitle: {
    ...typography.captionStrong,
    marginTop: 4,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'center',
  },
  meta: {
    ...typography.captionStrong,
  },
  chevron: {
    marginLeft: spacing.xs,
  },
  bar: {
    marginBottom: spacing.md,
  },
});
