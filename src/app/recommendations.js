import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import {
  Banner,
  EmptyState,
  LoadingIndicator,
  ScreenContainer,
  ScreenHeader,
  SecondaryButton,
} from '../components';
import { useAuth } from '../features/auth/AuthContext';
import { getWardrobeGaps } from '../features/recommendations/engine';
import { SuggestionCard } from '../features/recommendations/SuggestionCard';
import { useSuggestions } from '../features/recommendations/useSuggestions';
import { useScreenData } from '../hooks/useScreenData';
import { listOutfits } from '../services/outfits';
import { listItems } from '../services/wardrobe';
import { colors, spacing, textStyles } from '../theme';

function Content({ items, outfits }) {
  const router = useRouter();
  const { suggestions, savedMap, savingKey, saveError, save, shuffle } = useSuggestions({
    items,
    outfits,
    limit: 6,
  });
  const gaps = getWardrobeGaps(items);

  if (suggestions.length === 0) {
    return (
      <EmptyState
        icon="sparkles-outline"
        title="Not enough to suggest yet"
        description={
          gaps.length > 0
            ? `${gaps.join('. ')}. Outfit ideas are built from the pieces in your closet.`
            : 'You have already saved every combination we could think of. Add more items for new ideas.'
        }
        actionLabel="Add an item"
        onActionPress={() => router.push('/(tabs)/add')}
      />
    );
  }

  return (
    <View style={styles.list}>
      <Text style={styles.explain}>
        These ideas use only your own, non-archived items. They match categories (a top with
        bottoms, or a dress) and pick colours that go well together.
      </Text>
      <Banner type="error" message={saveError} />
      {suggestions.map((suggestion) => (
        <SuggestionCard
          key={suggestion.key}
          suggestion={suggestion}
          savedOutfitId={savedMap[suggestion.key]}
          saving={savingKey === suggestion.key}
          onSave={save}
          onOpen={(id) => router.push(`/outfit/${id}`)}
          onCustomize={(s) =>
            router.push({
              pathname: '/outfit/new',
              params: { itemIds: s.itemIds.join(','), name: s.name },
            })
          }
        />
      ))}
      {gaps.length > 0 ? <Banner type="info" message={`Tip: ${gaps.join(' · ')}`} /> : null}
      <SecondaryButton
        title="Show different ideas"
        variant="soft"
        onPress={shuffle}
        icon={<Ionicons name="shuffle-outline" size={18} color={colors.onSecondary} />}
      />
    </View>
  );
}

export default function RecommendationsScreen() {
  const { userId } = useAuth();
  const { data, loading, error, reload } = useScreenData(async () => {
    const [items, outfits] = await Promise.all([listItems(userId), listOutfits(userId)]);
    return { items, outfits };
  }, [userId]);

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.content}>
      <ScreenHeader title="Outfit ideas" subtitle="Built from your closet" />
      {loading ? (
        <LoadingIndicator message="Putting looks together..." />
      ) : error && !data ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Could not load your closet"
          description={error}
          actionLabel="Try again"
          onActionPress={reload}
        />
      ) : (
        <Content items={data.items} outfits={data.outfits} />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.xxl },
  list: { gap: spacing.md },
  explain: { ...textStyles.bodySmall, color: colors.textSecondary },
});
