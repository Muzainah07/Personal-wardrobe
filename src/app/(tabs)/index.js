import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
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
import { colors, componentRadii, radii, shadows, spacing, textStyles } from '../../theme';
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
            colorHex={getColorHex(item.color)}
            isFavorite={item.isFavorite}
            onPress={() => onOpen(item.id)}
          />
        </View>
      ))}
    </ScrollView>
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
      <View style={styles.header}>
        <Text style={styles.overline}>Personal Wardrobe</Text>
        <Text style={styles.title}>{greeting}</Text>
      </View>
      {body}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl, paddingBottom: spacing.massive },
  header: { gap: spacing.xxs },
  title: { ...textStyles.h1, color: colors.primary },
  overline: { ...textStyles.overline, color: colors.accentDark },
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
