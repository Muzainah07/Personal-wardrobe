import { LIMITS } from '../constants/options';

/** Validates the outfit form. Returns { valid, errors }. */
export function validateOutfit({ name, notes, itemIds }) {
  const errors = {};
  const cleanName = String(name || '').trim();
  const ids = Array.isArray(itemIds) ? itemIds : [];

  if (!cleanName) errors.name = 'Give the outfit a name.';
  else if (cleanName.length > LIMITS.outfitName) {
    errors.name = `Name must be ${LIMITS.outfitName} characters or fewer.`;
  }

  if (notes && String(notes).length > LIMITS.outfitNotes) {
    errors.notes = `Notes must be ${LIMITS.outfitNotes} characters or fewer.`;
  }

  if (new Set(ids).size !== ids.length) {
    errors.items = 'An item can only be added once.';
  } else if (ids.length < LIMITS.outfitMinItems) {
    errors.items = `Pick at least ${LIMITS.outfitMinItems} items.`;
  } else if (ids.length > LIMITS.outfitMaxItems) {
    errors.items = `An outfit can have at most ${LIMITS.outfitMaxItems} items.`;
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
