/**
 * Deep-link safety net for `/modes/:id`.
 *
 * Mode selection is applied on the list screen; this route exists so old links
 * or bookmarks do not hit an unmatched route.
 */
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useStoredPreferences } from '@/features/auth/hooks/useStoredPreferences';
import { getModeById, type ModeId } from '@/shared/data/modes';
import { useTheme } from '@/theme';

export default function ModeDeepLinkScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const theme = useTheme();
  const { setSelectedModeId } = useStoredPreferences();

  useEffect(() => {
    const modeId = typeof id === 'string' ? id : Array.isArray(id) ? id[0] : undefined;
    const mode = modeId ? getModeById(modeId as ModeId) : undefined;

    if (mode) {
      void setSelectedModeId(mode.id).then(() => {
        router.replace('/(tabs)');
      });
      return;
    }

    router.replace('/modes');
  }, [id, router, setSelectedModeId]);

  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.background,
      }}
    >
      <ActivityIndicator color={theme.colors.accent} />
    </View>
  );
}
