import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Banner,
  EmptyState,
  LoadingIndicator,
  OutfitCollage,
  ScreenContainer,
  ScreenHeader,
  SecondaryButton,
  WardrobeItemCard,
} from '../../components';
import { getColorHex } from '../../constants/colors';
import { useAuth } from '../../features/auth/AuthContext';
import { useScreenData } from '../../hooks/useScreenData';
import { deleteOutfit, getOutfit } from '../../services/outfits';
import { listItems } from '../../services/wardrobe';
import { colors, componentRadii, radii, spacing, textStyles } from '../../theme';
import { confirmAction } from '../../utils/confirm';
import { toFriendlyError } from '../../utils/errors';
import { formatDate, pluralize } from '../../utils/format';

export default function OutfitDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { userId } = useAuth();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  const { data, loading, error, reload } = useScreenData(async () => {
    const [outfit, items] = await Promise.all([getOutfit(String(id)), listItems(userId)]);
    return { outfit, items };
  }, [id, userId]);

  const remove = async () => {
    const ok = await confirmAction({
      title: 'Delete this outfit?',
      message: 'The outfit is deleted. The items stay in your closet.',
      confirmText: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    setBusy(true);
    setActionError(null);
    try {
      await deleteOutfit(String(id));
      if (router.canGoBack()) router.back();
      else router.replace('/(tabs)/outfits');
    } catch (e) {
      setActionError(toFriendlyError(e));
      setBusy(false);
    }
  };

  let body;
  if (loading) {
    body = <LoadingIndicator message="Loading outfit..." />;
  } else if (error && !data) {
    body = (
      <EmptyState
        icon="cloud-offline-outline"
        title="Could not load this outfit"
        description={error}
        actionLabel="Try again"
        onActionPress={reload}
      />
    );
  } else if (!data?.outfit) {
    body = (
      <EmptyState
        icon="layers-outline"
        title="Outfit not found"
        description="It may have been deleted."
        actionLabel="Back to Outfits"
        onActionPress={() => router.replace('/(tabs)/outfits')}
      />
    );
  } else {
    const { outfit, items } = data;
    const byId = Object.fromEntries(items.map((item) => [item.id, item]));
    const outfitItems = outfit.itemIds.map((itemId) => byId[itemId]).filter(Boolean);

    body = (
      <View style={styles.body}>
        <View style={styles.hero}>
          <OutfitCollage items={outfitItems} style={styles.heroCollage} />
          <View style={styles.titleBlock}>
            <Text style={styles.name}>{outfit.name}</Text>
            <Text style={styles.meta}>
              {pluralize(outfitItems.length, 'item')} · Saved {formatDate(outfit.createdAt)}
            </Text>
          </View>
        </View>

        {outfit.notes ? (
          <View style={styles.notes}>
            <Text style={styles.notesText}>{outfit.notes}</Text>
          </View>
        ) : null}

        <Banner type="error" message={actionError} />

        <View style={styles.grid}>
          {outfitItems.map((item) => (
            <View key={item.id} style={styles.cell}>
              <WardrobeItemCard
                title={item.name}
                category={item.categoryName}
                subtitle={item.color || undefined}
                imageSource={item.imageUrl ? { uri: item.imageUrl } : undefined}
                imageError={item.imageError}
                colorHex={getColorHex(item.color)}
                isFavorite={item.isFavorite}
                muted={item.isArchived}
                badgeLabel={item.isArchived ? 'Archived' : undefined}
                onPress={() => router.push(`/item/${item.id}`)}
              />
            </View>
          ))}
        </View>

        <View style={styles.actions}>
          <SecondaryButton
            title="Edit outfit"
            variant="soft"
            icon={<Ionicons name="create-outline" size={18} color={colors.onSecondary} />}
            onPress={() => router.push(`/outfit/edit/${outfit.id}`)}
            disabled={busy}
            testID="outfit-edit"
          />
          <SecondaryButton
            title="Delete outfit"
            variant="ghost"
            textStyle={{ color: colors.error }}
            icon={<Ionicons name="trash-outline" size={18} color={colors.error} />}
            onPress={remove}
            loading={busy}
            testID="outfit-delete"
          />
        </View>
      </View>
    );
  }

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.content}>
      <ScreenHeader title="Outfit" />
      {body}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.xxl },
  body: { gap: spacing.lg },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: componentRadii.cardLarge,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  heroCollage: { width: 112 },
  titleBlock: { flex: 1, gap: spacing.xs },
  name: { ...textStyles.h1, color: colors.primary },
  meta: { ...textStyles.bodySmall, color: colors.textSecondary },
  notes: { backgroundColor: colors.surfaceMuted, borderRadius: radii.md, padding: spacing.md },
  notesText: { ...textStyles.body, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  cell: { width: '47.5%' },
  actions: { gap: spacing.sm },
});
