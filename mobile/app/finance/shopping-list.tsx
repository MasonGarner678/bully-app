import React, { useMemo, useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useAppearance } from '@/shared/contexts/AppearanceContext';
import { useFinance } from '@/features/finance/hooks/useFinance';
import { useShoppingList } from '@/features/finance/hooks/useShoppingList';
import { getModeById } from '@/shared/data/modes';
import { theme } from '@/shared/theme/theme';
import { getCardShadow } from '@/shared/theme/cardElevation';
import {
  SHOPPING_CATEGORY_LABELS,
  SHOPPING_CATEGORY_ORDER,
  type ShoppingListItem,
  type ShoppingListCategory,
  type ShoppingNeedKind,
  type ShoppingPriority,
} from '@/features/finance/types/shoppingList';
import { buildShoppingCoach, budgetContextLines, shoppingListTotals } from '@/features/finance/services/shoppingListCoaching';
import { sortShoppingListItems, type ShoppingListSortMode } from '@/features/finance/services/shoppingListSort';
import { shoppingLineEstimate, shoppingLinePurchasedAmount } from '@/features/finance/services/shoppingLineMath';
import { loadShoppingTrip, saveShoppingTrip, type ShoppingTripState } from '@/features/finance/services/shoppingTripStorage';
import { SHOPPING_STAPLES } from '@/features/finance/data/shoppingStaples';

const { spacing, borderRadius, typography } = theme;
const MONEY = getModeById('money');
const ACCENT = MONEY?.secondaryColor ?? MONEY?.color ?? '#22c55e';

function money(n: number): string {
  return n.toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
}

type CatFilter = ShoppingListCategory | 'all';
type NeedFilter = 'all' | ShoppingNeedKind;
type PurchasedFilter = 'all' | 'open' | 'done';
type FavFilter = 'all' | 'favorites';

