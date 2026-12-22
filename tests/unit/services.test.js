// Verifies the service layer talks to Supabase the way our database + RLS expect,
// using a fake client (no network).
jest.mock('../../src/services/supabase', () => ({ getSupabase: jest.fn() }));
jest.mock('../../src/config/env', () => ({
  IMAGE_BUCKET: 'wardrobe-images',
  SIGNED_URL_TTL_SECONDS: 3600,
  isSupabaseConfigured: true,
  configProblem: null,
  supabaseConfig: { url: 'https://x.supabase.co', key: 'k' },
}));

const { getSupabase } = require('../../src/services/supabase');
const outfits = require('../../src/services/outfits');
const outfitPlans = require('../../src/services/outfitPlans');
const outfitWears = require('../../src/services/outfitWears');
const wardrobe = require('../../src/services/wardrobe');
const images = require('../../src/services/itemImages');
const { addCalendarDays, formatDateKey } = require('../../src/utils/calendar');

/** Chainable fake: records calls, resolves to the queued result for the table. */
function fakeClient(results = {}) {
  const calls = [];
  const storage = { uploads: [], removed: [], signed: [] };
  const from = (table) => {
    const builder = { table };
    const record = (name) => (...args) => {
      calls.push({ table, name, args });
      return builder;
    };
    ['select', 'insert', 'update', 'upsert', 'delete', 'eq', 'in', 'order', 'limit', 'gte', 'lte', 'range'].forEach((n) => {
      builder[n] = record(n);
    });
    const resolve = () => {
      const queue = results[table] || [];
      return Promise.resolve(queue.length ? queue.shift() : { data: null, error: null });
    };
    builder.single = () => resolve();
    builder.maybeSingle = () => resolve();
    builder.then = (ok, bad) => resolve().then(ok, bad);
    return builder;
  };
  const client = {
    from,
    storage: {
      from: () => ({
        upload: async (path, body, opts) => { storage.uploads.push({ path, opts }); return { data: { path }, error: results.uploadError || null }; },
        remove: async (paths) => { storage.removed.push(...paths); return { data: [], error: results.removeError || null }; },
        createSignedUrls: async (paths) => {
          storage.signed.push(paths);
          if (results.signedUrlError) return { data: null, error: results.signedUrlError };
          if (results.signedUrlRows) return { data: results.signedUrlRows, error: null };
          return { data: paths.map((p) => ({ path: p, signedUrl: `https://signed/${p}` })), error: null };
        },
      }),
    },
  };
  return { client, calls, storage };
}

describe('outfit service', () => {
  test('createOutfit inserts outfit then linked items with user_id and positions', async () => {
    const f = fakeClient({ outfits: [{ data: { id: 'o1' }, error: null }] });
    getSupabase.mockReturnValue(f.client);
    const id = await outfits.createOutfit('u1', { name: ' Casual ', notes: '', itemIds: ['a', 'b'] });
    expect(id).toBe('o1');
    const outfitInsert = f.calls.find((c) => c.table === 'outfits' && c.name === 'insert');
    expect(outfitInsert.args[0]).toEqual({ user_id: 'u1', name: 'Casual', notes: null });
    const links = f.calls.find((c) => c.table === 'outfit_items' && c.name === 'insert').args[0];
    expect(links).toEqual([
      { outfit_id: 'o1', item_id: 'a', user_id: 'u1', position: 0 },
      { outfit_id: 'o1', item_id: 'b', user_id: 'u1', position: 1 },
    ]);
  });

  test('createOutfit rolls back the outfit when linking items fails', async () => {
    const f = fakeClient({
      outfits: [{ data: { id: 'o1' }, error: null }],
      outfit_items: [{ data: null, error: { code: '23503', message: 'foreign key violation' } }],
    });
    getSupabase.mockReturnValue(f.client);
    await expect(outfits.createOutfit('u1', { name: 'x', itemIds: ['a', 'b'] })).rejects.toThrow();
    expect(f.calls.some((c) => c.table === 'outfits' && c.name === 'delete')).toBe(true);
  });

  test('updateOutfit upserts first, then deletes only removed items', async () => {
    const f = fakeClient({ outfit_items: [{ data: null, error: null }, { data: [{ item_id: 'a' }, { item_id: 'z' }], error: null }] });
    getSupabase.mockReturnValue(f.client);
    await outfits.updateOutfit('o1', 'u1', { name: 'n', notes: null, itemIds: ['a', 'b'] });
    const names = f.calls.filter((c) => c.table === 'outfit_items').map((c) => c.name);
    expect(names.indexOf('upsert')).toBeLessThan(names.indexOf('delete'));
    const del = f.calls.find((c) => c.table === 'outfit_items' && c.name === 'in');
    expect(del.args).toEqual(['item_id', ['z']]);
  });
});

