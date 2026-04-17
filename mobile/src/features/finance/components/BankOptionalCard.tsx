import { View, Text, StyleSheet, Pressable } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { theme } from '@/shared/theme/theme';
import type { AppearancePalette } from '@/shared/theme/appearancePalette';
import { darkPalette } from '@/shared/theme/appearancePalette';
import { ModeAccentCard } from '@/features/dashboard/components/ModeAccentCard';
import type { BankIntegrationState } from '@/shared/services/bank';

const { spacing, borderRadius, typography } = theme;

interface BankOptionalCardProps {
  accentColor: string;
  palette?: AppearancePalette;
  isDark?: boolean;
  state: BankIntegrationState | null;
  onConnect: () => Promise<unknown>;
  onSync: () => Promise<unknown>;
  onDisconnect: () => Promise<unknown>;
}

/**
 * Finance Mode bank integration surface.
 * Free baseline includes connect/sync; Plus can unlock additive intelligence later.
 */
export function BankOptionalCard({
  accentColor,
  palette: paletteProp,
  isDark: isDarkProp,
  state,
  onConnect,
  onSync,
  onDisconnect,
}: BankOptionalCardProps) {
  const palette = paletteProp ?? darkPalette;
  const isDark = isDarkProp ?? true;
  const linked = state?.connection.isLinked ?? false;
  const connectionStatus = state?.connection.status ?? 'disconnected';
  const syncStatus = state?.sync.status ?? 'idle';
  const hasError = connectionStatus === 'error' || syncStatus === 'error';
  const errorText = state?.connection.lastError ?? state?.sync.lastError ?? null;
  const lastSyncedAt = state?.sync.lastSyncedAt ? new Date(state.sync.lastSyncedAt).toLocaleString() : 'Never';
  const txCount = state?.transactions.length ?? 0;
  const isBusy = connectionStatus === 'connecting' || syncStatus === 'syncing';

  return (
    <ModeAccentCard palette={palette} accentColor={accentColor} isDark={isDark}>
      <View
        style={[
          styles.pad,
          { borderWidth: 1, borderStyle: 'dashed', borderColor: hasError ? '#ff6b6b' : palette.borderLight },
        ]}
      >
        <View style={styles.row}>
          <View style={[styles.icon, { backgroundColor: `${accentColor}18` }]}>
            <MaterialIcons name="account-balance" size={22} color={accentColor} />
          </View>
          <View style={styles.text}>
            <View style={styles.titleRow}>
              <Text style={[styles.title, { color: palette.text }]}>Connect your bank</Text>
            </View>
            <Text style={[styles.body, { color: palette.textSecondary }]}>
              {linked
                ? `${state?.connection.institutionName ?? 'Bank account'} linked. ${txCount} synced transactions.`
                : 'Connect in Finance mode to auto-sync transactions. Free baseline is enabled.'}
            </Text>
            <Text style={[styles.meta, { color: palette.textMuted }]}>Last sync: {lastSyncedAt}</Text>
            {hasError && errorText ? (
              <Text style={styles.errorText} numberOfLines={2}>
                {errorText}
              </Text>
            ) : null}
            <View style={styles.actionsRow}>
              {!linked ? (
                <Pressable
                  onPress={() => void onConnect()}
                  style={({ pressed }) => [styles.actionBtn, { borderColor: accentColor }, pressed && styles.pressed]}
                  disabled={isBusy}
                >
                  <Text style={[styles.actionText, { color: accentColor }]}>
                    {connectionStatus === 'connecting' ? 'Connecting...' : 'Connect'}
                  </Text>
                </Pressable>
              ) : (
                <>
                  <Pressable
                    onPress={() => void onSync()}
                    style={({ pressed }) => [styles.actionBtn, { borderColor: accentColor }, pressed && styles.pressed]}
                    disabled={isBusy}
                  >
                    <Text style={[styles.actionText, { color: accentColor }]}>
                      {syncStatus === 'syncing' ? 'Syncing...' : 'Sync now'}
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => void onDisconnect()} style={({ pressed }) => [styles.linkLike, pressed && styles.pressed]}>
                    <Text style={[styles.linkLikeText, { color: palette.textSecondary }]}>Disconnect</Text>
                  </Pressable>
                </>
              )}
            </View>
          </View>
        </View>
      </View>
    </ModeAccentCard>
  );
}

const styles = StyleSheet.create({
  pad: { padding: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  icon: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.xs },
  title: { ...typography.bodyStrong },
  body: { ...typography.caption, lineHeight: 20 },
  meta: { ...typography.caption, marginTop: spacing.xs },
  errorText: { ...typography.caption, color: '#ff6b6b', marginTop: spacing.xs },
  actionsRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md, alignItems: 'center' },
  actionBtn: {
    borderWidth: 1,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  actionText: { ...typography.captionStrong },
  linkLike: { paddingVertical: spacing.xs, paddingHorizontal: spacing.xs },
  linkLikeText: { ...typography.caption },
  pressed: { opacity: 0.84 },
});
