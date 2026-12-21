import { unwrap } from '../utils/errors';
import { clean } from '../utils/format';
import { getSupabase } from './supabase';

const OUTFIT_SELECT = '*, outfit_items(item_id, position)';

export function mapOutfitRow(row) {
  const links = Array.isArray(row.outfit_items) ? [...row.outfit_items] : [];
  links.sort((a, b) => a.position - b.position);
  return {
    id: row.id,
    name: row.name,
    notes: row.notes || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    itemIds: links.map((link) => link.item_id),
  };
}

export async function listOutfits(userId) {
  const result = await getSupabase()
    .from('outfits')
    .select(OUTFIT_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  return (unwrap(result, 'Could not load your outfits.') || []).map(mapOutfitRow);
}

export async function getOutfit(outfitId) {
  const result = await getSupabase()
    .from('outfits')
    .select(OUTFIT_SELECT)
    .eq('id', outfitId)
    .maybeSingle();
  const row = unwrap(result, 'Could not load this outfit.');
  return row ? mapOutfitRow(row) : null;
}

function linkRows(outfitId, userId, itemIds) {
  return itemIds.map((itemId, index) => ({
    outfit_id: outfitId,
    item_id: itemId,
    user_id: userId,
    position: index,
  }));
}

/**
 * Creates an outfit and its item links. The database refuses items that belong to
 * another user (composite foreign keys + row level security).
 */
export async function createOutfit(userId, { name, notes, itemIds }) {
  const supabase = getSupabase();
  const created = unwrap(
    await supabase
      .from('outfits')
      .insert({ user_id: userId, name: String(name).trim(), notes: clean(notes) })
      .select('id')
      .single(),
    'Could not save the outfit.',
  );

  try {
    unwrap(
      await supabase.from('outfit_items').insert(linkRows(created.id, userId, itemIds)),
      'Could not add items to the outfit.',
    );
  } catch (error) {
    await supabase.from('outfits').delete().eq('id', created.id); // roll back the empty outfit
    throw error;
  }
  return created.id;
}

/** Updates name / notes and makes the outfit contain exactly `itemIds`, in that order. */
export async function updateOutfit(outfitId, userId, { name, notes, itemIds }) {
  const supabase = getSupabase();
  unwrap(
    await supabase
      .from('outfits')
      .update({ name: String(name).trim(), notes: clean(notes) })
      .eq('id', outfitId)
      .select('id')
      .single(),
    'Could not update the outfit.',
  );

  // Add new items / refresh positions first, then remove the ones that were taken out,
  // so a failure part-way never leaves the outfit empty.
  unwrap(
    await supabase
      .from('outfit_items')
      .upsert(linkRows(outfitId, userId, itemIds), { onConflict: 'outfit_id,item_id' }),
    'Could not update the outfit items.',
  );

  const current =
    unwrap(
      await supabase.from('outfit_items').select('item_id').eq('outfit_id', outfitId),
      'Could not update the outfit items.',
    ) || [];
  const keep = new Set(itemIds);
  const removed = current.map((row) => row.item_id).filter((id) => !keep.has(id));
  if (removed.length > 0) {
    unwrap(
      await supabase.from('outfit_items').delete().eq('outfit_id', outfitId).in('item_id', removed),
      'Could not update the outfit items.',
    );
  }
}

export async function deleteOutfit(outfitId) {
  unwrap(
    await getSupabase().from('outfits').delete().eq('id', outfitId),
    'Could not delete the outfit.',
  );
}
