import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Banner,
  CategoryChip,
  ColorPicker,
  LoadingIndicator,
  PrimaryButton,
  TextField,
} from '../../components';
import { LIMITS, SIZE_SUGGESTIONS } from '../../constants/options';
import { removeItemImage, setItemImage } from '../../services/itemImages';
import { createItem, updateItem } from '../../services/wardrobe';
import { colors, spacing, textStyles } from '../../theme';
import { toFriendlyError } from '../../utils/errors';
import { prepareImageForUpload } from '../../utils/image';
import { showNotice } from '../../utils/confirm';
import { validateItem } from '../../validation';
import { useAuth } from '../auth/AuthContext';
import { ImageField } from './ImageField';
import { useCategories } from './useCategories';

/**
 * Create / edit form for a wardrobe item.
 * mode='create': saves, then opens the new item.
 * mode='edit':   `item` is required; saves, then goes back.
 */
export function ItemForm({ mode = 'create', item = null, onDone }) {
  const router = useRouter();
  const { userId } = useAuth();
  const { categories, loading: categoriesLoading, error: categoriesError, reload } = useCategories();

  const [name, setName] = useState(item?.name || '');
  const [categoryId, setCategoryId] = useState(item?.categoryId || null);
  const [color, setColor] = useState(item?.color || null);
  const [size, setSize] = useState(item?.size || '');
  const [description, setDescription] = useState(item?.description || '');
  // photo: { uri, width } = newly picked file; existingUrl = current signed url
  const [newImage, setNewImage] = useState(null);
  const [imageRemoved, setImageRemoved] = useState(false);

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  const previewUri = newImage ? newImage.uri : imageRemoved ? null : item?.imageUrl || null;

  const reset = () => {
    setName('');
    setCategoryId(null);
    setColor(null);
    setSize('');
    setDescription('');
    setNewImage(null);
    setImageRemoved(false);
    setErrors({});
    setFormError(null);
  };

  const submit = async () => {
    if (saving) return;
    const values = { name, categoryId, color, size, description };
    const result = validateItem(values);
    setErrors(result.errors);
    setFormError(null);
    if (!result.valid) return;

    setSaving(true);
    let savedId = item?.id || null;
    let imageProblem = null;
    let imageProblemCode = null;

    try {
      // 1) the item itself
      if (mode === 'edit') {
        await updateItem(item.id, values);
      } else {
        const created = await createItem(userId, values);
        savedId = created.id;
      }

      // 2) the photo (a failure here must not lose the item that was just saved)
      try {
        if (newImage) {
          const prepared = await prepareImageForUpload(newImage);
          await setItemImage({ userId, itemId: savedId, image: prepared });
        } else if (mode === 'edit' && imageRemoved && item.imagePath) {
          await removeItemImage(item.id);
        }
      } catch (error) {
        imageProblem = toFriendlyError(error, 'The photo could not be saved.');
        imageProblemCode = error.code || null;
      }
    } catch (error) {
      setFormError(toFriendlyError(error, 'Could not save the item.'));
      setSaving(false);
      return;
    }

    setSaving(false);
    if (imageProblem) {
      const notice = imageProblemCode === 'IMAGE_CLEANUP_FAILED'
        ? imageProblem
        : `${imageProblem}\n\nYou can try the photo change again by editing the item.`;
      showNotice(
        imageProblemCode === 'IMAGE_CLEANUP_FAILED'
          ? 'Photo saved with a cleanup warning'
          : 'Item saved, photo change incomplete',
        notice,
      );
    }

    if (mode === 'edit') {
      onDone ? onDone(savedId) : router.back();
    } else {
      reset();
      onDone ? onDone(savedId) : router.push(`/item/${savedId}`);
    }
  };

  if (categoriesLoading && categories.length === 0) {
    return <LoadingIndicator message="Loading categories..." />;
  }

  return (
    <View style={styles.form}>
      <Banner type="error" message={formError} />

      <ImageField
        uri={previewUri}
        loadError={!newImage && !imageRemoved ? item?.imageError : null}
        disabled={saving}
        onPick={(asset) => {
          setNewImage(asset);
          setImageRemoved(false);
        }}
        onRemove={() => {
          setNewImage(null);
          setImageRemoved(true);
        }}
        onError={setFormError}
      />

      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        error={errors.name}
        placeholder="e.g. Navy linen shirt"
        maxLength={LIMITS.itemName}
        autoCapitalize="sentences"
        testID="item-name"
      />

      <View style={styles.group}>
        <Text style={styles.label}>Category</Text>
        {categoriesError ? (
          <Banner type="error" message={categoriesError} actionLabel="Retry" onAction={reload} />
        ) : (
          <View style={styles.chips}>
            {categories.map((category) => (
              <CategoryChip
                key={category.id}
                label={category.name}
                icon={category.icon}
                selected={categoryId === category.id}
                onPress={() => setCategoryId(category.id)}
              />
            ))}
          </View>
        )}
        {errors.category ? <Text style={styles.error}>{errors.category}</Text> : null}
      </View>

      <View style={styles.group}>
        <Text style={styles.label}>Colour</Text>
        <ColorPicker value={color} onChange={setColor} />
      </View>

      <View style={styles.group}>
        <TextField
          label="Size"
          value={size}
          onChangeText={setSize}
          error={errors.size}
          placeholder="e.g. M, 38, 10"
          maxLength={LIMITS.size}
          autoCapitalize="characters"
        />
        <View style={styles.chips}>
          {SIZE_SUGGESTIONS.map((suggestion) => (
            <CategoryChip
              key={suggestion}
              label={suggestion}
              selected={size.trim().toLowerCase() === suggestion.toLowerCase()}
              onPress={() => setSize(suggestion)}
            />
          ))}
        </View>
      </View>

      <TextField
        label="Description (optional)"
        value={description}
        onChangeText={setDescription}
        error={errors.description}
        placeholder="Fabric, brand, where you wear it..."
        multiline
        maxLength={LIMITS.description}
        showCounter
      />

      <PrimaryButton
        title={mode === 'edit' ? 'Save changes' : 'Add to my closet'}
        onPress={submit}
        loading={saving}
        icon={!saving ? <Ionicons name="checkmark" size={18} color={colors.onPrimary} /> : null}
        testID="item-submit"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.xl },
  group: { gap: spacing.sm },
  label: { ...textStyles.label, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  error: { ...textStyles.caption, color: colors.error },
});
