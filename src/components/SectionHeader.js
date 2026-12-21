import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, textStyles } from '../theme';

/**
 * Section title row with optional subtitle and trailing action link.
 */
export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onActionPress,
  style,
  testID,
}) {
  return (
    <View testID={testID} style={[styles.container, style]}>
      <View style={styles.textBlock}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>

      {actionLabel && onActionPress ? (
        <Pressable
          onPress={onActionPress}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          hitSlop={8}
          style={({ pressed }) => [styles.actionButton, pressed && styles.actionPressed]}
        >
          <Text style={styles.actionLabel}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  textBlock: {
    flex: 1,
  },
  title: {
    ...textStyles.h3,
    color: colors.text,
  },
  subtitle: {
    ...textStyles.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.xxs,
  },
  actionButton: {
    minHeight: 44,
    paddingHorizontal: spacing.xs,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  actionPressed: {
    opacity: 0.65,
  },
  actionLabel: {
    ...textStyles.label,
    color: colors.textLink,
  },
});

export default SectionHeader;
