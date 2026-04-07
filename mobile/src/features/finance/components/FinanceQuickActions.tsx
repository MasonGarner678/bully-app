import { View, Text, Pressable, StyleSheet } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';

const { colors, spacing, borderRadius, typography, cardShadow } = theme;

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

interface ActionDef {
  key: string;
  label: string;
  icon: IconName;
  onPress: () => void;
}

interface FinanceQuickActionsProps {
  actions: ActionDef[];
  accentColor: string;
}

export function FinanceQuickActions({ actions, accentColor }: FinanceQuickActionsProps) {
  return (
    <View style={styles.row}>
      {actions.map((a) => (
        <Pressable
          key={a.key}
          onPress={a.onPress}
          style={({ pressed }) => [styles.btn, pressed && styles.pressed, cardShadow]}
        >
          <View style={[styles.iconWrap, { backgroundColor: `${accentColor}20` }]}>
            <MaterialIcons name={a.icon} size={22} color={accentColor} />
          </View>
          <Text style={styles.label} numberOfLines={2}>
            {a.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  btn: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  pressed: { opacity: 0.9 },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  label: {
    ...typography.captionStrong,
    color: colors.text,
    textAlign: 'center',
    fontSize: 11,
  },
});
