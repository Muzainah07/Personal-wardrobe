import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Banner,
  EmptyState,
  LoadingIndicator,
  OutfitCollage,
  PrimaryButton,
  ScreenContainer,
  SecondaryButton,
} from '../../components';
import { useAuth } from '../../features/auth/AuthContext';
import { useScreenData } from '../../hooks/useScreenData';
import { listOutfits } from '../../services/outfits';
import { listItems } from '../../services/wardrobe';
import { colors, componentRadii, radii, shadows, spacing, textStyles } from '../../theme';
import { formatDate, pluralize } from '../../utils/format';

export default function OutfitsScreen() {
  const router = useRouter();
  const { userId } = useAuth();
  const { data, loading, error, reload } = useScreenData(async () => {
    const [outfits, items] = await Promise.all([listOutfits(userId), listItems(userId)]);
    return { outfits, items };
  }, [userId]);

  const hasActiveItems = (data?.items || []).some((item) => !item.isArchived);
  const byId = Object.fromEntries((data?.items || []).map((item) => [item.id, item]));

  let body;
  if (loading) {
    body = <LoadingIndicator message="Loading your outfits..." />;
  } else if (error && !data) {
    body = (
      <EmptyState
        icon="cloud-offline-outline"
        title="Could not load your outfits"
        description={error}
        actionLabel="Try again"
        onActionPress={reload}
      />
    );
  } else if (data.outfits.length === 0) {
    body = (
      <EmptyState
        icon="layers-outline"
        title="No saved outfits yet"
        description={
          hasActiveItems
            ? 'Combine pieces from your closet into an outfit, or let us suggest some.'
            : 'Add a few items to your closet first, then build outfits from them.'
        }
        actionLabel={hasActiveItems ? 'Create an outfit' : 'Add an item'}
        onActionPress={() => router.push(hasActiveItems ? '/outfit/new' : '/(tabs)/add')}
        secondaryActionLabel={hasActiveItems ? 'See outfit ideas' : undefined}
        onSecondaryActionPress={hasActiveItems ? () => router.push('/recommendations') : undefined}
      />
    );
  } else {
    body = (
      <View style={styles.list}>
        {data.outfits.map((outfit) => {
          const outfitItems = outfit.itemIds.map((id) => byId[id]).filter(Boolean);
          return (
            <Pressable
              key={outfit.id}
              onPress={() => router.push(`/outfit/${outfit.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`${outfit.name}, ${pluralize(outfitItems.length, 'item')}`}
              style={({ pressed }) => [styles.card, shadows.xs, pressed && styles.pressed]}
            >
              <OutfitCollage items={outfitItems} style={styles.collage} />
              <View style={styles.cardText}>
                <View style={styles.savedLabel}>
                  <Ionicons name="sparkles-outline" size={13} color={colors.accentDark} />
                  <Text style={styles.savedLabelText}>SAVED LOOK</Text>
                </View>
                <Text numberOfLines={1} style={styles.cardTitle}>
                  {outfit.name}
                </Text>
                <Text style={styles.cardMeta}>{pluralize(outfitItems.length, 'item')}</Text>
                <Text numberOfLines={1} style={styles.cardSubtitle}>
                  {outfitItems.map((item) => item.name).join(' · ') || 'Items no longer in closet'}
                </Text>
                <Text style={styles.cardDate}>{formatDate(outfit.createdAt)}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Pressable>
          );
        })}
      </View>
    );
  }

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Outfits</Text>
        <Text style={styles.subtitle}>Looks you have saved from your own closet.</Text>
      </View>

      {data ? <Banner type="error" message={error} actionLabel="Retry" onAction={reload} /> : null}

      {data && hasActiveItems ? (
        <View style={styles.actions}>
          <PrimaryButton
            title="Create outfit"
            onPress={() => router.push('/outfit/new')}
            icon={<Ionicons name="add" size={20} color={colors.onPrimary} />}
            testID="outfit-create"
          />
          <SecondaryButton
            title="Outfit ideas for me"
            variant="soft"
            onPress={() => router.push('/recommendations')}
            icon={<Ionicons name="sparkles-outline" size={18} color={colors.onSecondary} />}
          />
        </View>
      ) : null}
      {data ? (
        <SecondaryButton
          title="Plan your week"
          variant="soft"
          onPress={() => router.push('/planner')}
          icon={<Ionicons name="calendar-outline" size={18} color={colors.onSecondary} />}
          testID="outfit-planner"
        />
      ) : null}

      {body}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.massive },
  header: { gap: spacing.xxs },
  title: { ...textStyles.h1, color: colors.primary },
  subtitle: { ...textStyles.bodySmall, color: colors.textSecondary },
  actions: { gap: spacing.sm },
  list: { gap: spacing.md },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: componentRadii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  pressed: { opacity: 0.9 },
  collage: { width: 92, borderRadius: radii.md },
  cardText: { flex: 1, gap: spacing.xxs },
  savedLabel: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
  savedLabelText: { ...textStyles.overline, color: colors.accentDark, fontSize: 10 },
  cardTitle: { ...textStyles.title, color: colors.text },
  cardMeta: { ...textStyles.caption, color: colors.textSecondary },
  cardSubtitle: { ...textStyles.caption, color: colors.textMuted },
  cardDate: { ...textStyles.caption, color: colors.textMuted, fontSize: 11 },
});
