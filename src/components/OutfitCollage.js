import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { colors, componentRadii, spacing } from '../theme';

/** 2x2 mosaic preview of the first four items of an outfit. */
export function OutfitCollage({ items = [], style }) {
  const [failedImages, setFailedImages] = useState({});
  const tiles = items.slice(0, 4);
  while (tiles.length < 4) tiles.push(null);

  return (
    <View style={[styles.grid, style]}>
      {tiles.map((item, index) => (
        <View key={item ? item.id : `empty-${index}`} style={styles.tile}>
          <View style={styles.inner}>
            {item?.imageUrl && !failedImages[item.imageUrl] ? (
              <Image
                source={{ uri: item.imageUrl }}
                style={styles.image}
                resizeMode="cover"
                onError={() =>
                  setFailedImages((current) => ({ ...current, [item.imageUrl]: true }))
                }
              />
            ) : item ? (
              <View style={styles.placeholder}>
                <Ionicons name="shirt-outline" size={22} color={colors.secondaryDark} />
              </View>
            ) : (
              <View style={styles.blank} />
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    aspectRatio: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderRadius: componentRadii.image,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
  },
  tile: { width: '50%', height: '50%', padding: 1 },
  inner: { flex: 1, overflow: 'hidden', borderRadius: 3 },
  image: { width: '100%', height: '100%' },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryTint,
    padding: spacing.xs,
  },
  blank: { flex: 1, backgroundColor: colors.surfaceMuted },
});
