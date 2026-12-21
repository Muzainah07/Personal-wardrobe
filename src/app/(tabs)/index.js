import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Banner,
  EmptyState,
  LoadingIndicator,
  OutfitCollage,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
  SectionHeader,
  StatTile,
  WardrobeItemCard,
} from '../../components';
import { getColorHex } from '../../constants/colors';
import { useAuth } from '../../features/auth/AuthContext';
import { SuggestionCard } from '../../features/recommendations/SuggestionCard';
import { useSuggestions } from '../../features/recommendations/useSuggestions';
import { useScreenData } from '../../hooks/useScreenData';
import { listOutfits } from '../../services/outfits';
import { listItems } from '../../services/wardrobe';
import { colors, componentRadii, shadows, spacing, textStyles } from '../../theme';
import { buildDashboardStats } from '../../utils/dashboard';
import { pluralize } from '../../utils/format';

function ItemStrip({ items, onOpen }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
      {items.map((item) => (
        <View key={item.id} style={styles.stripCell}>
          <WardrobeItemCard
            title={item.name}
            category={item.categoryName}
            imageSource={item.imageUrl ? { uri: item.imageUrl } : undefined}
            imageError={item.imageError}
            colorHex={getColorHex(item.color)}
            isFavorite={item.isFavorite}
            onPress={() => onOpen(item.id)}
          />
        </View>
      ))}
    </ScrollView>
  );
}

function QuickAction({ icon, label, onPress, tint }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.quickAction, pressed && styles.quickActionPressed]}
    >
      <View style={[styles.quickIcon, { backgroundColor: tint }]}>
        <Ionicons name={icon} size={20} color={colors.primary} />
      </View>
      <Text style={styles.quickLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
    </Pressable>
  );
}

