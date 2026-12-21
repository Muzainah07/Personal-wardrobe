import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { colors, componentRadii, radii, shadows, spacing, textStyles } from '../theme';

export function StatTile({ icon, label, value, tint = colors.primaryTint, style }) {
  return (
    <View style={[styles.tile, shadows.xs, style]} accessibilityLabel={`${label}: ${value}`}>
      <View style={[styles.icon, { backgroundColor: tint }]}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: componentRadii.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xxs,
  },
  icon: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  value: { ...textStyles.h1, color: colors.primary },
  label: { ...textStyles.caption, color: colors.textSecondary },
});
