import { AppError, unwrap } from '../utils/errors';
import { isDateKey } from '../utils/calendar';
import { getSupabase } from './supabase';

const PLAN_COLUMNS = 'id,user_id,outfit_id,plan_date,created_at,updated_at';

function assertPlanDate(planDate) {
  if (!isDateKey(planDate)) {
    throw new AppError('Choose a valid date for this outfit.', { code: 'INVALID_PLAN_DATE' });
  }
}

export function mapOutfitPlanRow(row) {
  return {
    id: row.id,
    userId: row.user_id,
    outfitId: row.outfit_id,
    planDate: row.plan_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listOutfitPlans(userId, { startDate, endDate } = {}) {
  if (startDate) assertPlanDate(startDate);
  if (endDate) assertPlanDate(endDate);
  if (startDate && endDate && startDate > endDate) {
    throw new AppError('The start date must be before the end date.', { code: 'INVALID_DATE_RANGE' });
  }

  let query = getSupabase()
    .from('outfit_plans')
    .select(PLAN_COLUMNS)
    .eq('user_id', userId);
  if (startDate) query = query.gte('plan_date', startDate);
  if (endDate) query = query.lte('plan_date', endDate);

  const rows = unwrap(
    await query.order('plan_date', { ascending: false }),
    'Could not load your outfit plans.',
  );
  return (rows || []).map(mapOutfitPlanRow);
}

export async function assignOutfitToDate(userId, outfitId, planDate) {
  assertPlanDate(planDate);
  const row = unwrap(
    await getSupabase()
      .from('outfit_plans')
      .upsert(
        { user_id: userId, outfit_id: outfitId, plan_date: planDate },
        { onConflict: 'user_id,plan_date' },
      )
      .select(PLAN_COLUMNS)
      .single(),
    'Could not save this outfit plan.',
  );
  return mapOutfitPlanRow(row);
}

export async function removeOutfitPlan(userId, planDate) {
  assertPlanDate(planDate);
  unwrap(
    await getSupabase()
      .from('outfit_plans')
      .delete()
      .eq('user_id', userId)
      .eq('plan_date', planDate),
    'Could not remove this outfit plan.',
  );
}
