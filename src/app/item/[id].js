import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import {
  Banner,
  EmptyState,
  IconButton,
  LoadingIndicator,
  ScreenContainer,
  ScreenHeader,
  SecondaryButton,
} from '../../components';
import { getColorHex } from '../../constants/colors';
import { useScreenData } from '../../hooks/useScreenData';
import { deleteItem, getItem, setArchived, setFavorite } from '../../services/wardrobe';
import { colors, componentRadii, radii, spacing, textStyles } from '../../theme';
import { confirmAction } from '../../utils/confirm';
import { toFriendlyError } from '../../utils/errors';
import { formatDate } from '../../utils/format';

function DetailRow({ label, children }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowValue}>{children}</View>
    </View>
  );
}

export default function ItemDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { data: item, loading, error, reload, setData } = useScreenData(() => getItem(String(id)), [id]);
  const [actionError, setActionError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failedImageUrl, setFailedImageUrl] = useState(null);

  const toggleFavorite = async () => {
    if (!item || busy) return;
    const next = !item.isFavorite;
    setActionError(null);
    setData((current) => (current ? { ...current, isFavorite: next } : current)); // optimistic
    try {
      await setFavorite(item.id, next);
    } catch (e) {
      setData((current) => (current ? { ...current, isFavorite: !next } : current));
      setActionError(toFriendlyError(e));
    }
  };

  const toggleArchive = async () => {
    if (!item || busy) return;
    const next = !item.isArchived;
    if (next) {
      const ok = await confirmAction({
        title: 'Archive this item?',
        message: 'It will be hidden from your closet and outfit ideas. You can restore it any time.',
        confirmText: 'Archive',
      });
      if (!ok) return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await setArchived(item.id, next);
      setData((current) => (current ? { ...current, isArchived: next } : current));
    } catch (e) {
      setActionError(toFriendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!item || busy) return;
    const ok = await confirmAction({
      title: 'Delete this item?',
      message: 'This permanently deletes the item and its photo, and removes it from your outfits.',
      confirmText: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    setBusy(true);
    setActionError(null);
    try {
      await deleteItem(item.id);
      if (router.canGoBack()) router.back();
      else router.replace('/(tabs)/closet');
    } catch (e) {
      setActionError(toFriendlyError(e));
      setBusy(false);
    }
  };

  let body;
  if (loading) {
    body = <LoadingIndicator message="Loading item..." />;
  } else if (error && !item) {
    body = (
      <EmptyState
        icon="cloud-offline-outline"
        title="Could not load this item"
        description={error}
        actionLabel="Try again"
        onActionPress={reload}
      />
    );
  } else if (!item) {
    body = (
      <EmptyState
        icon="shirt-outline"
        title="Item not found"
        description="It may have been deleted."
        actionLabel="Back to My Closet"
        onActionPress={() => router.replace('/(tabs)/closet')}
      />
    );
  } else {
    const hex = getColorHex(item.color);
    body = (
      <View style={styles.body}>
        <View style={styles.imageBox}>
          {item.imageUrl && failedImageUrl !== item.imageUrl ? (
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.image}
              resizeMode="cover"
              accessibilityLabel={item.name}
              onError={() => setFailedImageUrl(item.imageUrl)}
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="shirt-outline" size={56} color={colors.secondaryDark} />
              {item.imageError || item.imageUrl ? (
                <Text style={styles.imageErrorText}>
                  {item.imageError || 'Could not display this photo. Try replacing it.'}
                </Text>
              ) : null}
            </View>
          )}
          {item.isArchived ? (
            <View style={styles.archivedBadge}>
              <Text style={styles.archivedText}>Archived</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.titleRow}>
          <Text style={styles.name}>{item.name}</Text>
          <IconButton
            icon={item.isFavorite ? 'heart' : 'heart-outline'}
            label={item.isFavorite ? 'Remove from favourites' : 'Add to favourites'}
            active={item.isFavorite}
            onPress={toggleFavorite}
            testID="favorite-toggle"
          />
        </View>

        <Banner type="error" message={actionError} />

        <View style={styles.card}>
          <DetailRow label="Category">
            <Text style={styles.value}>{item.categoryName || '—'}</Text>
          </DetailRow>
          <DetailRow label="Colour">
            {item.color ? (
              <View style={styles.colorValue}>
                {hex ? <View style={[styles.dot, { backgroundColor: hex }]} /> : null}
                <Text style={styles.value}>{item.color}</Text>
              </View>
            ) : (
              <Text style={styles.muted}>Not set</Text>
            )}
          </DetailRow>
          <DetailRow label="Size">
            <Text style={item.size ? styles.value : styles.muted}>{item.size || 'Not set'}</Text>
          </DetailRow>
          <DetailRow label="Added">
            <Text style={styles.value}>{formatDate(item.createdAt)}</Text>
          </DetailRow>
        </View>

        {item.description ? (
          <View style={styles.card}>
            <Text style={styles.rowLabel}>Description</Text>
            <Text style={styles.description}>{item.description}</Text>
          </View>
        ) : null}

        <View style={styles.actions}>
          <SecondaryButton
            title="Edit item"
            variant="soft"
            icon={<Ionicons name="create-outline" size={18} color={colors.onSecondary} />}
            onPress={() => router.push(`/item/edit/${item.id}`)}
            disabled={busy}
            testID="item-edit"
          />
          <SecondaryButton
            title={item.isArchived ? 'Restore to closet' : 'Archive item'}
            variant="outlined"
            icon={
              <Ionicons
                name={item.isArchived ? 'arrow-undo-outline' : 'archive-outline'}
                size={18}
                color={colors.primary}
              />
            }
            onPress={toggleArchive}
            loading={busy}
            testID="item-archive"
          />
          <SecondaryButton
            title="Delete item"
            variant="ghost"
            textStyle={{ color: colors.error }}
            icon={<Ionicons name="trash-outline" size={18} color={colors.error} />}
            onPress={remove}
            disabled={busy}
            testID="item-delete"
          />
        </View>
      </View>
    );
  }

  return (
    <ScreenContainer scrollable contentContainerStyle={styles.content}>
      <ScreenHeader title="Item" />
      {body}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.xxl },
  body: { gap: spacing.lg },
  imageBox: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    aspectRatio: 4 / 5,
    borderRadius: componentRadii.cardLarge,
    overflow: 'hidden',
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.border,
  },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  imageErrorText: {
    ...textStyles.caption,
    color: colors.error,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  archivedBadge: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    backgroundColor: colors.warningSoft,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  archivedText: { ...textStyles.caption, color: colors.warning, fontWeight: '700' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  name: { ...textStyles.h1, color: colors.primary, flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: componentRadii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.base,
    gap: spacing.md,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  rowLabel: { ...textStyles.label, color: colors.textSecondary },
  rowValue: { flexShrink: 1 },
  value: { ...textStyles.body, color: colors.text },
  muted: { ...textStyles.body, color: colors.textMuted },
  colorValue: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 16, height: 16, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.borderStrong },
  description: { ...textStyles.body, color: colors.text },
  actions: { gap: spacing.sm },
});
