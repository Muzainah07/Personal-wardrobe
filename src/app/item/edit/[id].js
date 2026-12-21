import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { EmptyState, FormScreen, LoadingIndicator, ScreenHeader } from '../../../components';
import { ItemForm } from '../../../features/wardrobe/ItemForm';
import { useScreenData } from '../../../hooks/useScreenData';
import { getItem } from '../../../services/wardrobe';
import { spacing } from '../../../theme';

export default function EditItemScreen() {
  const { id } = useLocalSearchParams();
  const { data: item, loading, error, reload } = useScreenData(() => getItem(String(id)), [id]);

  return (
    <FormScreen contentContainerStyle={styles.content}>
      <ScreenHeader title="Edit item" />
      {loading ? (
        <LoadingIndicator message="Loading item..." />
      ) : error && !item ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Could not load this item"
          description={error}
          actionLabel="Try again"
          onActionPress={reload}
        />
      ) : !item ? (
        <EmptyState icon="shirt-outline" title="Item not found" description="It may have been deleted." />
      ) : (
        <View>
          <ItemForm key={item.id} mode="edit" item={item} />
        </View>
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({ content: { gap: spacing.lg, paddingBottom: spacing.xxl } });
