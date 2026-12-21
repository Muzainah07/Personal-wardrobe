import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Banner, FormScreen, PrimaryButton, ScreenHeader, TextField } from '../components';
import { useAuth } from '../features/auth/AuthContext';
import { spacing } from '../theme';
import { toFriendlyError } from '../utils/errors';
import { validateDisplayName } from '../validation';

export default function ProfileEditScreen() {
  const { user, profile, updateProfile } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [nameError, setNameError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (saving) return;
    const problem = validateDisplayName(displayName, { required: true });
    setNameError(problem);
    setFormError(null);
    setSaved(false);
    if (problem) return;

    setSaving(true);
    try {
      await updateProfile({ displayName });
      setSaved(true);
    } catch (error) {
      setFormError(toFriendlyError(error, 'Could not save your profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormScreen contentContainerStyle={styles.content}>
      <ScreenHeader title="Edit profile" />
      <Banner type="error" message={formError} />
      <Banner type="success" message={saved ? 'Profile saved.' : null} />
      <TextField
        label="Name"
        value={displayName}
        onChangeText={(value) => {
          setDisplayName(value);
          setSaved(false);
        }}
        error={nameError}
        maxLength={60}
        autoCapitalize="words"
        testID="profile-name"
      />
      <TextField label="Email" value={user?.email || ''} editable={false} helper="Your email is your login and cannot be changed here." />
      <PrimaryButton title="Save" onPress={save} loading={saving} testID="profile-save" />
    </FormScreen>
  );
}

const styles = StyleSheet.create({ content: { gap: spacing.lg, paddingBottom: spacing.xxl } });
