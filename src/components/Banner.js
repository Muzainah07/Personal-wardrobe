import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, componentRadii, spacing, textStyles } from '../theme';

const VARIANTS = {
  error: { bg: colors.errorSoft, fg: colors.error, icon: 'alert-circle-outline' },
  success: { bg: colors.successSoft, fg: colors.success, icon: 'checkmark-circle-outline' },
  info: { bg: colors.infoSoft, fg: colors.info, icon: 'information-circle-outline' },
  warning: { bg: colors.warningSoft, fg: colors.warning, icon: 'warning-outline' },
};

/** Inline message box for errors, success and info. Optional retry action. */
export function Banner({ type = 'info', message, actionLabel, onAction, style, testID }) {
  if (!message) return null;
  const variant = VARIANTS[type] || VARIANTS.info;

  return (
    <View
      testID={testID}
      accessibilityRole={type === 'error' ? 'alert' : undefined}
      style={[styles.container, { backgroundColor: variant.bg }, style]}
    >
      <Ionicons name={variant.icon} size={20} color={variant.fg} />
      <Text style={[styles.message, { color: variant.fg }]}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" hitSlop={8}>
          <Text style={[styles.action, { color: variant.fg }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: componentRadii.card,
  },
  message: { ...textStyles.bodySmall, flex: 1 },
  action: { ...textStyles.label, textDecorationLine: 'underline' },
});
