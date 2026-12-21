import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, componentRadii, shadows, spacing, textStyles } from '../theme';

/**
 * Primary action button styled with deep indigo brand tokens.
 */
export function PrimaryButton({
  title,
  onPress,
  disabled = false,
  loading = false,
  fullWidth = true,
  icon = null,
  style,
  textStyle,
  accessibilityLabel,
  testID,
}) {
  const isInactive = disabled || loading;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: isInactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        fullWidth && styles.fullWidth,
        !isInactive && shadows.sm,
        pressed && !isInactive && styles.pressed,
        isInactive && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.onPrimary} />
      ) : (
        <View style={styles.content}>
          {icon ? <View style={styles.icon}>{icon}</View> : null}
          <Text
            numberOfLines={1}
            style={[styles.label, isInactive && styles.disabledLabel, textStyle]}
          >
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: componentRadii.button,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  pressed: {
    backgroundColor: colors.primaryDark,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    backgroundColor: colors.disabledBackground,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: spacing.sm,
  },
  label: {
    ...textStyles.button,
    color: colors.onPrimary,
  },
  disabledLabel: {
    color: colors.disabledText,
  },
});

export default PrimaryButton;
