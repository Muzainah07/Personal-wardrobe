import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { FormScreen } from '../../components';
import { colors, componentRadii, radii, shadows, spacing, textStyles } from '../../theme';

/** Shared layout for the login and register screens. */
export function AuthShell({ title, subtitle, children }) {
  return (
    <FormScreen contentContainerStyle={styles.content}>
      <View style={styles.brand}>
        <View style={styles.logo}>
          <Ionicons name="shirt" size={28} color={colors.onPrimary} />
        </View>
        <Text style={styles.brandName}>Personal Wardrobe</Text>
      </View>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      <View style={[styles.card, shadows.xs]}>{children}</View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl, paddingBottom: spacing.xxl, justifyContent: 'center' },
  brand: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.lg },
  logo: {
    width: 60,
    height: 60,
    borderRadius: radii.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: { ...textStyles.overline, color: colors.accentDark },
  header: { gap: spacing.xs },
  title: { ...textStyles.h1, color: colors.primary },
  subtitle: { ...textStyles.body, color: colors.textSecondary },
  card: {
    backgroundColor: colors.surface,
    borderRadius: componentRadii.cardLarge,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.base,
  },
});
