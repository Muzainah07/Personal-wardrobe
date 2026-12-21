import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, componentRadii, spacing, textStyles } from '../theme';

/**
 * Filter / selection chip with a minimum 44pt accessible touch target.
 */
export function CategoryChip({
  label,
  selected = false,
  onPress,
  icon,
  count,
  disabled = false,
  style,
  testID,
}) {
  const showCount = typeof count === 'number';
  const accessibilityLabel = showCount ? `${label}, ${count}` : label;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected, disabled }}
      hitSlop={4}
      style={({ pressed }) => [
        styles.chip,
        selected ? styles.selected : styles.unselected,
        pressed && !disabled && (selected ? styles.selectedPressed : styles.unselectedPressed),
        disabled && styles.disabled,
        style,
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={16}
          color={disabled ? colors.disabledText : selected ? colors.onPrimary : colors.primary}
          style={styles.icon}
        />
      ) : null}

      <Text
        numberOfLines={1}
        style={[
          styles.label,
          selected ? styles.selectedLabel : styles.unselectedLabel,
          disabled && styles.disabledLabel,
        ]}
      >
        {label}
      </Text>

      {showCount ? (
        <View style={[styles.countBadge, selected && styles.selectedCountBadge]}>
          <Text style={[styles.countText, selected && styles.selectedCountText]}>{count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 44,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
    borderRadius: componentRadii.chip,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
  selected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  unselected: {
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
  },
  selectedPressed: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDark,
  },
  unselectedPressed: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.primary,
  },
  disabled: {
    backgroundColor: colors.disabledBackground,
    borderColor: colors.disabledBackground,
  },
  icon: {
    marginRight: spacing.xs,
  },
  label: {
    ...textStyles.label,
  },
  selectedLabel: {
    color: colors.onPrimary,
  },
  unselectedLabel: {
    color: colors.text,
  },
  disabledLabel: {
    color: colors.disabledText,
  },
  countBadge: {
    marginLeft: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
    borderRadius: componentRadii.badge,
    backgroundColor: colors.secondaryLight,
  },
  selectedCountBadge: {
    backgroundColor: colors.primaryLight,
  },
  countText: {
    ...textStyles.caption,
    fontWeight: '600',
    color: colors.onSecondary,
  },
  selectedCountText: {
    color: colors.onPrimary,
  },
});

export default CategoryChip;
