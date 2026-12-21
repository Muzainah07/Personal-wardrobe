import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Banner,
  CategoryChip,
  EmptyState,
  PrimaryButton,
  SearchBar,
  SecondaryButton,
  TextField,
  WardrobeItemCard,
} from '../../components';
import { CATEGORIES } from '../../constants/categories';
import { getColorHex } from '../../constants/colors';
import { LIMITS } from '../../constants/options';
import { createOutfit, updateOutfit } from '../../services/outfits';
import { colors, spacing, textStyles } from '../../theme';
import { toFriendlyError } from '../../utils/errors';
import { validateOutfit } from '../../validation';
import { useAuth } from '../auth/AuthContext';

const PAGE_SIZE = 40;

/**
 * Create / edit an outfit by picking items from the user's own wardrobe.
 * `items` = every wardrobe item of the signed-in user (including archived ones).
 */
export function OutfitForm({ mode = 'create', outfit = null, items, initialName = '', initialItemIds = [] }) {
  const router = useRouter();
  const { userId } = useAuth();

  const byId = useMemo(() => Object.fromEntries(items.map((item) => [item.id, item])), [items]);
  const startIds = (outfit ? outfit.itemIds : initialItemIds).filter((id) => byId[id]);

  const [name, setName] = useState(outfit?.name || initialName);
  const [notes, setNotes] = useState(outfit?.notes || '');
  const [selectedIds, setSelectedIds] = useState(startIds);
  const [query, setQuery] = useState('');
  const [categorySlug, setCategorySlug] = useState(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  // Archived items can only be picked if they are already part of this outfit.
  const pickable = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (item.isArchived && !selectedSet.has(item.id)) return false;
      if (categorySlug && item.categorySlug !== categorySlug) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, query, categorySlug, selectedSet]);

  const toggle = (id) => {
    setErrors((current) => ({ ...current, items: undefined }));
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((existing) => existing !== id);
      if (current.length >= LIMITS.outfitMaxItems) return current;
      return [...current, id];
    });
  };

  const submit = async () => {
    if (saving) return;
    const result = validateOutfit({ name, notes, itemIds: selectedIds });
    setErrors(result.errors);
    setFormError(null);
    if (!result.valid) return;

    setSaving(true);
    try {
      if (mode === 'edit') {
        await updateOutfit(outfit.id, userId, { name, notes, itemIds: selectedIds });
        router.back();
      } else {
        const id = await createOutfit(userId, { name, notes, itemIds: selectedIds });
        router.replace(`/outfit/${id}`);
      }
    } catch (error) {
      setFormError(toFriendlyError(error, 'Could not save the outfit.'));
      setSaving(false);
    }
  };

  if (items.filter((item) => !item.isArchived).length === 0) {
    return (
      <EmptyState
        icon="shirt-outline"
        title="Add items first"
        description="Outfits are made from pieces in your closet. Add a few items, then come back."
        actionLabel="Add an item"
        onActionPress={() => router.replace('/(tabs)/add')}
      />
    );
  }

  return (
    <View style={styles.form}>
      <Banner type="error" message={formError} />

      <TextField
        label="Outfit name"
        value={name}
        onChangeText={setName}
        error={errors.name}
        placeholder="e.g. Friday casual"
        maxLength={LIMITS.outfitName}
        testID="outfit-name"
      />

      <View style={styles.group}>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Items in this outfit</Text>
          <Text style={styles.count}>
            {selectedIds.length}/{LIMITS.outfitMaxItems}
          </Text>
        </View>
        {selectedIds.length === 0 ? (
          <Text style={styles.hint}>Tap items below to add them (at least {LIMITS.outfitMinItems}).</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.selectedRow}>
            {selectedIds.map((id) => (
              <View key={id} style={styles.selectedCell}>
                <WardrobeItemCard
                  title={byId[id].name}
                  category={byId[id].categoryName}
                  imageSource={byId[id].imageUrl ? { uri: byId[id].imageUrl } : undefined}
                  imageError={byId[id].imageError}
                  colorHex={getColorHex(byId[id].color)}
                  selected
                  onPress={() => toggle(id)}
                />
              </View>
            ))}
          </ScrollView>
        )}
        {errors.items ? <Text style={styles.error}>{errors.items}</Text> : null}
      </View>

      <View style={styles.group}>
        <Text style={styles.label}>Pick from your closet</Text>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search items" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          <CategoryChip label="All" selected={!categorySlug} onPress={() => setCategorySlug(null)} />
          {CATEGORIES.map((category) => (
            <CategoryChip
              key={category.slug}
              label={category.name}
              selected={categorySlug === category.slug}
              onPress={() => setCategorySlug(categorySlug === category.slug ? null : category.slug)}
            />
          ))}
        </ScrollView>

        {pickable.length === 0 ? (
          <Text style={styles.hint}>No items match.</Text>
        ) : (
          <View style={styles.grid}>
            {pickable.slice(0, visibleCount).map((item) => (
              <View key={item.id} style={styles.gridCell}>
                <WardrobeItemCard
                  title={item.name}
                  category={item.categoryName}
                  imageSource={item.imageUrl ? { uri: item.imageUrl } : undefined}
                  imageError={item.imageError}
                  colorHex={getColorHex(item.color)}
                  selected={selectedSet.has(item.id)}
                  isFavorite={item.isFavorite}
                  muted={item.isArchived}
                  badgeLabel={item.isArchived ? 'Archived' : undefined}
                  onPress={() => toggle(item.id)}
                />
              </View>
            ))}
          </View>
        )}
        {pickable.length > visibleCount ? (
          <SecondaryButton
            title={`Show more (${pickable.length - visibleCount})`}
            variant="ghost"
            onPress={() => setVisibleCount((count) => count + PAGE_SIZE)}
          />
        ) : null}
      </View>

      <TextField
        label="Notes (optional)"
        value={notes}
        onChangeText={setNotes}
        error={errors.notes}
        placeholder="Where would you wear this?"
        multiline
        maxLength={LIMITS.outfitNotes}
        showCounter
      />

      <PrimaryButton
        title={mode === 'edit' ? 'Save changes' : 'Save outfit'}
        onPress={submit}
        loading={saving}
        testID="outfit-submit"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.xl },
  group: { gap: spacing.sm },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { ...textStyles.label, color: colors.text },
  count: { ...textStyles.caption, color: colors.textSecondary },
  hint: { ...textStyles.bodySmall, color: colors.textSecondary },
  error: { ...textStyles.caption, color: colors.error },
  chipRow: { gap: spacing.sm, paddingVertical: spacing.xxs, paddingRight: spacing.base },
  selectedRow: { gap: spacing.md, paddingVertical: spacing.xxs },
  selectedCell: { width: 120 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  gridCell: { width: '47.5%' },
});
