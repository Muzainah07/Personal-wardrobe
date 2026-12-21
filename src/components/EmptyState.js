import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, textStyles } from '../theme';
import { PrimaryButton } from './PrimaryButton';
import { SecondaryButton } from './SecondaryButton';

/**
 * Friendly empty-state placeholder with icon badge, copy, and optional CTAs.
 */
export function EmptyState({
  icon = 'shirt-outline',
  title,
  description,
  actionLabel,
  onActionPress,
  secondaryActionLabel,
  onSecondaryActionPress,
  style,
  testID,
}) {
  return (
    <View testID={testID} style={[styles.container, style]}>
      <View style={styles.iconCircle}>
        {typeof icon === 'string' ? (
          <Ionicons name={icon} size={32} color={colors.primary} />
        ) : (
          icon
        )}
      </View>

      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}

      {actionLabel && onActionPress ? (
        <View style={styles.actions}>
          <PrimaryButton title={actionLabel} onPress={onActionPress} />
          {secondaryActionLabel && onSecondaryActionPress ? (
            <SecondaryButton
              title={secondaryActionLabel}
              onPress={onSecondaryActionPress}
              variant="ghost"
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxxl,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: radii.pill,
    backgroundColor: colors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...textStyles.title,
    color: colors.text,
    textAlign: 'center',
  },
  description: {
    ...textStyles.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
    maxWidth: 320,
  },
  actions: {
    width: '100%',
    maxWidth: 280,
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
});

export default EmptyState;
