import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { EmptyState, ScreenContainer } from '../../components';
import { colors, spacing, textStyles } from '../../theme';
import { toFriendlyError } from '../../utils/errors';
import { useAuth } from './AuthContext';

/** Shown when the person is signed in but their profile could not be loaded. */
export function ProfileErrorScreen() {
  const { profileError, retryProfile, signOut } = useAuth();
  const [signOutError, setSignOutError] = useState(null);

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      setSignOutError(toFriendlyError(error));
    }
  };

  return (
    <ScreenContainer contentContainerStyle={styles.content}>
      <EmptyState
        icon="cloud-offline-outline"
        title="Could not load your account"
        description={profileError || 'Something went wrong. Please try again.'}
        actionLabel="Try again"
        onActionPress={retryProfile}
        secondaryActionLabel="Log out"
        onSecondaryActionPress={handleSignOut}
      />
      {signOutError ? <Text style={styles.error}>{signOutError}</Text> : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'center', gap: spacing.md },
  error: { ...textStyles.caption, color: colors.error, textAlign: 'center' },
});
