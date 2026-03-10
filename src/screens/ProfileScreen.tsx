import React, { useState } from 'react';
import { View, Text, StyleSheet, Switch, ScrollView } from 'react-native';
import { Card, Button } from '@/components';
import { colors, spacing, typography } from '@/theme/colors';
import { INSULT_LEVEL_LABELS } from '@/types/userTypes';
import type { InsultLevel } from '@/types/userTypes';
import type { UserProfile } from '@/types/userTypes';

interface ProfileScreenProps {
  user: UserProfile;
  onUpdateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  onSignOut: () => void;
  onBack: () => void;
}

export function ProfileScreen({
  user,
  onUpdateProfile,
  onSignOut,
  onBack,
}: ProfileScreenProps) {
  const [notificationsEnabled, setNotificationsEnabled] = useState(user.notifications_enabled);
  const [insultLevel, setInsultLevel] = useState<InsultLevel>(user.insult_level);

  const handleNotificationsToggle = async (value: boolean) => {
    setNotificationsEnabled(value);
    await onUpdateProfile({ notifications_enabled: value });
  };

  const handleInsultLevel = async (level: InsultLevel) => {
    setInsultLevel(level);
    await onUpdateProfile({ insult_level: level });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Button title="← Back" variant="ghost" onPress={onBack} style={styles.back} />

      <Text style={styles.title}>Profile</Text>
      {user.email ? (
        <Text style={styles.email}>{user.email}</Text>
      ) : user.phone ? (
        <Text style={styles.email}>{user.phone}</Text>
      ) : null}

      <Card style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.label}>Notifications</Text>
          <Switch
            value={notificationsEnabled}
            onValueChange={handleNotificationsToggle}
            trackColor={{ false: colors.border, true: colors.primary + '80' }}
            thumbColor={notificationsEnabled ? colors.primary : colors.surface}
          />
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.label}>Insult intensity</Text>
        <View style={styles.chips}>
          {([1, 2, 3, 4] as InsultLevel[]).map((level) => (
            <Button
              key={level}
              title={INSULT_LEVEL_LABELS[level]}
              onPress={() => handleInsultLevel(level)}
              variant={insultLevel === level ? 'primary' : 'outline'}
              style={styles.chip}
            />
          ))}
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.plusStatus}>
          Bully+: {user.bully_plus_active ? 'Active' : 'Not subscribed'}
        </Text>
      </Card>

      <Button
        title="Sign out"
        variant="outline"
        onPress={onSignOut}
        style={styles.signOut}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  back: { alignSelf: 'flex-start', marginBottom: spacing.md },
  title: { ...typography.title, color: colors.text, marginBottom: spacing.xs },
  email: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.lg },
  card: { marginBottom: spacing.lg },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: { ...typography.subtitle, marginBottom: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { marginRight: spacing.sm, marginBottom: spacing.sm },
  plusStatus: { ...typography.body, color: colors.text },
  signOut: { marginTop: spacing.xl },
});
