import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, spacing, typography, borderRadius } from '@/theme/colors';
import type { ModeType } from '@/types/modeTypes';
import { MODE_LABELS } from '@/types/modeTypes';

const MODE_ORDER: ModeType[] = ['student', 'gym', 'finance'];

interface ModeSelectorProps {
  selectedMode: ModeType | null;
  onSelect: (mode: ModeType) => void;
  activeModes?: ModeType[];
}

export function ModeSelector({
  selectedMode,
  onSelect,
  activeModes = ['student', 'gym', 'finance'],
}: ModeSelectorProps) {
  return (
    <View style={styles.container}>
      {MODE_ORDER.filter((m) => activeModes.includes(m)).map((mode) => {
        const isSelected = selectedMode === mode;
        return (
          <TouchableOpacity
            key={mode}
            onPress={() => onSelect(mode)}
            style={[styles.chip, isSelected && styles.chipSelected]}
          >
            <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
              {MODE_LABELS[mode]}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    ...typography.subtitle,
    fontSize: 14,
    color: colors.text,
  },
  chipTextSelected: {
    color: '#fff',
  },
});
