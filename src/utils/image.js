import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { LIMITS } from '../constants/options';
import { AppError } from './errors';
import { base64ToArrayBuffer } from './base64';

const MAX_WIDTH = 1080;

/**
 * Opens the photo library or the camera. Resolves to the picked image ({ uri, width }), or null if
 * the person cancelled. Throws an AppError with a friendly message if permission is denied.
 */
export async function pickImage(source = 'library') {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permission.granted) {
    throw new AppError(
      source === 'camera'
        ? 'Camera permission is needed to take a photo. You can allow it in your phone settings.'
        : 'Photo permission is needed to choose a picture. You can allow it in your phone settings.',
      { code: 'PERMISSION_DENIED' },
    );
  }

  const options = { mediaTypes: ['images'], allowsEditing: true, aspect: [4, 5], quality: 1 };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

  if (result.canceled || !result.assets || result.assets.length === 0) return null;
  const asset = result.assets[0];
  return { uri: asset.uri, width: asset.width };
}

/**
 * Shrinks the photo (max 1080px wide, JPEG 80%) and returns the bytes ready for upload.
 * Keeps uploads small and fast, and well below the 5 MB bucket limit.
 */
export async function prepareImageForUpload({ uri, width }) {
  let result;
  try {
    // Only shrink big photos; never enlarge small ones.
    const actions = !width || width > MAX_WIDTH ? [{ resize: { width: MAX_WIDTH } }] : [];
    result = await ImageManipulator.manipulateAsync(
      uri,
      actions,
      { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG, base64: true },
    );
  } catch (error) {
    throw new AppError('Could not process that image. Please try a different photo.', { cause: error });
  }

  if (!result.base64) {
    throw new AppError('Could not process that image. Please try a different photo.');
  }
  const arrayBuffer = base64ToArrayBuffer(result.base64);
  if (arrayBuffer.byteLength > LIMITS.maxImageBytes) {
    throw new AppError('That image is too large. Try a smaller one.');
  }
  return { arrayBuffer, contentType: 'image/jpeg', extension: 'jpg' };
}