export default function ShoppingListScreen() {
  const router = useRouter();
  const { palette, isDark } = useAppearance();
  const lift = getCardShadow(isDark);
  const { state: financeState, derived, loading: financeLoading } = useFinance();
  const {
    items,
    loading: listLoading,
    addItem,
    updateItem,
    deleteItem,
    togglePurchased,
    toggleFavorite,
    duplicateOpenItems,
    addStaplePreset,
  } = useShoppingList();

  const [catFilter, setCatFilter] = useState<CatFilter>('all');
  const [needFilter, setNeedFilter] = useState<NeedFilter>('all');
  const [purchasedFilter, setPurchasedFilter] = useState<PurchasedFilter>('all');
  const [favFilter, setFavFilter] = useState<FavFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<ShoppingListSortMode>('priority');

  const [trip, setTrip] = useState<ShoppingTripState>({});
  const [tripTargetStr, setTripTargetStr] = useState('');
  const [tripActualStr, setTripActualStr] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formQty, setFormQty] = useState('1');
  const [formCategory, setFormCategory] = useState<ShoppingListCategory>('groceries');
  const [formNeed, setFormNeed] = useState<ShoppingNeedKind>('need');
  const [formPriority, setFormPriority] = useState<ShoppingPriority>('medium');
  const [formNote, setFormNote] = useState('');
  const [formStore, setFormStore] = useState('');
  const [formActual, setFormActual] = useState('');
  const [formPurchased, setFormPurchased] = useState(false);

  useEffect(() => {
    loadShoppingTrip().then((t) => {
      setTrip(t);
      if (t.targetTotal != null) setTripTargetStr(String(t.targetTotal));
      if (t.actualTotal != null) setTripActualStr(String(t.actualTotal));
    });
  }, []);

  const totals = useMemo(() => shoppingListTotals(items), [items]);
  const purchasedActualSum = useMemo(
    () => items.filter((i) => i.purchased).reduce((s, i) => s + shoppingLinePurchasedAmount(i), 0),
    [items]
  );
  const monthlyBudget = financeState?.budget.monthlyTotal ?? 0;
  const spentMonth = derived?.spentMonth ?? 0;
  const coach = useMemo(
    () => buildShoppingCoach(items, monthlyBudget, spentMonth),
    [items, monthlyBudget, spentMonth]
  );
  const budgetCtx = useMemo(
    () => budgetContextLines(totals.unpurchasedTotal, monthlyBudget, spentMonth),
    [totals.unpurchasedTotal, monthlyBudget, spentMonth]
  );

  const filtered = useMemo(() => {
    let list = items;
    const q = searchQuery.trim().toLowerCase();
    if (q.length > 0) {
      list = list.filter((i) => {
        const blob = `${i.name} ${i.note ?? ''} ${i.storeLabel ?? ''}`.toLowerCase();
        return q.split(/\s+/).every((w) => blob.includes(w));
      });
    }
    if (favFilter === 'favorites') list = list.filter((i) => i.favorite);
    if (catFilter !== 'all') list = list.filter((i) => i.category === catFilter);
    if (needFilter !== 'all') list = list.filter((i) => i.needKind === needFilter);
    if (purchasedFilter === 'open') list = list.filter((i) => !i.purchased);
    if (purchasedFilter === 'done') list = list.filter((i) => i.purchased);
    return sortShoppingListItems(list, sortMode);
  }, [items, catFilter, needFilter, purchasedFilter, sortMode, searchQuery, favFilter]);

  const openNew = useCallback(() => {
    setEditingId(null);
    setFormName('');
    setFormPrice('');
    setFormQty('1');
    setFormCategory('groceries');
    setFormNeed('need');
    setFormPriority('medium');
    setFormNote('');
    setFormStore('');
    setFormActual('');
    setFormPurchased(false);
    setModalOpen(true);
  }, []);

  const openEdit = useCallback((item: ShoppingListItem) => {
    setEditingId(item.id);
    setFormName(item.name);
    setFormPrice(String(item.estimatedPrice));
    setFormQty(String(item.quantity ?? 1));
    setFormCategory(item.category);
    setFormNeed(item.needKind);
    setFormPriority(item.priority);
    setFormNote(item.note ?? '');
    setFormStore(item.storeLabel ?? '');
    setFormActual(item.actualPrice != null ? String(item.actualPrice) : '');
    setFormPurchased(item.purchased);
    setModalOpen(true);
  }, []);

  const onSaveForm = useCallback(async () => {
    const name = formName.trim();
    const price = parseFloat(formPrice.replace(/,/g, ''));
    const qty = Math.max(1, Math.floor(Number(formQty.replace(/,/g, '')) || 1));
    const actualRaw = formActual.trim();
    const actualParsed = actualRaw === '' ? undefined : parseFloat(actualRaw.replace(/,/g, ''));
    if (!name || Number.isNaN(price) || price < 0) return;
    if (actualParsed !== undefined && (Number.isNaN(actualParsed) || actualParsed < 0)) return;
    const store = formStore.trim() || undefined;
    if (editingId) {
      await updateItem(editingId, {
        name,
        estimatedPrice: price,
        quantity: qty,
        category: formCategory,
        needKind: formNeed,
        priority: formPriority,
        note: formNote.trim() || undefined,
        storeLabel: store,
        purchased: formPurchased,
        actualPrice: formPurchased === true ? actualParsed : undefined,
      });
    } else {
      await addItem({
        name,
        estimatedPrice: price,
        quantity: qty,
        category: formCategory,
        needKind: formNeed,
        priority: formPriority,
        note: formNote.trim() || undefined,
        storeLabel: store,
      });
    }
    setModalOpen(false);
  }, [
    formName,
    formPrice,
    formQty,
    formCategory,
    formNeed,
    formPriority,
    formNote,
    formStore,
    formActual,
    formPurchased,
    editingId,
    addItem,
    updateItem,
  ]);

  const persistTrip = useCallback(async () => {
    const next: ShoppingTripState = {};
    const t = parseFloat(tripTargetStr.replace(/,/g, ''));
    const a = parseFloat(tripActualStr.replace(/,/g, ''));
    if (!Number.isNaN(t) && t >= 0) next.targetTotal = t;
    if (!Number.isNaN(a) && a >= 0) next.actualTotal = a;
    await saveShoppingTrip(next);
    setTrip(next);
  }, [tripTargetStr, tripActualStr]);

  const onDeleteEditing = useCallback(() => {
    if (!editingId) return;
    Alert.alert('Remove item?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteItem(editingId);
          setModalOpen(false);
        },
      },
    ]);
  }, [editingId, deleteItem]);

  const coachBorder =
    coach.tone === 'sharp'
      ? '#f87171'
      : coach.tone === 'caution'
        ? '#fbbf24'
        : coach.tone === 'positive'
          ? ACCENT
          : palette.border;

  const loading = financeLoading || listLoading || !financeState || !derived;

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
        <Text style={[styles.loadingText, { color: palette.textMuted }]}>Loading…</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.background }]} edges={['top']}>
      <View style={[styles.header, { borderBottomColor: palette.border }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.headerBtn}>
          <MaterialIcons name="arrow-back" size={22} color={palette.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: palette.text }]}>Shopping list</Text>
        <Pressable onPress={openNew} hitSlop={12} style={styles.headerBtn}>
          <MaterialIcons name="add" size={26} color={ACCENT} />
        </Pressable>
      </View>

      <View style={[styles.searchWrap, { borderColor: palette.border, backgroundColor: palette.card }]}>
        <MaterialIcons name="search" size={20} color={palette.textMuted} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search items, store, notes…"
          placeholderTextColor={palette.textMuted}
          style={[styles.searchInput, { color: palette.text }]}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {searchQuery.length > 0 ? (
          <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
            <MaterialIcons name="close" size={20} color={palette.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        <FlatList
          data={filtered}
          keyExtractor={(i) => i.id}
          ListHeaderComponent={
            <>
              <View style={[styles.summary, { backgroundColor: palette.surface, borderColor: palette.border }, lift]}>
                <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>PLANNED SPEND (NOT PURCHASED)</Text>
                <Text style={[styles.summaryTotal, { color: palette.text }]}>{money(totals.unpurchasedTotal)}</Text>
                <View style={styles.summarySplit}>
                  <View style={styles.summarySplitCol}>
                    <Text style={[styles.splitLabel, { color: palette.textMuted }]}>Needs</Text>
                    <Text style={[styles.splitValue, { color: palette.text }]}>{money(totals.unpurchasedNeed)}</Text>
                  </View>
                  <View style={[styles.splitDivider, { backgroundColor: palette.border }]} />
                  <View style={styles.summarySplitCol}>
                    <Text style={[styles.splitLabel, { color: palette.textMuted }]}>Wants</Text>
                    <Text style={[styles.splitValue, { color: ACCENT }]}>{money(totals.unpurchasedWant)}</Text>
                  </View>
                </View>
                {coach.wantsDominating ? (
                  <View style={[styles.warnBanner, { backgroundColor: `${'#f87171'}18` }]}>
                    <MaterialIcons name="warning-amber" size={18} color="#f87171" />
                    <Text style={[styles.warnText, { color: palette.text }]}>
                      Wants are dominating this list — tighten before checkout.
                    </Text>
                  </View>
                ) : null}
                {monthlyBudget > 0 ? (
                  <View style={styles.budgetLines}>
                    <Text style={[styles.budgetLine, { color: palette.textSecondary }]}>
                      Monthly budget {money(monthlyBudget)}
                      {budgetCtx.pctOfMonth != null
                        ? ` · this list ≈ ${Math.min(999, Math.round(budgetCtx.pctOfMonth))}% of that`
                        : ''}
                    </Text>
                    <Text style={[styles.budgetLine, { color: palette.textSecondary }]}>
                      Spent this month {money(spentMonth)} · remaining {money(derived.remaining)}
                    </Text>
                    {budgetCtx.afterListRemaining != null ? (
                      <Text
                        style={[
                          styles.budgetLineStrong,
                          {
                            color:
                              budgetCtx.afterListRemaining < 0 ? '#f87171' : palette.text,
                          },
                        ]}
                      >
                        If you buy everything still open: ~{money(budgetCtx.afterListRemaining)} left this month
                      </Text>
                    ) : null}
                  </View>
                ) : (
                  <Text style={[styles.budgetHint, { color: palette.textMuted }]}>
                    Set a monthly budget in Goals to see how this list fits.
                  </Text>
                )}
              </View>

              <View style={[styles.coachCard, { borderColor: coachBorder, backgroundColor: palette.card }, lift]}>
                <Text style={[styles.coachHeadline, { color: palette.text }]}>{coach.headline}</Text>
                {coach.detail ? (
                  <Text style={[styles.coachDetail, { color: palette.textSecondary }]}>{coach.detail}</Text>
                ) : null}
              </View>

              <View style={[styles.tripCard, { borderColor: palette.border, backgroundColor: palette.surface }, lift]}>
                <Text style={[styles.tripKicker, { color: ACCENT }]}>TRIP PLAN VS REALITY</Text>
                <Text style={[styles.tripLine, { color: palette.textSecondary }]}>
                  Open estimate {money(totals.unpurchasedTotal)} · Purchased actual {money(purchasedActualSum)}
                </Text>
                <View style={styles.tripInputs}>
                  <View style={styles.tripField}>
                    <Text style={[styles.fieldMini, { color: palette.textMuted }]}>Target ($)</Text>
                    <TextInput
                      value={tripTargetStr}
                      onChangeText={setTripTargetStr}
                      keyboardType="decimal-pad"
                      placeholder="e.g. 65"
                      placeholderTextColor={palette.textMuted}
                      style={[styles.tripInput, { color: palette.text, borderColor: palette.border, backgroundColor: palette.card }]}
                    />
                  </View>
                  <View style={styles.tripField}>
                    <Text style={[styles.fieldMini, { color: palette.textMuted }]}>Actual ($)</Text>
                    <TextInput
                      value={tripActualStr}
                      onChangeText={setTripActualStr}
                      keyboardType="decimal-pad"
                      placeholder="Receipt total"
                      placeholderTextColor={palette.textMuted}
                      style={[styles.tripInput, { color: palette.text, borderColor: palette.border, backgroundColor: palette.card }]}
                    />
                  </View>
                </View>
                <Pressable
                  onPress={() => void persistTrip()}
                  style={[styles.tripSave, { backgroundColor: ACCENT }]}
                >
                  <Text style={styles.tripSaveLabel}>Save trip numbers</Text>
                </Pressable>
                {trip.targetTotal != null && totals.unpurchasedTotal > 0 ? (
                  <Text style={[styles.tripHint, { color: totals.unpurchasedTotal <= trip.targetTotal ? ACCENT : '#f87171' }]}>
                    {totals.unpurchasedTotal <= trip.targetTotal
                      ? `~${money(trip.targetTotal - totals.unpurchasedTotal)} headroom vs target (open list)`
                      : `~${money(totals.unpurchasedTotal - trip.targetTotal)} over target on open items`}
                  </Text>
                ) : null}
                {trip.actualTotal != null ? (
                  <Text style={[styles.tripHint, { color: palette.textSecondary }]}>
                    Recorded receipt total {money(trip.actualTotal)}
                    {purchasedActualSum > 0
                      ? ` · line items logged ${money(purchasedActualSum)}`
                      : ''}
                  </Text>
                ) : null}
              </View>

              <Text style={[styles.sectionLabel, { color: ACCENT }]}>QUICK ADD STAPLES</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipScroll}
              >
                {SHOPPING_STAPLES.map((s) => (
                  <Pressable
                    key={s.name}
                    onPress={() => void addStaplePreset(s)}
                    style={[styles.stapleChip, { borderColor: palette.border, backgroundColor: palette.card }]}
                  >
                    <MaterialIcons name="add" size={16} color={ACCENT} />
                    <Text style={[styles.stapleChipText, { color: palette.text }]} numberOfLines={1}>
                      {s.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
                <FilterChip label="All items" active={favFilter === 'all'} onPress={() => setFavFilter('all')} palette={palette} />
                <FilterChip
                  label="Favorites"
                  active={favFilter === 'favorites'}
                  onPress={() => setFavFilter('favorites')}
                  palette={palette}
                />
                <Pressable
                  onPress={() => {
                    void duplicateOpenItems().then((n) => {
                      if (n > 0) {
                        Alert.alert('Duplicated', `${n} open line(s) copied with new ids.`);
                      } else {
                        Alert.alert('Nothing to copy', 'No unpurchased items on the list.');
                      }
                    });
                  }}
                  style={[styles.dupeBtn, { borderColor: palette.border }]}
                >
                  <MaterialIcons name="content-copy" size={16} color={ACCENT} />
                  <Text style={[styles.dupeBtnText, { color: palette.textSecondary }]}>Duplicate open</Text>
                </Pressable>
              </ScrollView>

              <Text style={[styles.sectionLabel, { color: ACCENT }]}>FILTERS & SORT</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
                <FilterChip label="All cats" active={catFilter === 'all'} onPress={() => setCatFilter('all')} palette={palette} />
                {SHOPPING_CATEGORY_ORDER.map((c) => (
                  <FilterChip
                    key={c}
                    label={SHOPPING_CATEGORY_LABELS[c]}
                    active={catFilter === c}
                    onPress={() => setCatFilter(c)}
                    palette={palette}
                  />
                ))}
              </ScrollView>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
                <FilterChip label="All items" active={needFilter === 'all'} onPress={() => setNeedFilter('all')} palette={palette} />
                <FilterChip label="Needs" active={needFilter === 'need'} onPress={() => setNeedFilter('need')} palette={palette} />
                <FilterChip label="Wants" active={needFilter === 'want'} onPress={() => setNeedFilter('want')} palette={palette} />
                <FilterChip
                  label="Not bought"
                  active={purchasedFilter === 'open'}
                  onPress={() => setPurchasedFilter('open')}
                  palette={palette}
                />
                <FilterChip
                  label="Purchased"
                  active={purchasedFilter === 'done'}
                  onPress={() => setPurchasedFilter('done')}
                  palette={palette}
                />
                <FilterChip
                  label="All status"
                  active={purchasedFilter === 'all'}
                  onPress={() => setPurchasedFilter('all')}
                  palette={palette}
                />
              </ScrollView>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
                {(
                  [
                    ['priority', 'Priority'],
                    ['recent', 'Recent'],
                    ['name', 'Name'],
                    ['price', 'Line $'],
                    ['category', 'Category'],
                  ] as const
                ).map(([id, label]) => (
                  <FilterChip
                    key={id}
                    label={label}
                    active={sortMode === id}
                    onPress={() => setSortMode(id)}
                    palette={palette}
                  />
                ))}
              </ScrollView>

              <Text style={[styles.sectionLabel, { color: ACCENT, marginTop: spacing.md }]}>ITEMS</Text>
              {filtered.length === 0 ? (
                <Text style={[styles.empty, { color: palette.textSecondary }]}>
                  No items match filters. Clear filters or add something.
                </Text>
              ) : null}
            </>
          }
          renderItem={({ item }) => (
            <ShoppingRow
              item={item}
              palette={palette}
              accent={ACCENT}
              lift={lift}
              onToggle={() => togglePurchased(item.id)}
              onToggleFavorite={() => void toggleFavorite(item.id)}
              onPress={() => openEdit(item)}
              onLongDelete={() => {
                Alert.alert('Remove item?', item.name, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => deleteItem(item.id) },
                ]);
              }}
            />
          )}
          contentContainerStyle={styles.listPad}
          keyboardShouldPersistTaps="handled"
        />
      </KeyboardAvoidingView>

      <Pressable
        style={[styles.fab, { backgroundColor: ACCENT }, getCardShadow(isDark)]}
        onPress={openNew}
        accessibilityLabel="Add shopping item"
      >
        <MaterialIcons name="add-shopping-cart" size={24} color="#0a0a0b" />
      </Pressable>

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setModalOpen(false)} />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={[styles.modalSheet, { backgroundColor: palette.surfaceElevated, borderColor: palette.border }]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>
                {editingId ? 'Edit item' : 'Add item'}
              </Text>
              <Pressable onPress={() => setModalOpen(false)} hitSlop={12}>
                <MaterialIcons name="close" size={24} color={palette.text} />
              </Pressable>
            </View>
            <ScrollView style={styles.modalScroll} keyboardShouldPersistTaps="handled">
              <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>Name</Text>
              <TextInput
                value={formName}
                onChangeText={setFormName}
                placeholder="e.g. Oat milk"
                placeholderTextColor={palette.textMuted}
                style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.card }]}
              />
              <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>Unit price</Text>
              <TextInput
                value={formPrice}
                onChangeText={setFormPrice}
                placeholder="0"
                keyboardType="decimal-pad"
                placeholderTextColor={palette.textMuted}
                style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.card }]}
              />
              <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>Quantity</Text>
              <TextInput
                value={formQty}
                onChangeText={setFormQty}
                placeholder="1"
                keyboardType="number-pad"
                placeholderTextColor={palette.textMuted}
                style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.card }]}
              />
              <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>Store / trip (optional)</Text>
              <TextInput
                value={formStore}
                onChangeText={setFormStore}
                placeholder="e.g. Costco, weekly run"
                placeholderTextColor={palette.textMuted}
                style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.card }]}
              />
              <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipScroll}>
                {SHOPPING_CATEGORY_ORDER.map((c) => (
                  <FilterChip
                    key={c}
                    label={SHOPPING_CATEGORY_LABELS[c]}
                    active={formCategory === c}
                    onPress={() => setFormCategory(c)}
                    palette={palette}
                  />
                ))}
              </ScrollView>
              <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>Need vs want</Text>
              <View style={styles.rowGap}>
                <FilterChip label="Need" active={formNeed === 'need'} onPress={() => setFormNeed('need')} palette={palette} />
                <FilterChip label="Want" active={formNeed === 'want'} onPress={() => setFormNeed('want')} palette={palette} />
              </View>
              <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>Priority</Text>
              <View style={styles.rowGap}>
                {(['high', 'medium', 'low'] as const).map((p) => (
                  <FilterChip
                    key={p}
                    label={p.charAt(0).toUpperCase() + p.slice(1)}
                    active={formPriority === p}
                    onPress={() => setFormPriority(p)}
                    palette={palette}
                  />
                ))}
              </View>
              {editingId ? (
                <>
                  <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>Status</Text>
                  <Pressable
                    style={styles.purchasedRow}
                    onPress={() => setFormPurchased((v) => !v)}
                  >
                    <MaterialIcons
                      name={formPurchased ? 'check-box' : 'check-box-outline-blank'}
                      size={22}
                      color={formPurchased ? ACCENT : palette.textMuted}
                    />
                    <Text style={{ color: palette.text }}>Purchased</Text>
                  </Pressable>
                  {formPurchased ? (
                    <>
                      <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>Actual line total ($)</Text>
                      <TextInput
                        value={formActual}
                        onChangeText={setFormActual}
                        placeholder="Receipt line / total for this item"
                        keyboardType="decimal-pad"
                        placeholderTextColor={palette.textMuted}
                        style={[
                          styles.input,
                          { color: palette.text, borderColor: palette.border, backgroundColor: palette.card },
                        ]}
                      />
                    </>
                  ) : null}
                </>
              ) : null}
              <Text style={[styles.fieldLabel, { color: palette.textMuted }]}>Note (optional)</Text>
              <TextInput
                value={formNote}
                onChangeText={setFormNote}
                placeholder="Store, size, coupon…"
                placeholderTextColor={palette.textMuted}
                multiline
                style={[
                  styles.input,
                  styles.noteInput,
                  { color: palette.text, borderColor: palette.border, backgroundColor: palette.card },
                ]}
              />
              <Pressable
                style={[styles.saveBtn, { backgroundColor: ACCENT }]}
                onPress={onSaveForm}
              >
                <Text style={styles.saveBtnLabel}>{editingId ? 'Save changes' : 'Add to list'}</Text>
              </Pressable>
              {editingId ? (
                <Pressable style={styles.deleteBtn} onPress={onDeleteEditing}>
                  <Text style={styles.deleteBtnLabel}>Delete item</Text>
                </Pressable>
              ) : null}
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function FilterChip({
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
          borderColor: active ? ACCENT : palette.border,
          backgroundColor: active ? `${ACCENT}22` : palette.card,
        },
      ]}
    >
      <Text style={[styles.chipText, { color: active ? ACCENT : palette.textSecondary }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

function ShoppingRow({
  item,
  palette,
  accent,
  lift,
  onToggle,
  onToggleFavorite,
  onPress,
  onLongDelete,
}: {
  item: ShoppingListItem;
  palette: ReturnType<typeof useAppearance>['palette'];
  accent: string;
  lift: ReturnType<typeof getCardShadow>;
  onToggle: () => void;
  onToggleFavorite: () => void;
  onPress: () => void;
  onLongDelete: () => void;
}) {
  const line = shoppingLineEstimate(item);
  const qty = item.quantity ?? 1;
  return (
    <View
      style={[
        styles.itemCard,
        {
          backgroundColor: palette.card,
          borderColor: palette.border,
          opacity: item.purchased ? 0.55 : 1,
        },
        lift,
      ]}
    >
      <Pressable onPress={onToggle} hitSlop={10} style={styles.checkHit}>
        <MaterialIcons
          name={item.purchased ? 'check-circle' : 'radio-button-unchecked'}
          size={26}
          color={item.purchased ? accent : palette.textMuted}
        />
      </Pressable>
      <Pressable onPress={onToggleFavorite} hitSlop={10} style={styles.starHit}>
        <MaterialIcons
          name={item.favorite ? 'star' : 'star-border'}
          size={22}
          color={item.favorite ? accent : palette.textMuted}
        />
      </Pressable>
      <Pressable
        onPress={onPress}
        onLongPress={onLongDelete}
        style={styles.itemBodyPress}
      >
        <Text style={[styles.itemName, { color: palette.text }]} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={[styles.itemMeta, { color: palette.textSecondary }]}>
          {SHOPPING_CATEGORY_LABELS[item.category]} · {item.needKind === 'need' ? 'Need' : 'Want'} · {item.priority}
          {qty > 1 ? ` · ×${qty}` : ''}
        </Text>
        {item.storeLabel ? (
          <Text style={[styles.itemStore, { color: palette.textMuted }]} numberOfLines={1}>
            {item.storeLabel}
          </Text>
        ) : null}
        {item.note ? (
          <Text style={[styles.itemNote, { color: palette.textMuted }]} numberOfLines={2}>
            {item.note}
          </Text>
        ) : null}
      </Pressable>
      <View style={styles.priceCol}>
        <Text style={[styles.itemPrice, { color: palette.text }]}>{money(line)}</Text>
        {item.purchased && item.actualPrice != null ? (
          <Text style={[styles.itemActual, { color: accent }]}>act {money(item.actualPrice)}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  loadingText: { ...typography.body, textAlign: 'center', marginTop: spacing.xl },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { ...typography.h2, fontSize: 18 },
  summary: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    gap: spacing.sm,
  },
  summaryLabel: { ...typography.label, letterSpacing: 0.8 },
  summaryTotal: { ...typography.hero, fontSize: 32 },
  summarySplit: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs },
  summarySplitCol: { flex: 1, alignItems: 'center' },
  splitDivider: { width: 1, height: 36 },
  splitLabel: { ...typography.caption },
  splitValue: { ...typography.bodyStrong, marginTop: 2 },
  warnBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginTop: spacing.sm,
  },
  warnText: { ...typography.caption, flex: 1 },
  budgetLines: { marginTop: spacing.sm, gap: 4 },
  budgetLine: { ...typography.caption },
  budgetLineStrong: { ...typography.captionStrong, marginTop: 4 },
  budgetHint: { ...typography.caption, marginTop: spacing.sm },
  coachCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
  },
  coachHeadline: { ...typography.bodyStrong, fontSize: 16 },
  coachDetail: { ...typography.caption, marginTop: spacing.sm, lineHeight: 20 },
  sectionLabel: { ...typography.label, marginLeft: spacing.lg, marginTop: spacing.lg, marginBottom: spacing.xs },
  chipScroll: { flexDirection: 'row', flexWrap: 'nowrap', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    maxWidth: 200,
  },
  chipText: { ...typography.captionStrong, fontSize: 12 },
  empty: { ...typography.body, marginHorizontal: spacing.lg, marginBottom: spacing.md },
  listPad: { paddingBottom: 100 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    paddingVertical: 4,
  },
  tripCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    gap: spacing.sm,
  },
  tripKicker: { ...typography.label, letterSpacing: 0.8 },
  tripLine: { ...typography.caption },
  tripInputs: { flexDirection: 'row', gap: spacing.md },
  tripField: { flex: 1 },
  fieldMini: { ...typography.caption, marginBottom: 4 },
  tripInput: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    ...typography.body,
  },
  tripSave: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
  },
  tripSaveLabel: { ...typography.captionStrong, color: '#0a0a0b' },
  tripHint: { ...typography.caption, marginTop: 4 },
  stapleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    maxWidth: 200,
  },
  stapleChipText: { ...typography.captionStrong, fontSize: 12, flexShrink: 1 },
  dupeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  dupeBtnText: { ...typography.captionStrong, fontSize: 12 },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  checkHit: { paddingTop: 2 },
  starHit: { paddingTop: 2 },
  itemBodyPress: { flex: 1, minWidth: 0 },
  itemName: { ...typography.bodyStrong },
  itemMeta: { ...typography.caption, marginTop: 4 },
  itemStore: { ...typography.caption, marginTop: 2, fontStyle: 'italic' },
  itemNote: { ...typography.caption, marginTop: 6, fontStyle: 'italic' },
  priceCol: { alignItems: 'flex-end', minWidth: 72 },
  itemPrice: { ...typography.bodyStrong },
  itemActual: { ...typography.caption, marginTop: 2, fontVariant: ['tabular-nums'] },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '88%',
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    borderWidth: 1,
    paddingBottom: spacing.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  modalTitle: { ...typography.h2, fontSize: 18 },
  modalScroll: { paddingHorizontal: spacing.lg },
  fieldLabel: { ...typography.label, marginTop: spacing.md, marginBottom: spacing.xs },
  input: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typography.body,
  },
  noteInput: { minHeight: 72, textAlignVertical: 'top' },
  rowGap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  purchasedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  saveBtn: {
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  saveBtnLabel: { ...typography.bodyStrong, color: '#0a0a0b' },
  deleteBtn: { marginTop: spacing.md, padding: spacing.md, alignItems: 'center' },
  deleteBtnLabel: { ...typography.body, color: '#f87171' },
});
