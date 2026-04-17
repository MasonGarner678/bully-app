import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ExerciseLibraryThumbnail } from '@/features/gym/components/ExerciseLibraryThumbnail';
import {
  EXERCISE_LIBRARY,
  EXERCISE_LIBRARY_CATEGORY_LABELS,
  getExerciseLibraryEquipmentOptions,
  getExerciseLibraryMuscleOptions,
  libraryEntryToGymExercise,
  type ExerciseLibraryEntry,
} from '@/features/gym/data/gymExerciseLibrary';
import { useAppearance } from '@/shared/contexts/AppearanceContext';
import { filterExerciseLibrary, formatExerciseFilterLabel, type ExerciseSearchFilters } from '@/features/gym/services/gymExerciseSearch';
import {
  appendExerciseToCustomWorkout,
  focusCustomWorkoutTabFromLibrary,
  getGymBuilderLabel,
} from '@/features/gym/services/gymCustomWorkoutBridge';
import { getCardShadow } from '@/shared/theme/cardElevation';
import { theme } from '@/shared/theme/theme';
import { loadGymWorkspaceState, saveGymWorkspaceState, pushRecentId } from '@/features/gym/services/gymWorkspaceStorage';

const { spacing, borderRadius, typography } = theme;

function Chip({
  label,
  active,
  onPress,
  palette,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  palette: ReturnType<typeof useAppearance>['palette'];
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          borderColor: active ? palette.tabActive : palette.border,
          backgroundColor: active ? `${palette.tabActive}22` : palette.card,
        },
      ]}
    >
      <Text style={[styles.chipLabel, { color: active ? palette.tabActive : palette.textSecondary }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function GymExerciseSearchScreen() {
  const router = useRouter();
  const { palette, isDark } = useAppearance();
  const lift = getCardShadow(isDark);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ExerciseSearchFilters['category']>('all');
  const [muscle, setMuscle] = useState<string | 'all'>('all');
  const [equipment, setEquipment] = useState<string | 'all'>('all');
  const [favoriteExerciseIds, setFavoriteExerciseIds] = useState<string[]>([]);
  const [recentExerciseIds, setRecentExerciseIds] = useState<string[]>([]);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      const workspace = await loadGymWorkspaceState();
      if (cancelled) return;
      setFavoriteExerciseIds(workspace.favoriteExerciseIds);
      setRecentExerciseIds(workspace.recentExerciseIds);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persistExerciseWorkspace = useCallback(
    async (nextFavorites: string[], nextRecents: string[]) => {
      const workspace = await loadGymWorkspaceState();
      await saveGymWorkspaceState({
        ...workspace,
        favoriteExerciseIds: nextFavorites,
        recentExerciseIds: nextRecents,
      });
    },
    []
  );

  const muscleOptions = useMemo(() => getExerciseLibraryMuscleOptions(EXERCISE_LIBRARY), []);
  const equipmentOptions = useMemo(() => getExerciseLibraryEquipmentOptions(EXERCISE_LIBRARY), []);

  const filtered = useMemo(
    () =>
      filterExerciseLibrary(EXERCISE_LIBRARY, {
        query,
        category,
        muscle,
        equipment,
      }),
    [query, category, muscle, equipment]
  );

  const favoriteEntries = useMemo(
    () => favoriteExerciseIds.map((id) => EXERCISE_LIBRARY.find((item) => item.id === id)).filter((item): item is ExerciseLibraryEntry => !!item),
    [favoriteExerciseIds]
  );
  const recentEntries = useMemo(
    () => recentExerciseIds.map((id) => EXERCISE_LIBRARY.find((item) => item.id === id)).filter((item): item is ExerciseLibraryEntry => !!item),
    [recentExerciseIds]
  );

  const confirmAdd = useCallback(
    (entry: ExerciseLibraryEntry) => {
      const gymEx = libraryEntryToGymExercise(entry);
      const result = appendExerciseToCustomWorkout(gymEx);
      if (result == null) {
        Alert.alert(
          'Switch to Home',
          'Open the Home tab in Gym mode, then try adding again.',
          [{ text: 'OK' }]
        );
        return;
      }
      const nextRecents = pushRecentId(recentExerciseIds, entry.id);
      setRecentExerciseIds(nextRecents);
      void persistExerciseWorkspace(favoriteExerciseIds, nextRecents);
      const repLabel = typeof gymEx.reps === 'number' ? String(gymEx.reps) : gymEx.reps;
      Alert.alert(
        `Added to ${getGymBuilderLabel()}`,
        `${entry.name} · ${gymEx.sets}×${repLabel}\n${result.totalExercises} exercise${result.totalExercises === 1 ? '' : 's'} in the builder.`,
        [
          { text: 'Keep browsing', style: 'cancel' },
          {
            text: 'View builder',
            onPress: () => {
              focusCustomWorkoutTabFromLibrary();
              router.back();
            },
          },
        ]
      );
    },
    [favoriteExerciseIds, persistExerciseWorkspace, recentExerciseIds, router]
  );

  const toggleFavoriteExercise = useCallback(
    (entryId: string) => {
      setFavoriteExerciseIds((prev) => {
        const next = prev.includes(entryId) ? prev.filter((id) => id !== entryId) : [entryId, ...prev];
        void persistExerciseWorkspace(next, recentExerciseIds);
        return next;
      });
    },
    [persistExerciseWorkspace, recentExerciseIds]
  );

  const renderItem = useCallback(
    ({ item }: { item: ExerciseLibraryEntry }) => (
      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
          lift,
        ]}
      >
        <ExerciseLibraryThumbnail
          category={item.category}
          name={item.name}
          backgroundColor={palette.card}
          borderColor={palette.borderLight}
        />
        <View style={styles.cardBody}>
          <Text style={[styles.cardTitle, { color: palette.text }]} numberOfLines={2}>
            {item.name}
          </Text>
          <Text style={[styles.cardMeta, { color: palette.textMuted }]} numberOfLines={1}>
            {formatExerciseFilterLabel(item.category)} · {item.muscles.slice(0, 3).map(formatExerciseFilterLabel).join(', ')}
            {item.muscles.length > 3 ? '…' : ''}
          </Text>
          <Text style={[styles.cardDesc, { color: palette.textSecondary }]} numberOfLines={2}>
            {item.description}
          </Text>
          <View style={styles.cardActions}>
            <Text style={[styles.defaultLabel, { color: palette.textSecondary }]}>
              {item.defaultSets}×{typeof item.defaultReps === 'number' ? item.defaultReps : item.defaultReps}
              {item.difficulty ? ` · ${item.difficulty}` : ''}
            </Text>
            <Pressable onPress={() => toggleFavoriteExercise(item.id)} hitSlop={8}>
              <MaterialIcons
                name={favoriteExerciseIds.includes(item.id) ? 'favorite' : 'favorite-border'}
                size={18}
                color={palette.tabActive}
              />
            </Pressable>
            <Pressable
              onPress={() => confirmAdd(item)}
              style={[styles.addBtn, { backgroundColor: palette.tabActive }]}
              hitSlop={8}
            >
              <MaterialIcons name="add" size={18} color={palette.background} />
              <Text style={[styles.addBtnLabel, { color: palette.background }]}>Add</Text>
            </Pressable>
          </View>
        </View>
      </View>
    ),
    [palette, lift, confirmAdd, favoriteExerciseIds, toggleFavoriteExercise]
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <View style={[styles.topBar, { borderBottomColor: palette.border }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <MaterialIcons name="arrow-back" size={22} color={palette.text} />
        </Pressable>
        <Text style={[styles.screenTitle, { color: palette.text }]}>Exercise library</Text>
        <View style={styles.backBtn} />
      </View>

      <View style={[styles.searchWrap, { backgroundColor: palette.card, borderColor: palette.border }]}>
        <MaterialIcons name="search" size={20} color={palette.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search name, muscle, equipment…"
          placeholderTextColor={palette.textMuted}
          style={[styles.searchInput, { color: palette.text }]}
          autoCorrect={false}
          autoCapitalize="none"
        />
        {query.length > 0 ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8}>
            <MaterialIcons name="close" size={18} color={palette.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <Text style={[styles.filterHeading, { color: palette.textMuted }]}>Category</Text>
      {favoriteEntries.length > 0 ? (
        <>
          <Text style={[styles.filterHeading, { color: palette.textMuted }]}>Favorites</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {favoriteEntries.slice(0, 8).map((entry) => (
              <Chip key={`fav-${entry.id}`} label={entry.name} active={false} onPress={() => setQuery(entry.name)} palette={palette} />
            ))}
          </ScrollView>
        </>
      ) : null}
      {recentEntries.length > 0 ? (
        <>
          <Text style={[styles.filterHeading, { color: palette.textMuted }]}>Recent</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {recentEntries.slice(0, 8).map((entry) => (
              <Chip key={`recent-${entry.id}`} label={entry.name} active={false} onPress={() => setQuery(entry.name)} palette={palette} />
            ))}
          </ScrollView>
        </>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {EXERCISE_LIBRARY_CATEGORY_LABELS.map((c) => (
          <Chip
            key={c.id}
            label={c.label}
            active={category === c.id}
            onPress={() => setCategory(c.id)}
            palette={palette}
          />
        ))}
      </ScrollView>

      <Text style={[styles.filterHeading, { color: palette.textMuted }]}>Muscle</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        <Chip label="All" active={muscle === 'all'} onPress={() => setMuscle('all')} palette={palette} />
        {muscleOptions.map((m) => (
          <Chip
            key={m}
            label={formatExerciseFilterLabel(m)}
            active={muscle === m}
            onPress={() => setMuscle(m)}
            palette={palette}
          />
        ))}
      </ScrollView>

      <Text style={[styles.filterHeading, { color: palette.textMuted }]}>Equipment</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        <Chip label="All" active={equipment === 'all'} onPress={() => setEquipment('all')} palette={palette} />
        {equipmentOptions.map((eq) => (
          <Chip
            key={eq}
            label={formatExerciseFilterLabel(eq)}
            active={equipment === eq}
            onPress={() => setEquipment(eq)}
            palette={palette}
          />
        ))}
      </ScrollView>

      <Text style={[styles.countLine, { color: palette.textSecondary }]}>
        {filtered.length} exercise{filtered.length === 1 ? '' : 's'}
      </Text>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text style={[styles.empty, { color: palette.textMuted }]}>
            No matches. Try another search or clear filters.
          </Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  screenTitle: { ...typography.h2, fontSize: 18 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  searchInput: { flex: 1, ...typography.body, paddingVertical: spacing.xs },
  filterHeading: { ...typography.label, marginLeft: spacing.lg, marginTop: spacing.md, marginBottom: spacing.xs },
  chipRow: { flexDirection: 'row', flexWrap: 'nowrap', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  chipLabel: { ...typography.caption, fontWeight: '600' },
  countLine: { ...typography.caption, marginHorizontal: spacing.lg, marginTop: spacing.sm, marginBottom: spacing.xs },
  listContent: { padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },
  card: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    marginBottom: spacing.md,
  },
  cardBody: { flex: 1, minWidth: 0 },
  cardTitle: { ...typography.bodyStrong },
  cardMeta: { ...typography.caption, marginTop: 2 },
  cardDesc: { ...typography.caption, marginTop: spacing.sm, lineHeight: 18 },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  defaultLabel: { ...typography.caption, flex: 1 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  addBtnLabel: { ...typography.caption, fontWeight: '700' },
  empty: { ...typography.body, textAlign: 'center', marginTop: spacing.xl },
});
