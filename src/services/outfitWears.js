import { AppError, unwrap } from '../utils/errors';
import { formatDateKey, isDateKey } from '../utils/calendar';
import { getSupabase } from './supabase';

const PAGE_SIZE = 1000;
const WEAR_COLUMNS = 'user_id,outfit_id,item_id,worn_on,created_at';

export function mapOutfitWearRow(row) {
  return {
    userId: row.user_id,
    outfitId: row.outfit_id,
    itemId: row.item_id,
    wornOn: row.worn_on,
    createdAt: row.created_at,
  };
}

export async function listOutfitWears(userId) {
  const supabase = getSupabase();
  const allRows = [];
  let offset = 0;

  while (true) {
    const result = await supabase
      .from('outfit_wears')
      .select(WEAR_COLUMNS)
      .eq('user_id', userId)
      .order('worn_on', { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);
    const rows = unwrap(result, 'Could not load your wear history.') || [];
    allRows.push(...rows);
    if (rows.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  return allRows.map(mapOutfitWearRow);
}

export async function recordOutfitWear(userId, outfitId, wornOn) {
  if (!isDateKey(wornOn)) {
    throw new AppError('Choose a valid date for this wear record.', { code: 'INVALID_WEAR_DATE' });
  }
  if (wornOn > formatDateKey(new Date())) {
    throw new AppError('An outfit can only be marked worn today or on a past date.', {
      code: 'FUTURE_WEAR_DATE',
    });
  }

  const itemRows = unwrap(
    await getSupabase()
      .from('outfit_items')
      .select('item_id')
      .eq('outfit_id', outfitId)
      .eq('user_id', userId),
    'Could not load the outfit items.',
  ) || [];

  if (itemRows.length === 0) {
    throw new AppError('This outfit has no items to record as worn.', { code: 'EMPTY_OUTFIT' });
  }

  const wearRows = itemRows.map(({ item_id }) => ({
    user_id: userId,
    outfit_id: outfitId,
    item_id,
    worn_on: wornOn,
  }));
  unwrap(
    await getSupabase()
      .from('outfit_wears')
      .upsert(wearRows, {
        onConflict: 'user_id,outfit_id,item_id,worn_on',
        ignoreDuplicates: true,
      }),
    'Could not record this outfit as worn.',
  );

  return { outfitId, wornOn, itemCount: wearRows.length };
}
