import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { SecondaryButton } from '../../components';
import { colors, componentRadii, spacing, textStyles } from '../../theme';
import { toFriendlyError } from '../../utils/errors';
import { pickImage } from '../../utils/image';

/**
 * Photo picker with preview. `uri` is either a local file (just picked) or a signed URL.
 * Calls onPick({ uri, width }) / onRemove().
 */
export function ImageField({ uri, onPick, onRemove, disabled = false, onError }) {
  const [busy, setBusy] = useState(false);

  const choose = async (source) => {
    if (busy || disabled) return;
    setBusy(true);
    try {
      const asset = await pickImage(source);
      if (asset) onPick(asset);
    } catch (error) {
      onError?.(toFriendlyError(error, 'Could not open your photos.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.preview}>
        {uri ? (
          <Image source={{ uri }} style={styles.image} resizeMode="cover" accessibilityLabel="Item photo" />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="image-outline" size={40} color={colors.secondaryDark} />
            <Text style={styles.placeholderText}>No photo yet</Text>
          </View>
        )}
      </View>

      <View style={styles.buttons}>
        <SecondaryButton
          title={uri ? 'Replace photo' : 'Choose photo'}
          variant="soft"
          fullWidth={false}
          disabled={busy || disabled}
          onPress={() => choose('library')}
          icon={<Ionicons name="images-outline" size={18} color={colors.onSecondary} />}
          style={styles.button}
        />
        {Platform.OS !== 'web' ? (
          <SecondaryButton
            title="Take photo"
            variant="outlined"
            fullWidth={false}
            disabled={busy || disabled}
            onPress={() => choose('camera')}
            icon={<Ionicons name="camera-outline" size={18} color={colors.primary} />}
            style={styles.button}
          />
        ) : null}
        {uri ? (
          <SecondaryButton
            title="Remove"
            variant="ghost"
            fullWidth={false}
            disabled={busy || disabled}
            onPress={onRemove}
            style={styles.button}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md, alignItems: 'center' },
  preview: {
    width: '70%',
    maxWidth: 280,
    aspectRatio: 4 / 5,
    borderRadius: componentRadii.cardLarge,
    overflow: 'hidden',
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.border,
  },
  image: { width: '100%', height: '100%' },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  placeholderText: { ...textStyles.caption, color: colors.textSecondary },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
  button: { minHeight: 44 },
});