describe('outfit planning service', () => {
  test('assigns a date to an outfit and scopes the row to its owner', async () => {
    const row = {
      id: 'p1',
      user_id: 'u1',
      outfit_id: 'o1',
      plan_date: '2026-12-21',
      created_at: 'created',
      updated_at: 'updated',
    };
    const f = fakeClient({ outfit_plans: [{ data: row, error: null }] });
    getSupabase.mockReturnValue(f.client);

    await expect(outfitPlans.assignOutfitToDate('u1', 'o1', '2026-12-21')).resolves.toEqual({
      id: 'p1',
      userId: 'u1',
      outfitId: 'o1',
      planDate: '2026-12-21',
      createdAt: 'created',
      updatedAt: 'updated',
    });
    expect(f.calls.find((call) => call.name === 'upsert')).toMatchObject({
      table: 'outfit_plans',
      args: [
        { user_id: 'u1', outfit_id: 'o1', plan_date: '2026-12-21' },
        { onConflict: 'user_id,plan_date' },
      ],
    });
  });

  test('changing a date replaces its existing plan instead of duplicating the date', async () => {
    const plan = (id, outfitId) => ({
      id,
      user_id: 'u1',
      outfit_id: outfitId,
      plan_date: '2026-12-21',
    });
    const f = fakeClient({
      outfit_plans: [
        { data: plan('p1', 'o1'), error: null },
        { data: plan('p1', 'o2'), error: null },
      ],
    });
    getSupabase.mockReturnValue(f.client);

    await outfitPlans.assignOutfitToDate('u1', 'o1', '2026-12-21');
    const edited = await outfitPlans.assignOutfitToDate('u1', 'o2', '2026-12-21');

    expect(edited).toMatchObject({ id: 'p1', outfitId: 'o2', planDate: '2026-12-21' });
    expect(f.calls.filter((call) => call.name === 'upsert')).toHaveLength(2);
    expect(f.calls.filter((call) => call.name === 'upsert').every(
      (call) => call.args[1].onConflict === 'user_id,plan_date',
    )).toBe(true);
  });

  test('lists only the requested user and date range', async () => {
    const f = fakeClient({
      outfit_plans: [{ data: [{ id: 'p1', user_id: 'u1', outfit_id: 'o1', plan_date: '2026-12-21' }], error: null }],
    });
    getSupabase.mockReturnValue(f.client);

    const plans = await outfitPlans.listOutfitPlans('u1', {
      startDate: '2026-12-21',
      endDate: '2026-12-27',
    });

    expect(plans).toMatchObject([{ userId: 'u1', outfitId: 'o1', planDate: '2026-12-21' }]);
    expect(f.calls).toEqual(expect.arrayContaining([
      { table: 'outfit_plans', name: 'eq', args: ['user_id', 'u1'] },
      { table: 'outfit_plans', name: 'gte', args: ['plan_date', '2026-12-21'] },
      { table: 'outfit_plans', name: 'lte', args: ['plan_date', '2026-12-27'] },
    ]));
  });

  test('removes a plan only for the specified user and date', async () => {
    const f = fakeClient();
    getSupabase.mockReturnValue(f.client);

    await outfitPlans.removeOutfitPlan('u1', '2026-12-21');

    expect(f.calls.filter((call) => call.name === 'eq')).toEqual([
      { table: 'outfit_plans', name: 'eq', args: ['user_id', 'u1'] },
      { table: 'outfit_plans', name: 'eq', args: ['plan_date', '2026-12-21'] },
    ]);
  });

  test('rejects invalid dates before making a database request', async () => {
    const f = fakeClient();
    getSupabase.mockReturnValue(f.client);

    await expect(outfitPlans.assignOutfitToDate('u1', 'o1', '2026-02-30'))
      .rejects.toThrow(/valid date/);
    expect(f.calls).toHaveLength(0);
  });
});

