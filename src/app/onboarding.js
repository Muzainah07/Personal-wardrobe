import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Banner, FormScreen, PrimaryButton, TextField } from '../components';
import { useAuth } from '../features/auth/AuthContext';
import { PreferenceFields } from '../features/profile/PreferenceFields';
import { colors, spacing, textStyles } from '../theme';
import { toFriendlyError } from '../utils/errors';
import { validateDisplayName } from '../validation';

export default function OnboardingScreen() {
  const { profile, completeOnboarding } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.display_name || '');
  const [styleTags, setStyleTags] = useState([]);
  const [favoriteColors, setFavoriteColors] = useState([]);
  const [nameError, setNameError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  const finish = async () => {
    if (saving) return;
    const problem = validateDisplayName(displayName, { required: true });
    setNameError(problem);
    setFormError(null);
    if (problem) return;

    setSaving(true);
    try {
      await completeOnboarding({ displayName, styleTags, favoriteColors });
      // status becomes 'ready' and the root layout opens the app
    } catch (error) {
      setFormError(toFriendlyError(error, 'Could not save your details.'));
      setSaving(false);
    }
  };

  return (
    <FormScreen contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.overline}>Welcome</Text>
        <Text style={styles.title}>Let's set up your wardrobe</Text>
        <Text style={styles.subtitle}>
          This takes a moment and helps us suggest outfits you will actually like. You can change
          everything later in Profile.
        </Text>
      </View>

      <Banner type="error" message={formError} />

      <TextField
        label="What should we call you?"
        value={displayName}
        onChangeText={setDisplayName}
        error={nameError}
        placeholder="Your name"
        autoCapitalize="words"
        maxLength={60}
        testID="onboarding-name"
      />

      <PreferenceFields
        styleTags={styleTags}
        onStyleTagsChange={setStyleTags}
        favoriteColors={favoriteColors}
        onFavoriteColorsChange={setFavoriteColors}
      />

      <PrimaryButton title="Start my wardrobe" onPress={finish} loading={saving} testID="onboarding-submit" />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xl, paddingBottom: spacing.xxl },
  header: { gap: spacing.xs },
  overline: { ...textStyles.overline, color: colors.accentDark },
  title: { ...textStyles.h1, color: colors.primary },
  subtitle: { ...textStyles.body, color: colors.textSecondary },
});
