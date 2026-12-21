jest.mock('../../src/config/env', () => ({ isSupabaseConfigured: true }));
jest.mock('../../src/services/categories', () => ({ clearCategoryCache: jest.fn() }));
jest.mock('../../src/services/itemImages', () => ({ clearImageCache: jest.fn() }));
jest.mock('../../src/services/profiles', () => ({
  fetchPreferences: jest.fn(),
  fetchProfile: jest.fn(),
  savePreferences: jest.fn(),
  saveProfile: jest.fn(),
}));
jest.mock('../../src/services/supabase', () => ({ getSupabase: jest.fn() }));

const { restoreSession } = require('../../src/features/auth/AuthContext');

describe('session restoration', () => {
  test('returns a restored session', async () => {
    const session = { user: { id: 'user-1' } };
    const auth = { getSession: jest.fn().mockResolvedValue({ data: { session }, error: null }) };

    await expect(restoreSession(auth)).resolves.toBe(session);
  });

  test('returns null only when Supabase confirms there is no saved session', async () => {
    const auth = { getSession: jest.fn().mockResolvedValue({ data: { session: null }, error: null }) };

    await expect(restoreSession(auth)).resolves.toBeNull();
  });

  test('rejects a Supabase session restoration error instead of treating it as signed out', async () => {
    const error = { message: 'Session storage unavailable' };
    const auth = { getSession: jest.fn().mockResolvedValue({ data: { session: null }, error }) };

    await expect(restoreSession(auth)).rejects.toBe(error);
  });

  test('propagates rejected session restoration requests', async () => {
    const error = new Error('Network request failed');
    const auth = { getSession: jest.fn().mockRejectedValue(error) };

    await expect(restoreSession(auth)).rejects.toBe(error);
  });
});
