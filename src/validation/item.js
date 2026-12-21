import { LIMITS } from '../constants/options';

/** Validates the wardrobe item form. Returns { valid, errors }. */
export function validateItem({ name, categoryId, color, size, description }) {
  const errors = {};
  const cleanName = String(name || '').trim();

  if (!cleanName) errors.name = 'Give the item a name.';
  else if (cleanName.length > LIMITS.itemName) {
    errors.name = `Name must be ${LIMITS.itemName} characters or fewer.`;
  }

  if (!categoryId) errors.category = 'Choose a category.';

  if (color && String(color).trim().length > LIMITS.color) {
    errors.color = `Colour must be ${LIMITS.color} characters or fewer.`;
  }
  if (size && String(size).trim().length > LIMITS.size) {
    errors.size = `Size must be ${LIMITS.size} characters or fewer.`;
  }
  if (description && String(description).length > LIMITS.description) {
    errors.description = `Description must be ${LIMITS.description} characters or fewer.`;
  }

  return { valid: Object.keys(errors).length === 0, errors };
}
