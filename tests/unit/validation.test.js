import {
  validateEmail,
  validateItem,
  validateLogin,
  validateOutfit,
  validatePassword,
  validateRegistration,
} from '../../src/validation';

describe('auth validation', () => {
  test('email', () => {
    expect(validateEmail('')).toBeTruthy();
    expect(validateEmail('nope')).toBeTruthy();
    expect(validateEmail(' a@b.co ')).toBeNull();
  });
  test('password length', () => {
    expect(validatePassword('1234567')).toBeTruthy();
    expect(validatePassword('12345678')).toBeNull();
  });
  test('login', () => {
    expect(validateLogin({ email: 'a@b.co', password: 'x' }).valid).toBe(true);
    expect(validateLogin({ email: '', password: '' }).errors).toHaveProperty('email');
  });
  test('registration checks matching passwords and name', () => {
    const ok = { displayName: 'Ann', email: 'a@b.co', password: 'password1', confirmPassword: 'password1' };
    expect(validateRegistration(ok).valid).toBe(true);
    expect(validateRegistration({ ...ok, confirmPassword: 'x' }).errors.confirmPassword).toBeTruthy();
    expect(validateRegistration({ ...ok, displayName: ' ' }).errors.displayName).toBeTruthy();
  });
});

describe('item validation', () => {
  test('requires name and category', () => {
    const r = validateItem({ name: ' ', categoryId: null });
    expect(r.valid).toBe(false);
    expect(r.errors).toHaveProperty('name');
    expect(r.errors).toHaveProperty('category');
  });
  test('limits', () => {
    expect(validateItem({ name: 'x'.repeat(81), categoryId: 'c' }).errors.name).toBeTruthy();
    expect(validateItem({ name: 'Shirt', categoryId: 'c', description: 'x'.repeat(501) }).errors.description).toBeTruthy();
    expect(validateItem({ name: 'Shirt', categoryId: 'c' }).valid).toBe(true);
  });
});

describe('outfit validation', () => {
  test('needs name and 2-12 unique items', () => {
    expect(validateOutfit({ name: '', itemIds: ['a', 'b'] }).errors.name).toBeTruthy();
    expect(validateOutfit({ name: 'x', itemIds: ['a'] }).errors.items).toBeTruthy();
    expect(validateOutfit({ name: 'x', itemIds: ['a', 'a'] }).errors.items).toBeTruthy();
    expect(validateOutfit({ name: 'x', itemIds: Array.from({ length: 13 }, (_, i) => `i${i}`) }).errors.items).toBeTruthy();
    expect(validateOutfit({ name: 'x', itemIds: ['a', 'b'] }).valid).toBe(true);
  });
});
