import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { colors, componentRadii, radii, shadows, spacing, textStyles } from '../theme';

/**
 * Card displaying a single wardrobe item preview with graceful image fallback.
 */
export function WardrobeItemCard({
  title,
  category,
  subtitle,
  imageSource,
  imageError,
  colorHex,
  badgeLabel,
  selected = false,
  isFavorite = false,
  muted = false,
  onPress,
  style,
  testID,
}) {
  const [failedImageUri, setFailedImageUri] = useState(null);
  const accessibilityLabel = [title, category, subtitle, isFavorite ? 'favourite' : null, selected ? 'selected' : null]
    .filter(Boolean)
    .join(', ');
  const imageFailed = Boolean(imageError) || failedImageUri === imageSource?.uri;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'summary'}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.card,
        shadows.sm,
        selected && styles.selectedCard,
        muted && styles.muted,
        pressed && onPress && styles.pressed,
        style,
      ]}
    >
      <View style={styles.media}>
        {imageSource && !imageFailed ? (
          <Image
            source={imageSource}
            style={styles.image}
            resizeMode="cover"
            accessibilityLabel={title}
            onError={() => setFailedImageUri(imageSource.uri)}
          />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="shirt-outline" size={32} color={colors.secondaryDark} />
            {imageFailed ? <Text style={styles.imageErrorText}>Photo unavailable</Text> : null}
          </View>
        )}

        {badgeLabel ? (
          <View style={styles.badge}>
            <Text numberOfLines={1} style={styles.badgeText}>
              {badgeLabel}
            </Text>
          </View>
        ) : null}

        {isFavorite && !selected ? (
          <View style={styles.favoriteBadge}>
            <Ionicons name="heart" size={14} color={colors.accent} />
          </View>
        ) : null}

        {selected ? (
          <View style={styles.selectedCheck}>
            <Ionicons name="checkmark" size={14} color={colors.onPrimary} />
          </View>
        ) : null}
      </View>

      <View style={styles.meta}>
        <View style={styles.titleRow}>
          <Text numberOfLines={1} style={styles.title}>
            {title}
          </Text>
          {colorHex ? (
            <View
              style={[styles.colorDot, { backgroundColor: colorHex }]}
              accessibilityLabel="Colour swatch"
            />
          ) : null}
        </View>

        {category ? (
          <Text numberOfLines={1} style={styles.category}>
            {category}
          </Text>
        ) : null}

        {subtitle ? (
          <Text numberOfLines={1} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: componentRadii.card,
    borderWidth: 1.5,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  selectedCard: {
    borderColor: colors.primary,
  },
  muted: {
    opacity: 0.6,
  },
  favoriteBadge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 26,
    height: 26,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },
  media: {
    aspectRatio: 4 / 5,
    backgroundColor: colors.surfaceMuted,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryTint,
  },
  imageErrorText: {
    ...textStyles.caption,
    color: colors.error,
    textAlign: 'center',
    paddingHorizontal: spacing.sm,
  },
  badge: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    backgroundColor: colors.supportingTint,
    borderRadius: componentRadii.badge,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  badgeText: {
    ...textStyles.caption,
    color: colors.supportingDark,
    fontWeight: '600',
  },
  selectedCheck: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    padding: spacing.md,
    gap: spacing.xxs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    ...textStyles.label,
    color: colors.text,
    flex: 1,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  category: {
    ...textStyles.caption,
    color: colors.textSecondary,
  },
  subtitle: {
    ...textStyles.caption,
    color: colors.textMuted,
  },
});

export default WardrobeItemCard;
