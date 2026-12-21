import { IMAGE_BUCKET, SIGNED_URL_TTL_SECONDS } from '../config/env';
import { AppError, toFriendlyError, unwrap } from '../utils/errors';
import { getSupabase } from './supabase';

// path -> { url, expiresAt }
const urlCache = new Map();
const REFRESH_MARGIN_MS = 5 * 60 * 1000;

export function clearImageCache() {
  urlCache.clear();
}

/** <user_id>/<item_id>/<timestamp>-<random>.<ext> : the first folder MUST be the user id. */
export function buildImagePath(userId, itemId, extension = 'jpg') {
  const random = Math.random().toString(36).slice(2, 10);
  return `${userId}/${itemId}/${Date.now()}-${random}.${extension}`;
}

/**
 * Returns { [path]: signedUrl | null } for the given storage paths.
 * Bucket is private, so every image is displayed through a short-lived signed URL.
 */
export async function getSignedUrls(paths) {
  const unique = [...new Set((paths || []).filter(Boolean))];
  const now = Date.now();
  const missing = unique.filter((path) => {
    const cached = urlCache.get(path);
    return !cached || cached.expiresAt - now < REFRESH_MARGIN_MS;
  });

  if (missing.length > 0) {
    const result = await getSupabase()
      .storage.from(IMAGE_BUCKET)
      .createSignedUrls(missing, SIGNED_URL_TTL_SECONDS);
    const rows = unwrap(result, 'Could not load images.') || [];
    const failedRows = [];
    rows.forEach((row) => {
      if (!row.error && row.signedUrl && row.path) {
        urlCache.set(row.path, {
          url: row.signedUrl,
          expiresAt: now + SIGNED_URL_TTL_SECONDS * 1000,
        });
      } else {
        failedRows.push(row.error);
      }
    });
    const returnedPaths = new Set(rows.filter((row) => row.signedUrl && row.path).map((row) => row.path));
    const missingPaths = missing.filter((path) => !returnedPaths.has(path));
    if (failedRows.length || missingPaths.length > 0) {
      const message = failedRows[0]
        ? toFriendlyError(failedRows[0], 'Could not load one or more wardrobe photos.')
        : 'Could not load one or more wardrobe photos. Please try again.';
      throw new AppError(message, { cause: failedRows[0], code: 'IMAGE_RETRIEVAL_FAILED' });
    }
  }

  return Object.fromEntries(unique.map((path) => [path, urlCache.get(path)?.url ?? null]));
}

/** Adds signed URLs or an explicit image error without blocking the wardrobe data. */
export async function attachSignedUrls(items) {
  const paths = items.map((item) => item.imagePath).filter(Boolean);
  if (paths.length === 0) return items;

  try {
    const urls = await getSignedUrls(paths);
    return items.map((item) => {
      if (!item.imagePath) return item;
      const imageUrl = urls[item.imagePath] || null;
      return {
        ...item,
        imageUrl,
        imageError: imageUrl ? null : 'Could not load this photo. Please try again or replace it.',
      };
    });
  } catch (error) {
    const message = toFriendlyError(error, 'Could not load this photo. Please try again.');
    return items.map((item) => {
      if (!item.imagePath) return item;
      const cached = urlCache.get(item.imagePath);
      const imageUrl = cached && cached.expiresAt > Date.now() ? cached.url : null;
      return {
        ...item,
        imageUrl,
        imageError: imageUrl ? null : message,
      };
    });
  }
}

async function uploadFile(path, image) {
  const result = await getSupabase()
    .storage.from(IMAGE_BUCKET)
    .upload(path, image.arrayBuffer, { contentType: image.contentType, upsert: false });
  unwrap(result, 'Could not upload the image.');
}

export async function removeFiles(paths) {
  const list = (paths || []).filter(Boolean);
  if (list.length === 0) return;
  try {
    unwrap(
      await getSupabase().storage.from(IMAGE_BUCKET).remove(list),
      'Could not remove the photo from secure storage.',
    );
  } catch (error) {
    throw new AppError(
      toFriendlyError(error, 'Could not remove the photo from secure storage. Please try again.'),
      { cause: error, code: 'STORAGE_DELETE_FAILED' },
    );
  }
  list.forEach((path) => urlCache.delete(path));
}

/**
 * Uploads `image` ({ arrayBuffer, contentType, extension }) and makes it the item's
 * primary image. Replaces (and deletes) a previous image if one exists.
 * Returns the new storage path.
 */
export async function setItemImage({ userId, itemId, image }) {
  const supabase = getSupabase();
  const path = buildImagePath(userId, itemId, image.extension || 'jpg');

  const existingResult = await supabase
    .from('item_images')
    .select('id, storage_path')
    .eq('item_id', itemId)
    .eq('is_primary', true)
    .maybeSingle();
  const existing = unwrap(existingResult, 'Could not check the current image.');

  try {
    await uploadFile(path, image);
  } catch (error) {
    try {
      await removeFiles([path]);
    } catch (cleanupError) {
      throw new AppError(
        `${toFriendlyError(error, 'Could not upload the photo.')} The uploaded file could not be removed from secure storage: ${toFriendlyError(cleanupError, 'please try again later.')}`,
        { cause: error, code: 'IMAGE_ROLLBACK_FAILED' },
      );
    }
    throw error;
  }

  try {
    if (existing) {
      unwrap(
        await supabase.from('item_images').update({ storage_path: path }).eq('id', existing.id),
        'Could not save the image.',
      );
    } else {
      unwrap(
        await supabase
          .from('item_images')
          .insert({ item_id: itemId, user_id: userId, storage_path: path, is_primary: true }),
        'Could not save the image.',
      );
    }
  } catch (error) {
    try {
      await removeFiles([path]);
    } catch (cleanupError) {
      throw new AppError(
        `${toFriendlyError(error, 'Could not save the photo.')} The uploaded file could not be removed from secure storage: ${toFriendlyError(cleanupError, 'please try again later.')}`,
        { cause: error, code: 'IMAGE_ROLLBACK_FAILED' },
      );
    }
    throw error;
  }

  if (existing?.storage_path) {
    try {
      await removeFiles([existing.storage_path]);
    } catch (error) {
      throw new AppError(
        `The new photo was saved, but the previous photo could not be removed from secure storage: ${toFriendlyError(error, 'please try again later.')}`,
        { cause: error, code: 'IMAGE_CLEANUP_FAILED' },
      );
    }
  }
  return path;
}

/** Removes an item's image row and file. */
export async function removeItemImage(itemId) {
  const supabase = getSupabase();
  const rows =
    unwrap(
      await supabase.from('item_images').select('id, storage_path').eq('item_id', itemId),
      'Could not load the image.',
    ) || [];
  if (rows.length === 0) return;
  await removeFiles(rows.map((row) => row.storage_path));
  unwrap(
    await supabase.from('item_images').delete().eq('item_id', itemId),
    'Could not remove the image.',
  );
}