function TodaysLook({ items, outfits }) {
  const router = useRouter();
  const { suggestions, savedMap, savingKey, saveError, save } = useSuggestions({ items, outfits, limit: 1 });
  const suggestion = suggestions[0];

  return (
    <View style={styles.section}>
      <SectionHeader
        title="Today's look"
        subtitle="Rule-based idea from your own closet"
        actionLabel="More ideas"
        onActionPress={() => router.push('/recommendations')}
      />
      <Banner type="error" message={saveError} />
      {suggestion ? (
        <SuggestionCard
          suggestion={suggestion}
          savedOutfitId={savedMap[suggestion.key]}
          saving={savingKey === suggestion.key}
          onSave={save}
          onOpen={(id) => router.push(`/outfit/${id}`)}
          onCustomize={(s) =>
            router.push({ pathname: '/outfit/new', params: { itemIds: s.itemIds.join(','), name: s.name } })
          }
        />
      ) : (
        <View style={styles.card}>
          <EmptyState
            icon="sparkles-outline"
            title="No outfit idea yet"
            description="Add at least one top and one bottom (or a dress plus another piece) to get ideas."
            style={styles.emptyCompact}
          />
        </View>
      )}
    </View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { userId, profile } = useAuth();
  const { data, loading, error, reload } = useScreenData(async () => {
    const [items, outfits] = await Promise.all([listItems(userId), listOutfits(userId)]);
    return { items, outfits };
  }, [userId]);

  const firstName = (profile?.display_name || '').trim().split(' ')[0];
  const greeting = firstName ? `Hi, ${firstName}` : 'Welcome back';

  let body;
  if (loading) {
    body = <LoadingIndicator message="Loading your dashboard..." />;
  } else if (error && !data) {
    body = (
      <EmptyState
        icon="cloud-offline-outline"
        title="Could not load your dashboard"
        description={error}
        actionLabel="Try again"
        onActionPress={reload}
      />
    );
  } else {
    const stats = buildDashboardStats(data.items, data.outfits);
    const byId = Object.fromEntries(data.items.map((item) => [item.id, item]));

    if (stats.totalItems === 0 && stats.archivedItems === 0) {
      body = (
        <View style={styles.heroCard}>
          <Text style={styles.overline}>Get started</Text>
          <Text style={styles.heading}>Build your digital closet</Text>
          <Text style={styles.description}>
            Add your clothes, shoes, bags and accessories. Then create outfits and get ideas made
            from what you own.
          </Text>
          <View style={styles.heroActions}>
            <PrimaryButton title="Add your first item" onPress={() => router.push('/(tabs)/add')} />
          </View>
        </View>
      );
    } else {
      body = (
        <>
          <Banner type="error" message={error} actionLabel="Retry" onAction={reload} />

          <View style={styles.statsRow}>
            <StatTile icon="shirt-outline" label="Items" value={stats.totalItems} />
            <StatTile icon="layers-outline" label="Outfits" value={stats.outfitCount} tint={colors.secondaryLight} />
            <StatTile icon="heart-outline" label="Favourites" value={stats.favoriteCount} tint={colors.accentSoft} />
          </View>

          <View style={styles.section}>
            <SectionHeader title="By category" actionLabel="Open closet" onActionPress={() => router.push('/(tabs)/closet')} />
            <View style={styles.categoryGrid}>
              {stats.categoryCounts.map((category) => (
                <View key={category.slug} style={styles.categoryTile}>
                  <Ionicons name={category.icon} size={20} color={colors.primary} />
                  <Text style={styles.categoryCount}>{category.count}</Text>
                  <Text numberOfLines={1} style={styles.categoryName}>
                    {category.name}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          <TodaysLook items={data.items} outfits={data.outfits} />

          {stats.recentItems.length > 0 ? (
            <View style={styles.section}>
              <SectionHeader title="Recently added" />
              <ItemStrip items={stats.recentItems} onOpen={(id) => router.push(`/item/${id}`)} />
            </View>
          ) : null}

          <View style={styles.section}>
            <SectionHeader title="Favourites" />
            {stats.favoriteItems.length > 0 ? (
              <ItemStrip items={stats.favoriteItems} onOpen={(id) => router.push(`/item/${id}`)} />
            ) : (
              <Text style={styles.hint}>Tap the heart on an item to keep it here.</Text>
            )}
          </View>

          <View style={styles.section}>
            <SectionHeader
              title="Saved outfits"
              actionLabel={data.outfits.length > 0 ? 'See all' : undefined}
              onActionPress={() => router.push('/(tabs)/outfits')}
            />
            {data.outfits.length === 0 ? (
              <View style={styles.card}>
                <EmptyState
                  icon="layers-outline"
                  title="No saved outfits yet"
                  description="Save today's look above or build your own."
                  actionLabel="Create an outfit"
                  onActionPress={() => router.push('/outfit/new')}
                  style={styles.emptyCompact}
                />
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
                {data.outfits.slice(0, 6).map((outfit) => {
                  const outfitItems = outfit.itemIds.map((id) => byId[id]).filter(Boolean);
                  return (
                    <View key={outfit.id} style={styles.outfitCell}>
                      <OutfitCollage items={outfitItems} />
                      <Text numberOfLines={1} style={styles.outfitName}>
                        {outfit.name}
                      </Text>
                      <Text style={styles.outfitMeta}>{pluralize(outfitItems.length, 'item')}</Text>
                      <SecondaryButton
                        title="View"
                        variant="soft"
                        onPress={() => router.push(`/outfit/${outfit.id}`)}
                      />
                    </View>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </>
      );
    }
  }

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.content}>
      <View style={[styles.welcomeCard, shadows.sm]}>
        <View style={styles.welcomeCopy}>
          <Text style={styles.welcomeOverline}>PERSONAL WARDROBE</Text>
          <Text style={styles.welcomeTitle}>{greeting}</Text>
          <Text style={styles.welcomeSubtitle}>A little inspiration for what to wear today.</Text>
        </View>
        <View pointerEvents="none" style={styles.welcomeOrbLarge} />
        <View pointerEvents="none" style={styles.welcomeOrbSmall} />
      </View>
      {body}
      {!loading && !error && data?.items.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader title="Quick actions" subtitle="Make your next wardrobe move" />
          <View style={styles.quickActions}>
            <QuickAction
              icon="add-outline"
              label="Add item"
              tint={colors.accentSoft}
              onPress={() => router.push('/(tabs)/add')}
            />
            <QuickAction
              icon="layers-outline"
              label="Create outfit"
              tint={colors.secondaryLight}
              onPress={() => router.push('/outfit/new')}
            />
            <QuickAction
              icon="sparkles-outline"
              label="Get ideas"
              tint={colors.supportingTint}
              onPress={() => router.push('/recommendations')}
            />
          </View>
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl, paddingBottom: spacing.massive },
  welcomeCard: {
    minHeight: 142,
    overflow: 'hidden',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: componentRadii.cardLarge,
    padding: spacing.xl,
  },
  welcomeCopy: { gap: spacing.xs, zIndex: 1, maxWidth: '82%' },
  welcomeOverline: { ...textStyles.overline, color: colors.secondaryLight, letterSpacing: 1.3 },
  welcomeTitle: { ...textStyles.h1, color: colors.onPrimary },
  welcomeSubtitle: { ...textStyles.bodySmall, color: colors.onPrimary, opacity: 0.84 },
  welcomeOrbLarge: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    right: -42,
    top: -36,
    backgroundColor: colors.primaryLight,
    opacity: 0.55,
  },
  welcomeOrbSmall: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderRadius: 44,
    right: 40,
    bottom: -48,
    backgroundColor: colors.accent,
    opacity: 0.8,
  },
  statsRow: { flexDirection: 'row', gap: spacing.md },
  section: { gap: spacing.md },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  categoryTile: {
    width: '23%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: componentRadii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.xxs,
  },
  categoryCount: { ...textStyles.title, color: colors.primary },
  categoryName: { ...textStyles.caption, color: colors.textSecondary },
  quickActions: { gap: spacing.sm },
  quickAction: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: componentRadii.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  quickActionPressed: { backgroundColor: colors.surfaceMuted, transform: [{ scale: 0.99 }] },
  quickIcon: {
    width: 38,
    height: 38,
    borderRadius: componentRadii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: { ...textStyles.label, color: colors.text, flex: 1 },
  strip: { gap: spacing.md, paddingRight: spacing.base },
  stripCell: { width: 140 },
  outfitCell: { width: 150, gap: spacing.xs },
  outfitName: { ...textStyles.label, color: colors.text },
  outfitMeta: { ...textStyles.caption, color: colors.textSecondary },
  hint: { ...textStyles.bodySmall, color: colors.textSecondary },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: componentRadii.cardLarge,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  heading: { ...textStyles.h1, color: colors.primary },
  description: { ...textStyles.body, color: colors.textSecondary, marginTop: spacing.sm },
  heroActions: { marginTop: spacing.lg, gap: spacing.sm },
  card: {
    backgroundColor: colors.surface,
    borderRadius: componentRadii.card,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.xs,
  },
  emptyCompact: { paddingVertical: spacing.xl },
});
