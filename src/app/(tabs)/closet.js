import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState, LoadingIndicator, ScreenContainer, WardrobeItemCard, Banner } from '../../components';
import { useAuth } from '../../features/auth/AuthContext';
import { FilterBar } from '../../features/wardrobe/FilterBar';
import { useScreenData } from '../../hooks/useScreenData';
import { listItems } from '../../services/wardrobe';
import { colors, componentRadii, spacing, textStyles } from '../../theme';
import { getColorHex } from '../../constants/colors';
import {
  EMPTY_FILTERS,
  applyItemFilters,
  availableColors,
  countByCategory,
  hasActiveFilters,
} from '../../utils/itemFilters';
import { pluralize } from '../../utils/format';

export default function MyClosetScreen() {
  const router = useRouter();
  const { userId, preferences } = useAuth();
  const { width } = useWindowDimensions();
  const columns = width >= 720 ? 3 : 2;
  const defaultSort = preferences?.default_sort || 'newest';

  const { data, loading, refreshing, error, reload } = useScreenData(() => listItems(userId), [userId]);
  const [filters, setFilters] = useState({ ...EMPTY_FILTERS, sort: defaultSort });

  // follow a changed default sort from the Preferences screen (only if the user has not picked another)
  useEffect(() => {
    setFilters((current) => ({ ...current, sort: defaultSort }));
  }, [defaultSort]);

  const items = data || [];
  const visible = useMemo(() => applyItemFilters(items, filters), [items, filters]);
  const categoryCounts = useMemo(() => countByCategory(items), [items]);
  const colorOptions = useMemo(() => availableColors(items), [items]);
  const canClear = hasActiveFilters(filters, defaultSort);
  const clearFilters = () => setFilters({ ...EMPTY_FILTERS, sort: defaultSort });

  const activeCount = items.filter((item) => !item.isArchived).length;

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <View style={styles.titleBlock}>
          <Text style={styles.title}>My Closet</Text>
          <Text style={styles.subtitle}>Pieces you own, ready to style.</Text>
        </View>
        <View style={styles.countPill}>
          <Ionicons name="shirt-outline" size={16} color={colors.primary} />
          <Text style={styles.countText}>{data ? activeCount : '—'}</Text>
        </View>
      </View>
      <Banner type="error" message={data ? error : null} actionLabel="Retry" onAction={reload} />
      <FilterBar
        filters={filters}
        onChange={setFilters}
        categoryCounts={categoryCounts}
        colorOptions={colorOptions}
        canClear={canClear}
        onClear={clearFilters}
      />
    </View>
  );

  let empty = null;
  if (loading) {
    empty = <LoadingIndicator message="Loading your closet..." />;
  } else if (error && !data) {
    empty = (
      <EmptyState
        icon="cloud-offline-outline"
        title="Could not load your closet"
        description={error}
        actionLabel="Try again"
        onActionPress={reload}
      />
    );
  } else if (items.length === 0) {
    empty = (
      <EmptyState
        icon="shirt-outline"
        title="Your closet is empty"
        description="Add your first piece with a photo, a category and a colour."
        actionLabel="Add your first item"
        onActionPress={() => router.push('/(tabs)/add')}
      />
    );
  } else if (visible.length === 0) {
    empty = (
      <EmptyState
        icon="search-outline"
        title={filters.status === 'archived' ? 'Nothing archived' : 'No items match'}
        description={
          filters.status === 'archived'
            ? 'Archived items are kept here, hidden from your closet and outfit ideas.'
            : 'Try a different search or clear the filters.'
        }
        actionLabel={canClear ? 'Clear filters' : undefined}
        onActionPress={canClear ? clearFilters : undefined}
      />
    );
  }

  return (
    <ScreenContainer padded={false}>
      <FlatList
        key={`closet-grid-${columns}`}
        data={loading || (error && !data) ? [] : visible}
        keyExtractor={(item) => item.id}
        numColumns={columns}
        columnWrapperStyle={styles.column}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshing={refreshing}
        onRefresh={reload}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={[styles.cell, columns === 3 && styles.cellThird]}>
            <WardrobeItemCard
              title={item.name}
              category={item.categoryName}
              subtitle={[item.color, item.size].filter(Boolean).join(' · ') || undefined}
              imageSource={item.imageUrl ? { uri: item.imageUrl } : undefined}
              imageError={item.imageError}
              colorHex={getColorHex(item.color)}
              isFavorite={item.isFavorite}
              muted={item.isArchived}
              badgeLabel={item.isArchived ? 'Archived' : undefined}
              onPress={() => router.push(`/item/${item.id}`)}
            />
          </View>
        )}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, paddingBottom: spacing.massive, gap: spacing.md, flexGrow: 1 },
  header: { gap: spacing.md, marginBottom: spacing.sm },
  titleBlock: { gap: spacing.xxs },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  title: { ...textStyles.h1, color: colors.primary },
  subtitle: { ...textStyles.bodySmall, color: colors.textSecondary },
  countPill: {
    minWidth: 54,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primaryTint,
    borderRadius: componentRadii.badge,
    paddingHorizontal: spacing.md,
  },
  countText: { ...textStyles.label, color: colors.primary },
  column: { gap: spacing.md },
  cell: { flex: 1, maxWidth: '50%' },
  cellThird: { maxWidth: '33.333%' },
});
