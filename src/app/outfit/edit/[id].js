import { useLocalSearchParams } from 'expo-router';
import { StyleSheet } from 'react-native';
import { EmptyState, FormScreen, LoadingIndicator, ScreenHeader } from '../../../components';
import { useAuth } from '../../../features/auth/AuthContext';
import { OutfitForm } from '../../../features/outfits/OutfitForm';
import { useScreenData } from '../../../hooks/useScreenData';
import { getOutfit } from '../../../services/outfits';
import { listItems } from '../../../services/wardrobe';
import { spacing } from '../../../theme';

export default function EditOutfitScreen() {
  const { id } = useLocalSearchParams();
  const { userId } = useAuth();
  const { data, loading, error, reload } = useScreenData(async () => {
    const [outfit, items] = await Promise.all([getOutfit(String(id)), listItems(userId)]);
    return { outfit, items };
  }, [id, userId]);

  return (
    <FormScreen contentContainerStyle={styles.content}>
      <ScreenHeader title="Edit outfit" />
      {loading ? (
        <LoadingIndicator message="Loading outfit..." />
      ) : error && !data ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="Could not load this outfit"
          description={error}
          actionLabel="Try again"
          onActionPress={reload}
        />
      ) : !data?.outfit ? (
        <EmptyState icon="layers-outline" title="Outfit not found" description="It may have been deleted." />
      ) : (
        <OutfitForm key={data.outfit.id} mode="edit" outfit={data.outfit} items={data.items} />
      )}
    </FormScreen>
  );
}

const styles = StyleSheet.create({ content: { gap: spacing.lg, paddingBottom: spacing.xxl } });
