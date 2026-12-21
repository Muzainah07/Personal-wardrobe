import { clean } from '../utils/format';
import { AppError, toFriendlyError, unwrap } from '../utils/errors';
import { attachSignedUrls, removeFiles } from './itemImages';
import { getSupabase } from './supabase';

const ITEM_SELECT =
  '*, category:categories(id, slug, name), item_images(id, storage_path, is_primary)';

/** Converts a database row (with embedded category + images) into the shape the UI uses. */
export function mapItemRow(row) {
  const images = Array.isArray(row.item_images) ? row.item_images : [];
  const primary = images.find((image) => image.is_primary) || images[0] || null;
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    categoryId: row.category_id,
    categorySlug: row.category?.slug ?? null,
    categoryName: row.category?.name ?? '',
    color: row.color || null,
    size: row.size || null,
    description: row.description || null,
    isFavorite: Boolean(row.is_favorite),
    isArchived: Boolean(row.is_archived),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    imageId: primary?.id ?? null,
    imagePath: primary?.storage_path ?? null,
    imageUrl: null,
    imageError: null,
  };
}

/** Builds the database columns from form values. */
export function toItemColumns({ name, categoryId, color, size, description }) {
  return {
    name: String(name).trim(),
    category_id: categoryId,
    color: clean(color),
    size: clean(size),
    description: clean(description),
  };
}

export async function listItems(userId) {
  const result = await getSupabase()
    .from('wardrobe_items')
    .select(ITEM_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1000);
  const rows = unwrap(result, 'Could not load your wardrobe.') || [];
  return attachSignedUrls(rows.map(mapItemRow));
}

export async function getItem(itemId) {
  const result = await getSupabase()
    .from('wardrobe_items')
    .select(ITEM_SELECT)
    .eq('id', itemId)
    .maybeSingle();
  const row = unwrap(result, 'Could not load this item.');
  if (!row) return null;
  const [item] = await attachSignedUrls([mapItemRow(row)]);
  return item;
}

export async function createItem(userId, values) {
  const result = await getSupabase()
    .from('wardrobe_items')
    .insert({ ...toItemColumns(values), user_id: userId })
    .select(ITEM_SELECT)
    .single();
  return mapItemRow(unwrap(result, 'Could not save the item.'));
}

export async function updateItem(itemId, values) {
  const result = await getSupabase()
    .from('wardrobe_items')
    .update(toItemColumns(values))
    .eq('id', itemId)
    .select(ITEM_SELECT)
    .single();
  return mapItemRow(unwrap(result, 'Could not update the item.'));
}

async function updateFlag(itemId, column, value, fallback) {
  const result = await getSupabase()
    .from('wardrobe_items')
    .update({ [column]: value })
    .eq('id', itemId)
    .select('id')
    .single();
  unwrap(result, fallback);
}

export function setFavorite(itemId, isFavorite) {
  return updateFlag(itemId, 'is_favorite', Boolean(isFavorite), 'Could not update favourite.');
}

export function setArchived(itemId, isArchived) {
  return updateFlag(itemId, 'is_archived', Boolean(isArchived), 'Could not update the item.');
}

/** Deletes the item (images + outfit links cascade in the database) and its image files. */
export async function deleteItem(itemId) {
  const supabase = getSupabase();
  const images =
    unwrap(
      await supabase.from('item_images').select('storage_path').eq('item_id', itemId),
      'Could not delete the item.',
    ) || [];

  await removeFiles(images.map((image) => image.storage_path));
  try {
    unwrap(
      await supabase.from('wardrobe_items').delete().eq('id', itemId),
      'Could not delete the item.',
    );
  } catch (error) {
    if (images.length > 0) {
      throw new AppError(
        `The photo was removed, but the item could not be deleted. ${toFriendlyError(error, 'Please try again.')}`,
        { cause: error, code: 'ITEM_DELETE_AFTER_PHOTO_REMOVAL_FAILED' },
      );
    }
    throw error;
  }
}