describe('outfit wear service', () => {
  test('records each saved outfit item once for the selected date', async () => {
    const wornOn = formatDateKey(new Date());
    const f = fakeClient({
      outfit_items: [{ data: [{ item_id: 'i1' }, { item_id: 'i2' }], error: null }],
      outfit_wears: [{ data: null, error: null }],
    });
    getSupabase.mockReturnValue(f.client);

    await expect(outfitWears.recordOutfitWear('u1', 'o1', wornOn)).resolves.toEqual({
      outfitId: 'o1',
      wornOn,
      itemCount: 2,
    });
    const insert = f.calls.find((call) => call.table === 'outfit_wears' && call.name === 'upsert');
    expect(insert.args[0]).toEqual([
      { user_id: 'u1', outfit_id: 'o1', item_id: 'i1', worn_on: wornOn },
      { user_id: 'u1', outfit_id: 'o1', item_id: 'i2', worn_on: wornOn },
    ]);
    expect(insert.args[1]).toEqual({
      onConflict: 'user_id,outfit_id,item_id,worn_on',
      ignoreDuplicates: true,
    });
    expect(f.calls).toContainEqual({ table: 'outfit_items', name: 'eq', args: ['user_id', 'u1'] });
  });

  test('lists wear rows only for the authenticated user', async () => {
    const f = fakeClient({
      outfit_wears: [{
        data: [{ user_id: 'u1', outfit_id: 'o1', item_id: 'i1', worn_on: '2026-12-20' }],
        error: null,
      }],
    });
    getSupabase.mockReturnValue(f.client);

    const rows = await outfitWears.listOutfitWears('u1');

    expect(rows).toMatchObject([{ userId: 'u1', outfitId: 'o1', itemId: 'i1', wornOn: '2026-12-20' }]);
    expect(f.calls).toContainEqual({ table: 'outfit_wears', name: 'eq', args: ['user_id', 'u1'] });
    expect(f.calls).toContainEqual({ table: 'outfit_wears', name: 'range', args: [0, 999] });
  });

  test('rejects future and invalid wear dates before querying Supabase', async () => {
    const f = fakeClient();
    getSupabase.mockReturnValue(f.client);
    const tomorrow = formatDateKey(addCalendarDays(new Date(), 1));

    await expect(outfitWears.recordOutfitWear('u1', 'o1', tomorrow))
      .rejects.toThrow(/today or on a past date/);
    await expect(outfitWears.recordOutfitWear('u1', 'o1', '2026-02-30'))
      .rejects.toThrow(/valid date/);
    expect(f.calls).toHaveLength(0);
  });

  test('does not create a wear log for an outfit with no visible items', async () => {
    const f = fakeClient({ outfit_items: [{ data: [], error: null }] });
    getSupabase.mockReturnValue(f.client);

    await expect(outfitWears.recordOutfitWear('u1', 'empty', formatDateKey(new Date())))
      .rejects.toThrow(/no items/);
    expect(f.calls.some((call) => call.table === 'outfit_wears')).toBe(false);
  });
});

describe('wardrobe service', () => {
  test('createItem sends cleaned columns with user_id', async () => {
    const row = { id: 'i1', user_id: 'u1', name: 'Shirt', category_id: 'c', created_at: 'x', item_images: [] };
    const f = fakeClient({ wardrobe_items: [{ data: row, error: null }] });
    getSupabase.mockReturnValue(f.client);
    const item = await wardrobe.createItem('u1', { name: ' Shirt ', categoryId: 'c', color: '', size: ' M ', description: '' });
    expect(item.id).toBe('i1');
    expect(f.calls.find((c) => c.name === 'insert').args[0]).toEqual({
      name: 'Shirt', category_id: 'c', color: null, size: 'M', description: null, user_id: 'u1',
    });
  });

  test('setFavorite / setArchived persist to the right columns', async () => {
    const f = fakeClient();
    getSupabase.mockReturnValue(f.client);
    await wardrobe.setFavorite('i1', true);
    await wardrobe.setArchived('i1', true);
    const updates = f.calls.filter((c) => c.name === 'update').map((c) => c.args[0]);
    expect(updates).toEqual([{ is_favorite: true }, { is_archived: true }]);
  });

  test('deleteItem removes the image files too', async () => {
    const f = fakeClient({ item_images: [{ data: [{ storage_path: 'u1/i1/a.jpg' }], error: null }] });
    getSupabase.mockReturnValue(f.client);
    await wardrobe.deleteItem('i1');
    expect(f.calls.some((c) => c.table === 'wardrobe_items' && c.name === 'delete')).toBe(true);
    expect(f.storage.removed).toEqual(['u1/i1/a.jpg']);
  });

  test('deleteItem keeps the item when storage removal fails', async () => {
    const f = fakeClient({
      item_images: [{ data: [{ storage_path: 'u1/i1/a.jpg' }], error: null }],
      removeError: { message: 'storage unavailable' },
    });
    getSupabase.mockReturnValue(f.client);
    await expect(wardrobe.deleteItem('i1')).rejects.toThrow(/storage unavailable/);
    expect(f.calls.some((c) => c.table === 'wardrobe_items' && c.name === 'delete')).toBe(false);
  });

  test('database errors become friendly AppErrors', async () => {
    const f = fakeClient({ wardrobe_items: [{ data: null, error: { code: '42501', message: 'new row violates row-level security policy' } }] });
    getSupabase.mockReturnValue(f.client);
    await expect(wardrobe.createItem('u1', { name: 'x', categoryId: 'c' })).rejects.toThrow(/permission/);
  });
});

