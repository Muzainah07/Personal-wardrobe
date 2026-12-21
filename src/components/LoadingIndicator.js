import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, textStyles } from '../theme';

/**
 * Accessible loading spinner for inline or full-screen loading states.
 */
export function LoadingIndicator({
  size = 'large',
  color = colors.primary,
  message,
  fullScreen = false,
  style,
  testID,
}) {
  return (
    <View
      testID={testID}
      accessibilityRole="progressbar"
      accessibilityLabel={message || 'Loading'}
      style={[styles.container, fullScreen && styles.fullScreen, style]}
    >
      <ActivityIndicator size={size} color={color} />
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  fullScreen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  message: {
    ...textStyles.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});

export default LoadingIndicator;
