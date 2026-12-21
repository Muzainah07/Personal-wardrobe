import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Banner, FormScreen, PrimaryButton, ScreenHeader } from '../components';
import { DEFAULT_SORT } from '../constants/sorting';
import { useAuth } from '../features/auth/AuthContext';
import { PreferenceFields } from '../features/profile/PreferenceFields';
import { spacing } from '../theme';
import { toFriendlyError } from '../utils/errors';

export default function PreferencesScreen() {
  const { preferences, updatePreferences } = useAuth();
  const [styleTags, setStyleTags] = useState(preferences?.style_tags || []);
  const [favoriteColors, setFavoriteColors] = useState(preferences?.favorite_colors || []);
  const [defaultSort, setDefaultSort] = useState(preferences?.default_sort || DEFAULT_SORT);
  const [formError, setFormError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const changed = (setter) => (value) => {
    setter(value);
    setSaved(false);
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setFormError(null);
    setSaved(false);
    try {
      await updatePreferences({ styleTags, favoriteColors, defaultSort });
      setSaved(true);
    } catch (error) {
      setFormError(toFriendlyError(error, 'Could not save your preferences.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormScreen contentContainerStyle={styles.content}>
      <ScreenHeader title="Style preferences" />
      <Banner type="error" message={formError} />
      <Banner type="success" message={saved ? 'Preferences saved.' : null} />
      <PreferenceFields
        styleTags={styleTags}
        onStyleTagsChange={changed(setStyleTags)}
        favoriteColors={favoriteColors}
        onFavoriteColorsChange={changed(setFavoriteColors)}
        defaultSort={defaultSort}
        onDefaultSortChange={changed(setDefaultSort)}
      />
      <PrimaryButton title="Save preferences" onPress={save} loading={saving} testID="preferences-save" />
    </FormScreen>
  );
}

const styles = StyleSheet.create({ content: { gap: spacing.xl, paddingBottom: spacing.xxl } });
