import { IMAGE_BUCKET, SIGNED_URL_TTL_SECONDS } from '../config/env';
import { unwrap } from '../utils/errors';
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
    rows.forEach((row) => {
      if (row.signedUrl && row.path) {
        urlCache.set(row.path, {
          url: row.signedUrl,
          expiresAt: now + SIGNED_URL_TTL_SECONDS * 1000,
        });
      }
    });
  }

  return Object.fromEntries(unique.map((path) => [path, urlCache.get(path)?.url ?? null]));
}

/** Adds `imageUrl` to every item that has an `imagePath`. Never throws: images are optional. */
export async function attachSignedUrls(items) {
  const paths = items.map((item) => item.imagePath).filter(Boolean);
  if (paths.length === 0) return items;
  try {
    const urls = await getSignedUrls(paths);
    return items.map((item) => ({ ...item, imageUrl: item.imagePath ? urls[item.imagePath] : null }));
  } catch {
    return items;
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
    await getSupabase().storage.from(IMAGE_BUCKET).remove(list);
  } catch {
    // Best effort: an orphaned file is invisible (no database row) and private.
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

  await uploadFile(path, image);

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
    await removeFiles([path]); // do not leave an unreferenced upload behind
    throw error;
  }

  if (existing?.storage_path) await removeFiles([existing.storage_path]);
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
  unwrap(
    await supabase.from('item_images').delete().eq('item_id', itemId),
    'Could not remove the image.',
  );
  await removeFiles(rows.map((row) => row.storage_path));
}
