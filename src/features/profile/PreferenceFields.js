import { StyleSheet, Text, View } from 'react-native';
import { CategoryChip, ColorPicker } from '../../components';
import { SORT_OPTIONS } from '../../constants/sorting';
import { LIMITS, STYLE_TAGS } from '../../constants/options';
import { colors, spacing, textStyles } from '../../theme';

/** Style tags + favourite colours (+ optional default sort). Shared by onboarding and Preferences. */
export function PreferenceFields({
  styleTags,
  onStyleTagsChange,
  favoriteColors,
  onFavoriteColorsChange,
  defaultSort,
  onDefaultSortChange,
}) {
  const toggleTag = (tag) => {
    if (styleTags.includes(tag)) onStyleTagsChange(styleTags.filter((t) => t !== tag));
    else if (styleTags.length < LIMITS.styleTags) onStyleTagsChange([...styleTags, tag]);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.group}>
        <Text style={styles.label}>Your style</Text>
        <Text style={styles.help}>Pick any that fit you (optional).</Text>
        <View style={styles.chips}>
          {STYLE_TAGS.map((tag) => (
            <CategoryChip
              key={tag}
              label={tag}
              selected={styleTags.includes(tag)}
              onPress={() => toggleTag(tag)}
            />
          ))}
        </View>
      </View>

      <View style={styles.group}>
        <Text style={styles.label}>Favourite colours</Text>
        <Text style={styles.help}>
          Outfit ideas will lean towards these (up to {LIMITS.favoriteColors}).
        </Text>
        <ColorPicker
          multiple
          max={LIMITS.favoriteColors}
          value={favoriteColors}
          onChange={onFavoriteColorsChange}
        />
      </View>

      {onDefaultSortChange ? (
        <View style={styles.group}>
          <Text style={styles.label}>Default closet order</Text>
          <View style={styles.chips}>
            {SORT_OPTIONS.map((option) => (
              <CategoryChip
                key={option.value}
                label={option.label}
                selected={defaultSort === option.value}
                onPress={() => onDefaultSortChange(option.value)}
              />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xl },
  group: { gap: spacing.sm },
  label: { ...textStyles.title, color: colors.text },
  help: { ...textStyles.caption, color: colors.textSecondary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
