import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { darkPalette } from '@/shared/theme/appearancePalette';
import { ModeAccentCard } from '@/features/dashboard/components/ModeAccentCard';

const { spacing, typography } = theme;

interface FinanceInsightsCardProps {
  lines: string[];
  accentColor: string;
  /** When this changes, card fades in again (coaching refresh). */
  animateKey?: string;
  palette?: AppearancePalette;
  isDark?: boolean;
}

export function FinanceInsightsCard({
  lines,
  accentColor,
  animateKey = 'x',
  palette: paletteProp,
  isDark: isDarkProp,
}: FinanceInsightsCardProps) {
  const palette = paletteProp ?? darkPalette;
  const isDark = isDarkProp ?? true;
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    opacity.setValue(0);
    Animated.timing(opacity, {
      toValue: 1,
      duration: 400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [animateKey, opacity]);

  return (
    <Animated.View style={{ opacity }}>
      <ModeAccentCard palette={palette} accentColor={accentColor} isDark={isDark}>
        <View style={styles.pad}>
          <View style={styles.header}>
            <MaterialIcons name="psychology" size={22} color={accentColor} />
            <Text style={[styles.title, { color: accentColor }]}>COACHING</Text>
          </View>
          {lines.map((line, i) => (
            <View key={`${animateKey}-${i}`} style={styles.lineRow}>
              <View style={[styles.bullet, { backgroundColor: accentColor }]} />
              <Text style={[styles.line, { color: palette.textSecondary }]}>{line}</Text>
            </View>
          ))}
        </View>
      </ModeAccentCard>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pad: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: { ...typography.label },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
  },
  line: {
    ...typography.body,
    flex: 1,
    lineHeight: 22,
  },
});
