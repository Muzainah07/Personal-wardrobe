import { StyleSheet, Text, View } from 'react-native';
import { FormScreen } from '../../components';
import { ItemForm } from '../../features/wardrobe/ItemForm';
import { colors, spacing, textStyles } from '../../theme';

export default function AddItemScreen() {
  return (
    <FormScreen contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Add Item</Text>
        <Text style={styles.subtitle}>Add a piece to your private closet.</Text>
      </View>
      <ItemForm mode="create" />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingBottom: spacing.xxl },
  header: { gap: spacing.xxs },
  title: { ...textStyles.h1, color: colors.primary },
  subtitle: { ...textStyles.bodySmall, color: colors.textSecondary },
});
