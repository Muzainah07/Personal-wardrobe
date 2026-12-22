import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Banner,
  EmptyState,
  LoadingIndicator,
  OutfitCollage,
  ScreenContainer,
  ScreenHeader,
  SecondaryButton,
} from '../components';
import { useAuth } from '../features/auth/AuthContext';
import { useScreenData } from '../hooks/useScreenData';
import { listOutfitPlans, assignOutfitToDate, removeOutfitPlan } from '../services/outfitPlans';
import { listOutfitWears, recordOutfitWear } from '../services/outfitWears';
import { listOutfits } from '../services/outfits';
import { listItems } from '../services/wardrobe';
import { colors, componentRadii, radii, shadows, spacing, textStyles } from '../theme';
import { confirmAction } from '../utils/confirm';
import { addCalendarDays, formatDateKey, getWeekDates, parseDateKey } from '../utils/calendar';
import { toFriendlyError } from '../utils/errors';
import { pluralize } from '../utils/format';

function displayDate(date, options) {
  return new Intl.DateTimeFormat(undefined, options).format(date);
}

function PlanOutfitRow({ outfit, items, planned, disabled, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${outfit.name}${planned ? ', already planned for this date' : ''}`}
      accessibilityState={{ selected: planned, disabled }}
      style={({ pressed }) => [
        styles.outfitOption,
        planned && styles.outfitOptionPlanned,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabledOption,
      ]}
    >
      <OutfitCollage items={items} style={styles.optionCollage} />
      <View style={styles.optionText}>
        <Text numberOfLines={1} style={styles.optionName}>{outfit.name}</Text>
        <Text style={styles.optionMeta}>{pluralize(items.length, 'item')}</Text>
      </View>
      <Ionicons
        name={planned ? 'checkmark-circle' : 'chevron-forward'}
        size={20}
        color={planned ? colors.supportingDark : colors.textMuted}
      />
    </Pressable>
  );
}

export default function OutfitPlannerScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { userId } = useAuth();
  const initialDate = Array.isArray(params.date) ? params.date[0] : params.date;
  const [selectedDate, setSelectedDate] = useState(() =>
    parseDateKey(initialDate) ? initialDate : formatDateKey(new Date()),
  );
  const [showPicker, setShowPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const { data, loading, error, reload } = useScreenData(async () => {
    const [plans, outfits, items, wears] = await Promise.all([
      listOutfitPlans(userId),
      listOutfits(userId),
      listItems(userId),
      listOutfitWears(userId),
    ]);
    return { plans, outfits, items, wears };
  }, [userId]);

  const weekDates = useMemo(() => getWeekDates(parseDateKey(selectedDate)), [selectedDate]);
  const plansByDate = useMemo(
    () => Object.fromEntries((data?.plans || []).map((plan) => [plan.planDate, plan])),
    [data],
  );
  const outfitsById = useMemo(
    () => Object.fromEntries((data?.outfits || []).map((outfit) => [outfit.id, outfit])),
    [data],
  );
  const itemsById = useMemo(
    () => Object.fromEntries((data?.items || []).map((item) => [item.id, item])),
    [data],
  );

  const today = formatDateKey(new Date());
  const selectedPlan = plansByDate[selectedDate];
  const selectedOutfit = selectedPlan ? outfitsById[selectedPlan.outfitId] : null;
  const alreadyMarkedWorn = Boolean(
    selectedOutfit &&
    data?.wears.some((wear) => wear.outfitId === selectedOutfit.id && wear.wornOn === selectedDate),
  );
  const weekStart = weekDates[0];
  const weekEnd = weekDates[6];
  const weekLabel =
    weekStart.getMonth() === weekEnd.getMonth() &&
    weekStart.getFullYear() === weekEnd.getFullYear()
      ? `${displayDate(weekStart, { month: 'short', day: 'numeric' })} – ${displayDate(weekEnd, {
          day: 'numeric',
        })}, ${weekEnd.getFullYear()}`
      : `${displayDate(weekStart, { month: 'short', day: 'numeric' })} – ${displayDate(weekEnd, {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}`;

  const navigateWeek = (offset) => {
    const date = parseDateKey(selectedDate);
    setSelectedDate(formatDateKey(addCalendarDays(date, offset * 7)));
    setShowPicker(false);
    setFeedback(null);
  };

  const savePlan = async (outfitId, planDate, { confirmReplace = true } = {}) => {
    if (busy) return;
    const existing = plansByDate[planDate];
    if (existing?.outfitId === outfitId) {
      setSelectedDate(planDate);
      setShowPicker(false);
      setFeedback('This outfit is already planned for that date.');
      return;
    }
    if (existing && confirmReplace) {
      const ok = await confirmAction({
        title: 'Replace this day’s outfit?',
        message: 'Only one outfit can be planned for each date.',
        confirmText: 'Replace',
      });
      if (!ok) return;
    }

    setBusy(true);
    setActionError(null);
    setFeedback(null);
    try {
      await assignOutfitToDate(userId, outfitId, planDate);
      setSelectedDate(planDate);
      setShowPicker(false);
      setFeedback('Outfit planned for this date.');
      await reload();
    } catch (saveError) {
      setActionError(toFriendlyError(saveError, 'Could not save this outfit plan.'));
    } finally {
      setBusy(false);
    }
  };

  const removePlan = async () => {
    const ok = await confirmAction({
      title: 'Remove this plan?',
      message: 'The saved outfit will stay in your closet.',
      confirmText: 'Remove plan',
      destructive: true,
    });
    if (!ok) return;
    setBusy(true);
    setActionError(null);
    setFeedback(null);
    try {
      await removeOutfitPlan(userId, selectedDate);
      setFeedback('The outfit plan was removed.');
      await reload();
    } catch (removeError) {
      setActionError(toFriendlyError(removeError, 'Could not remove this outfit plan.'));
    } finally {
      setBusy(false);
    }
  };

  const markAsWorn = async () => {
    if (!selectedOutfit || busy || selectedDate > today || alreadyMarkedWorn) return;
    setBusy(true);
    setActionError(null);
    setFeedback(null);
    try {
      await recordOutfitWear(userId, selectedOutfit.id, selectedDate);
      setFeedback('This outfit was marked as worn.');
      await reload();
    } catch (wearError) {
      setActionError(toFriendlyError(wearError, 'Could not record this outfit as worn.'));
    } finally {
      setBusy(false);
    }
  };

  const plans = data?.plans || [];
  const upcomingPlans = plans
    .filter((plan) => plan.planDate >= today)
    .sort((a, b) => a.planDate.localeCompare(b.planDate));
  const historyPlans = plans.filter((plan) => plan.planDate < today);

  if (loading) {
    return (
      <ScreenContainer scrollable contentContainerStyle={styles.content}>
        <ScreenHeader title="Outfit planner" subtitle="Plan your week, one look at a time" />
        <LoadingIndicator message="Loading your outfit plans..." />
      </ScreenContainer>
    );
  }

  if (error && !data) {
    return (
      <ScreenContainer scrollable contentContainerStyle={styles.content}>
        <ScreenHeader title="Outfit planner" subtitle="Plan your week, one look at a time" />
        <EmptyState
          icon="cloud-offline-outline"
          title="Could not load your plans"
          description={error}
          actionLabel="Try again"
          onActionPress={reload}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.content}>
      <ScreenHeader title="Outfit planner" subtitle="Plan your week, one look at a time" />
      <Banner type="error" message={error || actionError} actionLabel={error ? 'Retry' : undefined} onAction={error ? reload : undefined} />
      <Banner type="success" message={feedback} />

      <View style={[styles.calendarCard, shadows.xs]}>
        <View style={styles.weekHeader}>
          <Pressable
            onPress={() => navigateWeek(-1)}
            accessibilityRole="button"
            accessibilityLabel="Previous week"
            hitSlop={8}
            style={styles.weekArrow}
          >
            <Ionicons name="chevron-back" size={20} color={colors.primary} />
          </Pressable>
          <Text style={styles.weekLabel}>{weekLabel}</Text>
          <Pressable
            onPress={() => navigateWeek(1)}
            accessibilityRole="button"
            accessibilityLabel="Next week"
            hitSlop={8}
            style={styles.weekArrow}
          >
            <Ionicons name="chevron-forward" size={20} color={colors.primary} />
          </Pressable>
        </View>

        <View style={styles.daysRow}>
          {weekDates.map((date) => {
            const dateKey = formatDateKey(date);
            const selected = dateKey === selectedDate;
            const hasPlan = Boolean(plansByDate[dateKey]);
            return (
              <Pressable
                key={dateKey}
                onPress={() => {
                  setSelectedDate(dateKey);
                  setShowPicker(false);
                  setActionError(null);
                  setFeedback(null);
                }}
                accessibilityRole="button"
                accessibilityLabel={`${displayDate(date, { weekday: 'long', month: 'long', day: 'numeric' })}${hasPlan ? ', outfit planned' : ''}`}
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.dayButton,
                  selected && styles.dayButtonSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.dayName, selected && styles.dayNameSelected]}>
                  {displayDate(date, { weekday: 'short' }).slice(0, 2)}
                </Text>
                <Text style={[styles.dayNumber, selected && styles.dayNumberSelected]}>
                  {date.getDate()}
                </Text>
                <View style={[styles.dayDot, hasPlan && styles.dayDotPlanned, selected && hasPlan && styles.dayDotSelected]} />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.daySection}>
        <View style={styles.selectedDateHeading}>
          <View style={styles.dateIcon}>
            <Ionicons name="calendar-outline" size={18} color={colors.primary} />
          </View>
          <View style={styles.selectedDateText}>
            <Text style={styles.sectionTitle}>
              {selectedDate === today
                ? 'Today'
                : displayDate(parseDateKey(selectedDate), { weekday: 'long' })}
            </Text>
            <Text style={styles.sectionSubtitle}>
              {displayDate(parseDateKey(selectedDate), { month: 'long', day: 'numeric', year: 'numeric' })}
            </Text>
          </View>
        </View>

        {selectedPlan && selectedOutfit ? (
          <View style={[styles.plannedCard, shadows.xs]}>
            <OutfitCollage
              items={selectedOutfit.itemIds.map((id) => itemsById[id]).filter(Boolean)}
              style={styles.plannedCollage}
            />
            <View style={styles.plannedInfo}>
              <Text style={styles.plannedLabel}>PLANNED OUTFIT</Text>
              <Text numberOfLines={2} style={styles.plannedName}>{selectedOutfit.name}</Text>
              <Text numberOfLines={2} style={styles.plannedPieces}>
                {selectedOutfit.itemIds.map((id) => itemsById[id]?.name).filter(Boolean).join(' · ')}
              </Text>
              <Pressable
                onPress={() => router.push(`/outfit/${selectedOutfit.id}`)}
                accessibilityRole="button"
                style={styles.detailsLink}
              >
                <Text style={styles.detailsLinkText}>View outfit details</Text>
                <Ionicons name="arrow-forward" size={14} color={colors.primary} />
              </Pressable>
            </View>
            <View style={styles.planActions}>
              {selectedDate <= today ? (
                <SecondaryButton
                  title={alreadyMarkedWorn ? 'Marked as worn' : 'Mark as worn'}
                  variant={alreadyMarkedWorn ? 'soft' : 'outlined'}
                  icon={
                    <Ionicons
                      name={alreadyMarkedWorn ? 'checkmark-circle-outline' : 'checkmark-circle'}
                      size={18}
                      color={alreadyMarkedWorn ? colors.onSecondary : colors.primary}
                    />
                  }
                  onPress={markAsWorn}
                  disabled={busy || alreadyMarkedWorn}
                />
              ) : null}
              <SecondaryButton
                title={showPicker ? 'Close outfit list' : 'Change outfit'}
                variant="soft"
                onPress={() => setShowPicker((current) => !current)}
                disabled={busy}
              />
              <SecondaryButton
                title="Remove plan"
                variant="ghost"
                textStyle={styles.destructiveText}
                onPress={removePlan}
                loading={busy}
              />
            </View>
          </View>
        ) : (
          <EmptyState
            icon="calendar-clear-outline"
            title="Nothing planned yet"
            description={
              data?.outfits.length
                ? 'Choose a saved outfit for this day, or create a new look first.'
                : 'Save an outfit from your closet, then come back to plan your week.'
            }
            actionLabel={data?.outfits.length ? 'Choose an outfit' : 'Create an outfit'}
            onActionPress={() =>
              data?.outfits.length
                ? setShowPicker(true)
                : router.push('/outfit/new')
            }
            secondaryActionLabel={data?.outfits.length ? 'Create an outfit' : undefined}
            onSecondaryActionPress={data?.outfits.length ? () => router.push('/outfit/new') : undefined}
            style={styles.emptyDay}
          />
        )}
      </View>

      {showPicker ? (
        <View style={styles.listSection}>
          <View style={styles.pickerHeading}>
            <View>
              <Text style={styles.sectionTitle}>Choose a saved outfit</Text>
              <Text style={styles.sectionSubtitle}>For {displayDate(parseDateKey(selectedDate), { month: 'short', day: 'numeric' })}</Text>
            </View>
            <Pressable onPress={() => setShowPicker(false)} accessibilityRole="button" accessibilityLabel="Close outfit list">
              <Ionicons name="close-circle-outline" size={24} color={colors.textMuted} />
            </Pressable>
          </View>
          {selectedPlan ? (
            <Banner type="info" message="Choosing another outfit will replace the plan for this date." />
          ) : null}
          {data?.outfits.length ? (
            <View style={styles.optionsList}>
              {data.outfits.map((outfit) => (
                <PlanOutfitRow
                  key={outfit.id}
                  outfit={outfit}
                  items={outfit.itemIds.map((id) => itemsById[id]).filter(Boolean)}
                  planned={selectedPlan?.outfitId === outfit.id}
                  disabled={busy || selectedPlan?.outfitId === outfit.id}
                  onPress={() => savePlan(outfit.id, selectedDate)}
                />
              ))}
            </View>
          ) : (
            <EmptyState
              icon="layers-outline"
              title="No saved outfits yet"
              description="Create an outfit first, then assign it to this day."
              actionLabel="Create an outfit"
              onActionPress={() => router.push('/outfit/new')}
              style={styles.emptyPicker}
            />
          )}
        </View>
      ) : null}

      <View style={styles.listSection}>
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Upcoming plans</Text>
          <Text style={styles.sectionSubtitle}>{pluralize(upcomingPlans.length, 'day planned')}</Text>
        </View>
        {upcomingPlans.length ? (
          <View style={styles.planList}>
            {upcomingPlans.map((plan) => {
              const outfit = outfitsById[plan.outfitId];
              return (
                <Pressable
                  key={plan.id}
                  onPress={() => {
                    setSelectedDate(plan.planDate);
                    setShowPicker(false);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`${displayDate(parseDateKey(plan.planDate), { weekday: 'long', month: 'long', day: 'numeric' })}: ${outfit?.name || 'Planned outfit'}`}
                  style={({ pressed }) => [styles.planRow, pressed && styles.pressed]}
                >
                  <View style={styles.planDateBadge}>
                    <Text style={styles.planDateMonth}>
                      {displayDate(parseDateKey(plan.planDate), { month: 'short' }).toUpperCase()}
                    </Text>
                    <Text style={styles.planDateDay}>{parseDateKey(plan.planDate).getDate()}</Text>
                  </View>
                  <View style={styles.planRowText}>
                    <Text numberOfLines={1} style={styles.planRowTitle}>{outfit?.name || 'Outfit'}</Text>
                    <Text style={styles.planRowSubtitle}>
                      {displayDate(parseDateKey(plan.planDate), { weekday: 'long' })}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
              );
            })}
          </View>
        ) : (
          <Text style={styles.listHint}>Your upcoming outfit plans will appear here.</Text>
        )}
      </View>

      <View style={styles.listSection}>
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>Outfit history</Text>
          <Text style={styles.sectionSubtitle}>Past days · {historyPlans.length}</Text>
        </View>
        {historyPlans.length ? (
          <View style={styles.planList}>
            {historyPlans.map((plan) => {
              const outfit = outfitsById[plan.outfitId];
              return (
                <View key={plan.id} style={styles.historyRow}>
                  <View style={[styles.planDateBadge, styles.historyDateBadge]}>
                    <Text style={styles.planDateMonth}>
                      {displayDate(parseDateKey(plan.planDate), { month: 'short' }).toUpperCase()}
                    </Text>
                    <Text style={styles.planDateDay}>{parseDateKey(plan.planDate).getDate()}</Text>
                  </View>
                  <View style={styles.planRowText}>
                    <Text numberOfLines={1} style={styles.planRowTitle}>{outfit?.name || 'Outfit'}</Text>
                    <Text style={styles.planRowSubtitle}>
                      {displayDate(parseDateKey(plan.planDate), { weekday: 'long' })}
                    </Text>
                  </View>
                  {outfit ? (
                    <SecondaryButton
                      title="Reuse today"
                      variant="soft"
                      fullWidth={false}
                      disabled={busy}
                      onPress={() => savePlan(outfit.id, today)}
                    />
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={styles.listHint}>Plans from previous days will be saved here.</Text>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.massive },
  calendarCard: {
    backgroundColor: colors.surface,
    borderRadius: componentRadii.cardLarge,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  weekHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  weekArrow: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryTint,
  },
  weekLabel: { ...textStyles.title, color: colors.primary },
  daysRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.xxs },
  dayButton: {
    flex: 1,
    minWidth: 34,
    minHeight: 76,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
    borderRadius: componentRadii.card,
    backgroundColor: colors.surfaceMuted,
  },
  dayButtonSelected: { backgroundColor: colors.primary },
  dayName: { ...textStyles.caption, color: colors.textSecondary, fontSize: 11 },
  dayNameSelected: { color: colors.onPrimary },
  dayNumber: { ...textStyles.label, color: colors.text },
  dayNumberSelected: { color: colors.onPrimary },
  dayDot: { width: 5, height: 5, borderRadius: radii.pill, backgroundColor: 'transparent' },
  dayDotPlanned: { backgroundColor: colors.accent },
  dayDotSelected: { backgroundColor: colors.onPrimary },
  daySection: { gap: spacing.md },
  selectedDateHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  dateIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedDateText: { flex: 1, gap: spacing.xxs },
  sectionTitle: { ...textStyles.title, color: colors.text },
  sectionSubtitle: { ...textStyles.caption, color: colors.textSecondary },
  plannedCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: componentRadii.cardLarge,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  plannedCollage: { width: 88 },
  plannedInfo: { flex: 1, minWidth: 150, gap: spacing.xs },
  plannedLabel: { ...textStyles.overline, color: colors.supportingDark, fontSize: 10 },
  plannedName: { ...textStyles.title, color: colors.text },
  plannedPieces: { ...textStyles.caption, color: colors.textSecondary },
  detailsLink: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, alignSelf: 'flex-start' },
  detailsLinkText: { ...textStyles.caption, color: colors.primary, fontWeight: '600' },
  planActions: { width: '100%', gap: spacing.xs },
  destructiveText: { color: colors.error },
  emptyDay: {
    backgroundColor: colors.surface,
    borderRadius: componentRadii.cardLarge,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.xl,
  },
  listSection: { gap: spacing.md },
  pickerHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optionsList: { gap: spacing.sm },
  outfitOption: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: componentRadii.card,
    padding: spacing.sm,
  },
  outfitOptionPlanned: { borderColor: colors.supporting, backgroundColor: colors.supportingTint },
  disabledOption: { opacity: 0.8 },
  optionCollage: { width: 58, borderRadius: radii.sm },
  optionText: { flex: 1, gap: spacing.xxs },
  optionName: { ...textStyles.label, color: colors.text },
  optionMeta: { ...textStyles.caption, color: colors.textSecondary },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: spacing.md },
  planList: { gap: spacing.sm },
  planRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: componentRadii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  historyRow: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: componentRadii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  planDateBadge: {
    width: 48,
    height: 48,
    borderRadius: componentRadii.button,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryTint,
  },
  historyDateBadge: { backgroundColor: colors.surfaceMuted },
  planDateMonth: { ...textStyles.overline, color: colors.primary, fontSize: 9 },
  planDateDay: { ...textStyles.label, color: colors.primary },
  planRowText: { flex: 1, gap: spacing.xxs },
  planRowTitle: { ...textStyles.label, color: colors.text },
  planRowSubtitle: { ...textStyles.caption, color: colors.textSecondary },
  listHint: { ...textStyles.bodySmall, color: colors.textSecondary, paddingVertical: spacing.sm },
  emptyPicker: { paddingVertical: spacing.lg },
  pressed: { opacity: 0.85 },
});
