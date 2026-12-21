import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { FormScreen } from '../../components';
import { ItemForm } from '../../features/wardrobe/ItemForm';
import { colors, componentRadii, spacing, textStyles } from '../../theme';

export default function AddItemScreen() {
  return (
    <FormScreen contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.iconBadge}>
          <Ionicons name="sparkles-outline" size={20} color={colors.primary} />
        </View>
        <Text style={styles.title}>Add Item</Text>
        <Text style={styles.subtitle}>
          Give a favourite piece a place in your digital closet. You can update these details anytime.
        </Text>
      </View>
      <ItemForm mode="create" />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.xxl },
  header: { gap: spacing.xs },
  iconBadge: {
    width: 42,
    height: 42,
    borderRadius: componentRadii.button,
    backgroundColor: colors.secondaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  title: { ...textStyles.h1, color: colors.primary },
  subtitle: { ...textStyles.bodySmall, color: colors.textSecondary, maxWidth: 340 },
});
