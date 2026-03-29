import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/lib/theme';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

interface FinanceInsightsCardProps {
  lines: string[];
  accentColor: string;
  /** When this changes, card fades in again (coaching refresh). */
  animateKey?: string;
}

export function FinanceInsightsCard({ lines, accentColor, animateKey = 'x' }: FinanceInsightsCardProps) {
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
    <Animated.View style={[styles.card, cardShadow, { opacity }]}>
      <View style={styles.header}>
        <MaterialIcons name="psychology" size={22} color={accentColor} />
        <Text style={[styles.title, { color: accentColor }]}>COACHING</Text>
      </View>
      {lines.map((line, i) => (
        <View key={`${animateKey}-${i}`} style={styles.lineRow}>
          <View style={[styles.bullet, { backgroundColor: accentColor }]} />
          <Text style={styles.line}>{line}</Text>
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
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
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 22,
  },
});
