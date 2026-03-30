import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, LayoutAnimation, Platform, UIManager } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';
import { ProgressBar } from '@/components/ui/ProgressBar';

const { colors, typography, spacing } = theme;

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface CollapsibleChecklistProps {
  title: string;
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
  children: React.ReactNode;
}

export function CollapsibleChecklist({
  title,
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
      <Text style={[styles.title, { color: accentColor }]} numberOfLines={1}>
        {title}
      </Text>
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
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  headerPressable: {},
  title: {
    ...typography.bodyStrong,
    fontSize: 17,
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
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
