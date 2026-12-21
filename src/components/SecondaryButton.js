import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, componentRadii, spacing, textStyles } from '../theme';

/**
 * Secondary action button with outlined, soft lavender, and ghost variants.
 */
export function SecondaryButton({
  title,
  onPress,
  variant = 'outlined',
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

  const variantStyle =
    variant === 'soft'
      ? styles.soft
      : variant === 'ghost'
        ? styles.ghost
        : styles.outlined;

  const pressedStyle =
    variant === 'soft'
      ? styles.softPressed
      : variant === 'ghost'
        ? styles.ghostPressed
        : styles.outlinedPressed;

  const labelColor =
    variant === 'soft'
      ? colors.onSecondary
      : variant === 'ghost'
        ? colors.primary
        : colors.primary;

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
        variantStyle,
        fullWidth && styles.fullWidth,
        pressed && !isInactive && pressedStyle,
        isInactive && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={labelColor} />
      ) : (
        <View style={styles.content}>
          {icon ? <View style={styles.icon}>{icon}</View> : null}
          <Text
            numberOfLines={1}
            style={[
              styles.label,
              { color: labelColor },
              isInactive && styles.disabledLabel,
              textStyle,
            ]}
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  outlined: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
  },
  outlinedPressed: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.primary,
  },
  soft: {
    backgroundColor: colors.secondaryLight,
  },
  softPressed: {
    backgroundColor: colors.secondary,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  ghostPressed: {
    backgroundColor: colors.primaryTint,
  },
  disabled: {
    backgroundColor: colors.disabledBackground,
    borderColor: colors.disabledBackground,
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
  },
  disabledLabel: {
    color: colors.disabledText,
  },
});

export default SecondaryButton;
