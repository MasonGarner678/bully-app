import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Card, Button } from '@/components';
import { colors, spacing, typography } from '@/theme/colors';
import { PRICING } from '@/services/stripeService';

interface SubscriptionScreenProps {
  isPlus: boolean;
  onSubscribe: (plan: 'monthly' | 'yearly') => Promise<void>;
  onBack: () => void;
}

export function SubscriptionScreen({
  isPlus,
  onSubscribe,
  onBack,
}: SubscriptionScreenProps) {
  if (isPlus) {
    return (
      <View style={styles.container}>
        <Button title="← Back" variant="ghost" onPress={onBack} style={styles.back} />
        <Text style={styles.title}>Bully+</Text>
        <Card>
          <Text style={styles.active}>You're a Bully+ member. Thanks for the support.</Text>
        </Card>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Button title="← Back" variant="ghost" onPress={onBack} style={styles.back} />
      <Text style={styles.title}>Bully+</Text>
      <Text style={styles.subtitle}>
        7-day free trial. Streak saves, more insults, budgeting customization.
      </Text>

      <Card style={styles.planCard}>
        <Text style={styles.planName}>Monthly</Text>
        <Text style={styles.planPrice}>${PRICING.monthly.amount}/mo</Text>
        <Button
          title="Start 7-day free trial"
          onPress={() => onSubscribe('monthly')}
          style={styles.planButton}
        />
      </Card>

      <Card style={styles.planCard}>
        <Text style={styles.planName}>Yearly</Text>
        <Text style={styles.planPrice}>${PRICING.yearly.amount}/year</Text>
        <Text style={styles.planSave}>Save vs monthly</Text>
        <Button
          title="Start 7-day free trial"
          onPress={() => onSubscribe('yearly')}
          variant="secondary"
          style={styles.planButton}
        />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg,
  },
  back: { alignSelf: 'flex-start', marginBottom: spacing.md },
  title: { ...typography.title, color: colors.text, marginBottom: spacing.xs },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  planCard: { marginBottom: spacing.lg },
  planName: { ...typography.subtitle, marginBottom: spacing.xs },
  planPrice: { fontSize: 24, fontWeight: '700', color: colors.primary, marginBottom: spacing.sm },
  planSave: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.md },
  planButton: { marginTop: spacing.sm },
  active: { ...typography.body, color: colors.success },
});