describe('image service', () => {
  beforeEach(() => images.clearImageCache());

  test('image paths start with the user id and item id', () => {
    const p = images.buildImagePath('user-1', 'item-9', 'jpg');
    expect(p.startsWith('user-1/item-9/')).toBe(true);
    expect(p.endsWith('.jpg')).toBe(true);
  });

  test('setItemImage uploads to the owner folder, inserts a row when none exists', async () => {
    const f = fakeClient({ item_images: [{ data: null, error: null }, { data: null, error: null }] });
    getSupabase.mockReturnValue(f.client);
    const path = await images.setItemImage({ userId: 'u1', itemId: 'i1', image: { arrayBuffer: new ArrayBuffer(4), contentType: 'image/jpeg', extension: 'jpg' } });
    expect(path.startsWith('u1/i1/')).toBe(true);
    expect(f.storage.uploads[0].opts).toMatchObject({ contentType: 'image/jpeg', upsert: false });
    expect(f.calls.find((c) => c.table === 'item_images' && c.name === 'insert').args[0]).toMatchObject({ item_id: 'i1', user_id: 'u1', storage_path: path, is_primary: true });
  });

  test('replacing an image updates the row and deletes the old file', async () => {
    const f = fakeClient({ item_images: [{ data: { id: 'img1', storage_path: 'u1/i1/old.jpg' }, error: null }, { data: null, error: null }] });
    getSupabase.mockReturnValue(f.client);
    await images.setItemImage({ userId: 'u1', itemId: 'i1', image: { arrayBuffer: new ArrayBuffer(4), contentType: 'image/jpeg' } });
    expect(f.calls.some((c) => c.table === 'item_images' && c.name === 'update')).toBe(true);
    expect(f.storage.removed).toContain('u1/i1/old.jpg');
  });

  test('upload is cleaned up if the database write fails', async () => {
    const f = fakeClient({ item_images: [{ data: null, error: null }, { data: null, error: { message: 'boom' } }] });
    getSupabase.mockReturnValue(f.client);
    await expect(images.setItemImage({ userId: 'u1', itemId: 'i1', image: { arrayBuffer: new ArrayBuffer(1), contentType: 'image/jpeg' } })).rejects.toThrow();
    expect(f.storage.removed.length).toBe(1);
  });

  test('upload failure is surfaced and the possible partial upload is cleaned up', async () => {
    const f = fakeClient({
      item_images: [{ data: null, error: null }],
      uploadError: { message: 'storage unavailable' },
    });
    getSupabase.mockReturnValue(f.client);
    await expect(images.setItemImage({
      userId: 'u1',
      itemId: 'i1',
      image: { arrayBuffer: new ArrayBuffer(1), contentType: 'image/jpeg' },
    })).rejects.toThrow(/storage unavailable/);
    expect(f.storage.uploads).toHaveLength(1);
    expect(f.storage.removed).toHaveLength(1);
    expect(f.calls.some((c) => c.table === 'item_images' && c.name === 'insert')).toBe(false);
  });

  test('storage deletion response errors are surfaced', async () => {
    const f = fakeClient({ removeError: { message: 'storage unavailable' } });
    getSupabase.mockReturnValue(f.client);
    await expect(images.removeFiles(['u1/i1/a.jpg'])).rejects.toThrow(/storage unavailable/);
    expect(f.storage.removed).toEqual(['u1/i1/a.jpg']);
  });

  test('image retrieval failures are attached to the item instead of being hidden', async () => {
    const f = fakeClient({ signedUrlError: { message: 'network request failed' } });
    getSupabase.mockReturnValue(f.client);
    const [item] = await images.attachSignedUrls([{ id: 'i1', imagePath: 'u1/i1/a.jpg' }]);
    expect(item.imageUrl).toBeNull();
    expect(item.imageError).toMatch(/internet connection/);
  });

  test('per-image signed URL errors are surfaced', async () => {
    const f = fakeClient({
      signedUrlRows: [{ path: 'u1/i1/a.jpg', signedUrl: null, error: { message: 'permission denied' } }],
    });
    getSupabase.mockReturnValue(f.client);
    const [item] = await images.attachSignedUrls([{ id: 'i1', imagePath: 'u1/i1/a.jpg' }]);
    expect(item.imageUrl).toBeNull();
    expect(item.imageError).toMatch(/permission denied/);
  });

  test('signed urls are cached', async () => {
    const f = fakeClient();
    getSupabase.mockReturnValue(f.client);
    await images.getSignedUrls(['p1']);
    const second = await images.getSignedUrls(['p1', 'p2']);
    expect(f.storage.signed).toEqual([['p1'], ['p2']]);
    expect(second.p1).toBe('https://signed/p1');
  });
});
