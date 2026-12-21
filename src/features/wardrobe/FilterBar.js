import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CategoryChip, SearchBar } from '../../components';
import { CATEGORIES } from '../../constants/categories';
import { SORT_OPTIONS, STATUS_FILTERS } from '../../constants/sorting';
import { colors, spacing, textStyles } from '../../theme';

/** Search box, category / status chips and a collapsible colour + sort section. */
export function FilterBar({ filters, onChange, categoryCounts = {}, colorOptions = [], canClear, onClear }) {
  const [expanded, setExpanded] = useState(false);
  const set = (patch) => onChange({ ...filters, ...patch });
  const extraActive = Boolean(filters.color) || filters.sort !== 'newest';

  return (
    <View style={styles.wrap}>
      <SearchBar
        value={filters.query}
        onChangeText={(query) => set({ query })}
        placeholder="Search your closet"
        testID="closet-search"
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        <CategoryChip label="All" selected={!filters.categorySlug} onPress={() => set({ categorySlug: null })} />
        {CATEGORIES.map((category) => (
          <CategoryChip
            key={category.slug}
            label={category.name}
            count={categoryCounts[category.slug] || 0}
            selected={filters.categorySlug === category.slug}
            onPress={() =>
              set({ categorySlug: filters.categorySlug === category.slug ? null : category.slug })
            }
          />
        ))}
      </ScrollView>

      <View style={styles.statusRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {STATUS_FILTERS.map((status) => (
            <CategoryChip
              key={status.value}
              label={status.label}
              selected={filters.status === status.value}
              onPress={() => set({ status: status.value })}
            />
          ))}
        </ScrollView>
        <Pressable
          onPress={() => setExpanded((value) => !value)}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel="More filters"
          hitSlop={8}
          style={styles.moreButton}
        >
          <Ionicons
            name="options-outline"
            size={20}
            color={extraActive ? colors.accent : colors.primary}
          />
          <Text style={[styles.moreText, extraActive && styles.moreTextActive]}>Filters</Text>
        </Pressable>
      </View>

      {expanded ? (
        <View style={styles.panel}>
          <Text style={styles.panelLabel}>Colour</Text>
          {colorOptions.length === 0 ? (
            <Text style={styles.panelHint}>Add colours to your items to filter by colour.</Text>
          ) : (
            <View style={styles.wrapRow}>
              {colorOptions.map((name) => (
                <CategoryChip
                  key={name}
                  label={name}
                  selected={filters.color?.toLowerCase() === name.toLowerCase()}
                  onPress={() =>
                    set({ color: filters.color?.toLowerCase() === name.toLowerCase() ? null : name })
                  }
                />
              ))}
            </View>
          )}

          <Text style={styles.panelLabel}>Sort by</Text>
          <View style={styles.wrapRow}>
            {SORT_OPTIONS.map((option) => (
              <CategoryChip
                key={option.value}
                label={option.label}
                selected={filters.sort === option.value}
                onPress={() => set({ sort: option.value })}
              />
            ))}
          </View>
        </View>
      ) : null}

      {canClear ? (
        <Pressable onPress={onClear} accessibilityRole="button" hitSlop={8} style={styles.clear} testID="clear-filters">
          <Ionicons name="close-circle-outline" size={16} color={colors.accentDark} />
          <Text style={styles.clearText}>Clear filters</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  chipRow: { gap: spacing.sm, paddingVertical: spacing.xxs, paddingRight: spacing.base },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  moreButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  moreText: { ...textStyles.label, color: colors.primary },
  moreTextActive: { color: colors.accent },
  panel: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: spacing.base,
    gap: spacing.sm,
  },
  panelLabel: { ...textStyles.label, color: colors.text },
  panelHint: { ...textStyles.caption, color: colors.textMuted },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  clear: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, alignSelf: 'flex-start' },
  clearText: { ...textStyles.label, color: colors.accentDark },
});
