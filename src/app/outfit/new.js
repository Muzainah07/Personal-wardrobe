import { useLocalSearchParams } from 'expo-router';
import { StyleSheet } from 'react-native';
import { EmptyState, FormScreen, LoadingIndicator, ScreenHeader } from '../../components';
import { useAuth } from '../../features/auth/AuthContext';
import { OutfitForm } from '../../features/outfits/OutfitForm';
import { useScreenData } from '../../hooks/useScreenData';
import { listItems } from '../../services/wardrobe';
import { spacing } from '../../theme';

export default function NewOutfitScreen() {
  const { userId } = useAuth();
  const params = useLocalSearchParams();
  const initialItemIds = String(params.itemIds || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  const initialName = String(params.name || '');

  const { data: items, loading, error, reload } = useScreenData(() => listItems(userId), [userId]);

  return (
    <FormScreen contentContainerStyle={styles.content}>
      <ScreenHeader title="New outfit" />
      {loading ? (
        <LoadingIndicator message="Loading your closet..." />
      ) : error && !items ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Could not load your closet"
          description={error}
          actionLabel="Try again"
          onActionPress={reload}
        />
      ) : (
        <OutfitForm
          mode="create"
          items={items || []}
          initialName={initialName}
          initialItemIds={initialItemIds}
        />
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({ content: { gap: spacing.lg, paddingBottom: spacing.xxl } });
