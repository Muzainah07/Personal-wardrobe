import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Banner,
  CategoryChip,
  EmptyState,
  LoadingIndicator,
  ScreenContainer,
  ScreenHeader,
  SecondaryButton,
} from '../components';
import { useAuth } from '../features/auth/AuthContext';
import { getWardrobeGaps } from '../features/recommendations/engine';
import { DEFAULT_OCCASION, getOccasionLabel, OCCASIONS } from '../features/recommendations/occasions';
import { SuggestionCard } from '../features/recommendations/SuggestionCard';
import { useSuggestions } from '../features/recommendations/useSuggestions';
import { useScreenData } from '../hooks/useScreenData';
import { listOutfits } from '../services/outfits';
import { listItems } from '../services/wardrobe';
import { colors, spacing, textStyles } from '../theme';

function Content({ items, outfits }) {
  const router = useRouter();
  const [occasion, setOccasion] = useState(DEFAULT_OCCASION);
  const { suggestions, savedMap, savingKey, saveError, save, shuffle } = useSuggestions({
    items,
    outfits,
    limit: 6,
    occasion,
  });
  const occasionLabel = getOccasionLabel(occasion);
  const gaps = getWardrobeGaps(items, occasion);
  const occasionPicker = (
    <View style={styles.occasionPicker}>
      <View style={styles.occasionHeading}>
        <View style={styles.occasionIcon}>
          <Ionicons name="calendar-outline" size={18} color={colors.primary} />
        </View>
        <View style={styles.occasionCopy}>
          <Text style={styles.occasionTitle}>What is the occasion?</Text>
          <Text style={styles.occasionHelp}>Choose a setting to tailor your outfit ideas.</Text>
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.occasionOptions}
      >
        {OCCASIONS.map((option) => (
          <CategoryChip
            key={option.id}
            label={option.label}
            selected={occasion === option.id}
            onPress={() => setOccasion(option.id)}
            testID={`occasion-${option.id}`}
          />
        ))}
      </ScrollView>
    </View>
  );

  if (suggestions.length === 0) {
    return (
      <View style={styles.list}>
        {occasionPicker}
        <EmptyState
          icon="sparkles-outline"
          title={gaps.length > 0 ? `No ${occasionLabel.toLowerCase()} ideas yet` : 'No new ideas for this occasion'}
          description={
            gaps.length > 0
              ? `${gaps.join('. ')}. Ideas are built only from your active closet items.`
              : 'Try another occasion or add more active pieces to create new combinations.'
          }
          actionLabel="Add an item"
          onActionPress={() => router.push('/(tabs)/add')}
        />
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {occasionPicker}
      <Text style={styles.explain}>
        These {occasionLabel.toLowerCase()} looks use your active closet, colour preferences, and
        style preferences. A look needs a top and bottoms, or a dress with another piece.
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
  occasionPicker: {
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  occasionHeading: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  occasionIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  occasionCopy: { flex: 1, gap: spacing.xxs },
  occasionTitle: { ...textStyles.title, color: colors.text },
  occasionHelp: { ...textStyles.caption, color: colors.textSecondary },
  occasionOptions: { gap: spacing.sm, paddingRight: spacing.md },
  explain: { ...textStyles.bodySmall, color: colors.textSecondary },
});
