import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Banner,
  LoadingIndicator,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
  StatTile,
} from '../../components';
import { getColorHex } from '../../constants/colors';
import { useAuth } from '../../features/auth/AuthContext';
import { useScreenData } from '../../hooks/useScreenData';
import { listOutfitPlans } from '../../services/outfitPlans';
import { listOutfitWears } from '../../services/outfitWears';
import { listOutfits } from '../../services/outfits';
import { listItems } from '../../services/wardrobe';
import { colors, componentRadii, radii, shadows, spacing, textStyles } from '../../theme';
import { confirmAction } from '../../utils/confirm';
import { toFriendlyError } from '../../utils/errors';
import { pluralize } from '../../utils/format';
import { buildWardrobeAnalytics } from '../../utils/wardrobeAnalytics';

function initialsOf(name, email) {
  const source = (name || email || '?').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2);
  return letters.toUpperCase();
}

function UsageRow({ label, detail, count, onPress }) {
  const content = (
    <>
      <View style={styles.usageText}>
        <Text numberOfLines={1} style={styles.usageName}>{label}</Text>
        {detail ? <Text numberOfLines={1} style={styles.usageDetail}>{detail}</Text> : null}
      </View>
      <Text style={styles.usageCount}>{count}</Text>
      {onPress ? <Ionicons name="chevron-forward" size={16} color={colors.textMuted} /> : null}
    </>
  );

  if (!onPress) return <View style={styles.usageRow}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${count}`}
      style={({ pressed }) => [styles.usageRow, pressed && styles.rowPressed]}
    >
      {content}
    </Pressable>
  );
}

function PreferenceTag({ children, color }) {
  return (
    <View style={styles.preferenceTag}>
      {color ? (
        <View
          style={[styles.preferenceDot, { backgroundColor: getColorHex(color) || colors.secondary }]}
        />
      ) : null}
      <Text style={styles.preferenceTagText}>{children}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const { user, userId, profile, preferences, signOut } = useAuth();
  const [error, setError] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const {
    data: wardrobeData,
    loading: wardrobeLoading,
    error: wardrobeError,
    reload: reloadWardrobe,
  } = useScreenData(async () => {
    const [items, outfits, plans, wears] = await Promise.all([
      listItems(userId),
      listOutfits(userId),
      listOutfitPlans(userId),
      listOutfitWears(userId),
    ]);
    return { items, outfits, plans, wears };
  }, [userId]);

  const name = profile?.display_name || '';
  const styleTags = preferences?.style_tags || [];
  const favoriteColors = preferences?.favorite_colors || [];
  const analytics = wardrobeData ? buildWardrobeAnalytics(wardrobeData) : null;
  const largestCategory = analytics
    ? Math.max(1, ...analytics.categoryCounts.map((category) => category.count))
    : 1;

  const rows = [
    { icon: 'person-outline', label: 'Edit profile', value: name || 'Add your name', onPress: () => router.push('/profile-edit') },
    { icon: 'shirt-outline', label: 'My closet', value: 'Browse your clothing', onPress: () => router.push('/(tabs)/closet') },
    { icon: 'layers-outline', label: 'Saved outfits', value: 'View your outfit collection', onPress: () => router.push('/(tabs)/outfits') },
    { icon: 'calendar-outline', label: 'Outfit planner', value: 'Plan and review your looks', onPress: () => router.push('/planner') },
    { icon: 'sparkles-outline', label: 'Outfit ideas', value: 'Built from your closet', onPress: () => router.push('/recommendations') },
  ];

  const logout = async () => {
    const ok = await confirmAction({
      title: 'Log out?',
      message: 'You will need to log in again to see your wardrobe.',
      confirmText: 'Log out',
    });
    if (!ok) return;
    setSigningOut(true);
    setError(null);
    try {
      await signOut();
    } catch (logoutError) {
      setError(toFriendlyError(logoutError));
      setSigningOut(false);
    }
  };

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
      </View>

      <View style={[styles.profileCard, shadows.sm]}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initialsOf(name, user?.email)}</Text>
        </View>
        <View style={styles.profileMeta}>
          <Text numberOfLines={1} style={styles.profileName}>
            {name || 'Your style, your way'}
          </Text>
          <Text numberOfLines={1} style={styles.profileCaption}>{user?.email}</Text>
        </View>
        <Ionicons name="sparkles" size={20} color={colors.accent} />
      </View>

      {wardrobeError && analytics ? (
        <Banner
          type="error"
          message={wardrobeError}
          actionLabel="Retry"
          onAction={reloadWardrobe}
        />
      ) : null}

      {wardrobeLoading && !analytics ? (
        <LoadingIndicator message="Loading your wardrobe overview..." />
      ) : wardrobeError && !analytics ? (
        <Banner
          type="error"
          message={wardrobeError}
          actionLabel="Retry"
          onAction={reloadWardrobe}
        />
      ) : analytics ? (
        <>
          <View style={styles.section}>
            <SectionHeader
              title="Wardrobe overview"
              subtitle={`${pluralize(analytics.activeItemCount, 'active piece')} · ${pluralize(analytics.archivedItemCount, 'archived piece')}`}
            />
            <View style={styles.statsRow}>
              <StatTile icon="shirt-outline" label="All pieces" value={analytics.totalClothingItems} />
              <StatTile
                icon="layers-outline"
                label="Saved outfits"
                value={analytics.savedOutfitCount}
                tint={colors.secondaryLight}
              />
            </View>
            <View style={styles.statsRow}>
              <StatTile
                icon="calendar-outline"
                label="Planned outfits"
                value={analytics.plannedOutfitCount}
                tint={colors.supportingTint}
              />
              <StatTile
                icon="heart-outline"
                label="Favourites"
                value={analytics.favoriteCount}
                tint={colors.accentSoft}
              />
            </View>
          </View>

          <View style={styles.section}>
            <SectionHeader title="By category" subtitle="Active pieces in your closet" />
            {analytics.activeItemCount === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Your closet is ready for its first piece</Text>
                <Text style={styles.emptyDescription}>Add an item to see your category breakdown.</Text>
                <SecondaryButton
                  title="Add an item"
                  variant="soft"
                  onPress={() => router.push('/(tabs)/add')}
                />
              </View>
            ) : (
              <View style={styles.categoryGrid}>
                {analytics.categoryCounts.map((category) => (
                  <View key={category.slug} style={styles.categoryCard}>
                    <View style={styles.categoryHeading}>
                      <Ionicons name={category.icon} size={16} color={colors.primary} />
                      <Text numberOfLines={1} style={styles.categoryName}>{category.name}</Text>
                      <Text style={styles.categoryCount}>{category.count}</Text>
                    </View>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          { width: `${(category.count / largestCategory) * 100}%` },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>

          <View style={styles.section}>
            <SectionHeader title="Wear insights" subtitle="Only outfits you explicitly marked as worn are counted" />
            {!analytics.hasWearData ? (
              <View style={styles.emptyCard}>
                <View style={styles.insightIcon}>
                  <Ionicons name="analytics-outline" size={20} color={colors.primary} />
                </View>
                <Text style={styles.emptyTitle}>Wear insights will appear here</Text>
                <Text style={styles.emptyDescription}>
                  Planned outfits are not counted as worn. Mark a look as worn in the planner to
                  start building accurate wear history.
                </Text>
                <SecondaryButton
                  title="Open outfit planner"
                  variant="soft"
                  onPress={() => router.push('/planner')}
                />
              </View>
            ) : (
              <>
                <Text style={styles.insightNote}>
                  Based on {pluralize(analytics.wearEventCount, 'outfit wear')} recorded in the app.
                  Earlier wear history is not inferred.
                </Text>

                <View style={styles.insightCard}>
                  <Text style={styles.insightTitle}>Most worn pieces</Text>
                  {analytics.mostWornItems.map((item) => (
                    <UsageRow
                      key={item.id}
                      label={item.name}
                      detail={item.categoryName}
                      count={pluralize(item.wearCount, 'wear')}
                      onPress={() => router.push(`/item/${item.id}`)}
                    />
                  ))}
                </View>

                <View style={styles.insightCard}>
                  <Text style={styles.insightTitle}>Least logged wears</Text>
                  {analytics.leastWornItems.map((item) => (
                    <UsageRow
                      key={item.id}
                      label={item.name}
                      detail={item.categoryName}
                      count={pluralize(item.wearCount, 'wear')}
                      onPress={() => router.push(`/item/${item.id}`)}
                    />
                  ))}
                </View>

                {analytics.mostWornColors.length ? (
                  <View style={styles.insightCard}>
                    <Text style={styles.insightTitle}>Most worn colours</Text>
                    <View style={styles.preferenceTags}>
                      {analytics.mostWornColors.map(({ color, count }) => (
                        <PreferenceTag key={color} color={color}>
                          {color} · {count}
                        </PreferenceTag>
                      ))}
                    </View>
                  </View>
                ) : null}

                {analytics.mostWornOutfits.length ? (
                  <View style={styles.insightCard}>
                    <Text style={styles.insightTitle}>Most worn outfit combinations</Text>
                    {analytics.mostWornOutfits.map(({ outfit, wearCount }) => (
                      <UsageRow
                        key={outfit.id}
                        label={outfit.name}
                        count={pluralize(wearCount, 'wear')}
                        onPress={() => router.push(`/outfit/${outfit.id}`)}
                      />
                    ))}
                  </View>
                ) : null}

                <View style={styles.insightCard}>
                  <Text style={styles.insightTitle}>Not logged in the last 30 days</Text>
                  <Text style={styles.insightNote}>
                    This means there is no recent wear entry in the app, not that the item was
                    definitely never worn.
                  </Text>
                  {analytics.notLoggedRecently.slice(0, 5).map((item) => (
                    <UsageRow
                      key={item.id}
                      label={item.name}
                      detail={item.categoryName}
                      count={item.lastWornOn || 'No wear log'}
                      onPress={() => router.push(`/item/${item.id}`)}
                    />
                  ))}
                  {analytics.notLoggedRecently.length > 5 ? (
                    <Text style={styles.moreHint}>
                      And {analytics.notLoggedRecently.length - 5} more pieces without a recent log.
                    </Text>
                  ) : null}
                </View>
              </>
            )}
          </View>
        </>
      ) : null}

      <View style={styles.section}>
        <SectionHeader
          title="Your style"
          subtitle="Preferences used to personalize outfit ideas"
          actionLabel="Edit"
          onActionPress={() => router.push('/preferences')}
        />
        <View style={styles.preferenceCard}>
          <Text style={styles.preferenceLabel}>Style tags</Text>
          {styleTags.length ? (
            <View style={styles.preferenceTags}>
              {styleTags.map((tag) => <PreferenceTag key={tag}>{tag}</PreferenceTag>)}
            </View>
          ) : (
            <Text style={styles.preferenceEmpty}>No style tags saved yet.</Text>
          )}
          <Text style={styles.preferenceLabel}>Favourite colours</Text>
          {favoriteColors.length ? (
            <View style={styles.preferenceTags}>
              {favoriteColors.map((color) => (
                <PreferenceTag key={color} color={color}>{color}</PreferenceTag>
              ))}
            </View>
          ) : (
            <Text style={styles.preferenceEmpty}>No favourite colours saved yet.</Text>
          )}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title="Account & shortcuts" />
        <View style={[styles.listCard, shadows.xs]}>
          {rows.map((row, index) => (
            <Pressable
              key={row.label}
              onPress={row.onPress}
              accessibilityRole="button"
              accessibilityLabel={row.label}
              style={({ pressed }) => [
                styles.row,
                index < rows.length - 1 && styles.rowBorder,
                pressed && styles.rowPressed,
              ]}
            >
              <View style={styles.rowLeft}>
                <Ionicons name={row.icon} size={20} color={colors.primary} />
                <View style={styles.rowText}>
                  <Text style={styles.rowLabel}>{row.label}</Text>
                  <Text numberOfLines={1} style={styles.rowValue}>{row.value}</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.privacy}>
        <Ionicons name="lock-closed-outline" size={18} color={colors.supportingDark} />
        <Text style={styles.privacyText}>
          Your items, photos and outfits are private. Only you can see them.
        </Text>
      </View>

      <Banner type="error" message={error} />

      <SecondaryButton
        title="Log out"
        variant="outlined"
        onPress={logout}
        loading={signingOut}
        icon={<Ionicons name="log-out-outline" size={18} color={colors.primary} />}
        testID="logout"
      />

      <Text style={styles.version}>Personal Wardrobe v{Constants.expoConfig?.version || '1.0.0'}</Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.massive },
  header: { gap: spacing.xxs },
  title: { ...textStyles.h1, color: colors.primary },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: componentRadii.cardLarge,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: radii.pill,
    backgroundColor: colors.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...textStyles.title, color: colors.onSecondary },
  profileMeta: { flex: 1, gap: spacing.xxs },
  profileName: { ...textStyles.title, color: colors.text },
  profileCaption: { ...textStyles.caption, color: colors.textSecondary },
  section: { gap: spacing.md },
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  categoryCard: {
    flex: 1,
    minWidth: '46%',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: componentRadii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  categoryHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  categoryName: { ...textStyles.caption, color: colors.textSecondary, flex: 1 },
  categoryCount: { ...textStyles.label, color: colors.primary },
  barTrack: { height: 5, borderRadius: radii.pill, backgroundColor: colors.primaryTint, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.primary },
  emptyCard: {
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: componentRadii.cardLarge,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.base,
  },
  emptyTitle: { ...textStyles.title, color: colors.text },
  emptyDescription: { ...textStyles.bodySmall, color: colors.textSecondary },
  insightIcon: {
    width: 40,
    height: 40,
    borderRadius: componentRadii.button,
    backgroundColor: colors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightNote: { ...textStyles.caption, color: colors.textSecondary },
  insightCard: {
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: componentRadii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  insightTitle: { ...textStyles.label, color: colors.primary },
  usageRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingVertical: spacing.xs,
  },
  rowPressed: { backgroundColor: colors.surfaceMuted },
  usageText: { flex: 1, gap: spacing.xxs },
  usageName: { ...textStyles.bodySmall, color: colors.text },
  usageDetail: { ...textStyles.caption, color: colors.textMuted },
  usageCount: { ...textStyles.caption, color: colors.textSecondary },
  moreHint: { ...textStyles.caption, color: colors.textMuted },
  preferenceCard: {
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: componentRadii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.base,
  },
  preferenceLabel: { ...textStyles.label, color: colors.textSecondary },
  preferenceTags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  preferenceTag: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primaryTint,
    borderRadius: componentRadii.badge,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  preferenceTagText: { ...textStyles.caption, color: colors.primary },
  preferenceDot: {
    width: 14,
    height: 14,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  preferenceEmpty: { ...textStyles.caption, color: colors.textMuted },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: componentRadii.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  rowPressed: { backgroundColor: colors.surfaceMuted },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, flex: 1 },
  rowText: { flex: 1 },
  rowLabel: { ...textStyles.body, color: colors.text },
  rowValue: { ...textStyles.caption, color: colors.textMuted },
  privacy: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.supportingTint,
    borderRadius: componentRadii.card,
    padding: spacing.md,
  },
  privacyText: { ...textStyles.bodySmall, color: colors.supportingDark, flex: 1 },
  version: { ...textStyles.caption, color: colors.textMuted, textAlign: 'center' },
});
