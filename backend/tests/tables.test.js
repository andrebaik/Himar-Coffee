import { describe, it, expect, vi, beforeEach } from 'vitest';
import crypto from 'crypto';
import request from 'supertest';

// State mock dibuat via vi.hoisted agar bisa dipakai di dalam vi.mock factory.
const h = vi.hoisted(() => {
  const state = { dining_tables: [], store_settings: [], tablesMissing: false };

  const matches = (row, q) => Object.entries(q.eqFilters).every(([col, val]) => row[col] === val);

  const exec = (q) => {
    if (q.table === 'dining_tables') {
      if (state.tablesMissing) return { data: null, error: { code: '42P01', message: 'missing' } };

      if (q.op === 'insert') {
        const dupe = state.dining_tables.some(
          (t) => t.number === q.payload.number || t.code === q.payload.code
        );
        if (dupe) return { data: null, error: { code: '23505', message: 'duplicate' } };
        const row = {
          id: crypto.randomUUID(),
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ...q.payload,
        };
        state.dining_tables.push(row);
        return { data: row, error: null };
      }

      if (q.op === 'update') {
        if (
          q.payload.code &&
          state.dining_tables.some((t) => t.code === q.payload.code)
        ) {
          return { data: null, error: { code: '23505', message: 'duplicate' } };
        }
        const rows = state.dining_tables.filter((t) => matches(t, q));
        rows.forEach((t) => Object.assign(t, q.payload));
        return { data: q.isSingle ? rows[0] || null : rows, error: null };
      }

      const rows = state.dining_tables.filter((t) => matches(t, q));
      if (q.orderBy) {
        const { col, ascending } = q.orderBy;
        rows.sort((a, b) => (ascending ? a[col] - b[col] : b[col] - a[col]));
      }
      return { data: q.isSingle ? rows[0] || null : rows, error: null };
    }

    if (q.table === 'store_settings') {
      if (q.op === 'upsert') {
        const idx = state.store_settings.findIndex((s) => s.key === q.payload.key);
        if (idx >= 0) {
          state.store_settings[idx] = { ...state.store_settings[idx], ...q.payload };
        } else {
          state.store_settings.push({ ...q.payload });
        }
        return { data: q.payload, error: null };
      }
      const rows = state.store_settings.filter((s) => matches(s, q));
      return { data: q.isSingle ? rows[0] || null : rows, error: null };
    }

    return { data: null, error: null };
  };

  const makeBuilder = (table) => {
    const q = {
      table,
      op: null,
      payload: null,
      eqFilters: {},
      orderBy: null,
      isSingle: false,
    };
    const builder = {
      select() {
        return builder;
      },
      eq(col, val) {
        q.eqFilters[col] = val;
        return builder;
      },
      order(col, opts = {}) {
        q.orderBy = { col, ascending: Boolean(opts.ascending) };
        return builder;
      },
      insert(payload) {
        q.op = 'insert';
        q.payload = payload;
        return builder;
      },
      update(payload) {
        q.op = 'update';
        q.payload = payload;
        return builder;
      },
      upsert(payload) {
        q.op = 'upsert';
        q.payload = payload;
        return builder;
      },
      maybeSingle() {
        q.isSingle = true;
        return builder;
      },
      single() {
        q.isSingle = true;
        return builder;
      },
      then(resolve, reject) {
        let result;
        try {
          result = exec(q);
        } catch (err) {
          return Promise.reject(err).then(resolve, reject);
        }
        return Promise.resolve(result).then(resolve, reject);
      },
    };
    return builder;
  };

  const getUser = vi.fn();
  const supabaseAdmin = {
    from: (table) => makeBuilder(table),
    auth: { getUser },
  };

  return { state, supabaseAdmin, getUser };
});

vi.mock('../src/config/supabase.js', () => ({
  supabaseAdmin: h.supabaseAdmin,
  supabaseAuth: {},
}));

process.env.DINE_IN_ENABLED = 'true';

const { default: app } = await import('../src/app.js');
const { resetSettingsCache } = await import('../src/services/settingsService.js');
const { generateTableCode, DINE_IN_MIGRATION_MESSAGE } = await import(
  '../src/services/tableService.js'
);

const CODE_RE = /^[abcdefghjkmnpqrstuvwxyz23456789]{8}$/;
const AUTH = { Authorization: 'Bearer token-admin' };

const seedTable = (overrides = {}) => {
  const row = {
    id: crypto.randomUUID(),
    number: 5,
    code: 'abcd2345',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
  h.state.dining_tables.push(row);
  return row;
};

beforeEach(() => {
  h.state.dining_tables = [];
  h.state.store_settings = [];
  h.state.tablesMissing = false;
  resetSettingsCache();
  const adminEmail = (process.env.ADMIN_EMAILS || 'himar@admin.com').split(',')[0].trim();
  h.getUser.mockResolvedValue({
    data: { user: { id: 'admin-1', email: adminEmail } },
    error: null,
  });
});

describe('generateTableCode', () => {
  it('menghasilkan 8 karakter dari alfabet tanpa i, l, o, 0, 1', () => {
    for (let i = 0; i < 500; i += 1) {
      expect(generateTableCode()).toMatch(CODE_RE);
    }
  });
});

describe('GET /api/v1/tables/:code', () => {
  it('mengembalikan nomor meja dan status buka untuk meja aktif', async () => {
    seedTable();
    const res = await request(app).get('/api/v1/tables/abcd2345');
    expect(res.status).toBe(200);
    expect(res.body.data.table_number).toBe(5);
    expect(res.body.data.dine_in_enabled).toBe(true);
  });

  it('kode huruf besar tetap dikenali', async () => {
    seedTable();
    const res = await request(app).get('/api/v1/tables/ABCD2345');
    expect(res.status).toBe(200);
    expect(res.body.data.table_number).toBe(5);
  });

  it('kode tak dikenal, meja nonaktif, dan format salah ditolak 404 NOT_FOUND', async () => {
    seedTable({ number: 6, code: 'nonaktif', is_active: false });
    for (const code of ['zzzz9999', 'nonaktif', 'ab!']) {
      const res = await request(app).get(`/api/v1/tables/${code}`);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
      expect(res.body.error.message).toBe('QR meja tidak dikenali');
    }
  });

  it('sakelar pesan dari meja dimatikan: tetap 200 dengan dine_in_enabled false', async () => {
    seedTable();
    h.state.store_settings = [{ key: 'delivery', value: { dine_in_enabled: false } }];
    const res = await request(app).get('/api/v1/tables/abcd2345');
    expect(res.status).toBe(200);
    expect(res.body.data.dine_in_enabled).toBe(false);
  });

  it('tabel dining_tables belum ada: publik 404, admin 500 dengan pesan migrasi', async () => {
    h.state.tablesMissing = true;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const pub = await request(app).get('/api/v1/tables/abcd2345');
    expect(pub.status).toBe(404);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();

    const admin = await request(app).get('/api/v1/admin/tables').set(AUTH);
    expect(admin.status).toBe(500);
    expect(admin.body.error.message).toBe(DINE_IN_MIGRATION_MESSAGE);
  });
});

describe('Admin /api/v1/admin/tables', () => {
  it('endpoint admin meja menolak tanpa token (401)', async () => {
    const id = crypto.randomUUID();
    expect((await request(app).get('/api/v1/admin/tables')).status).toBe(401);
    expect((await request(app).put('/api/v1/admin/tables').send({ count: 2 })).status).toBe(401);
    expect((await request(app).post(`/api/v1/admin/tables/${id}/regenerate`)).status).toBe(401);
  });

  it('PUT /admin/tables count 3 dari kosong membuat meja 1..3 aktif dengan kode unik', async () => {
    const res = await request(app).put('/api/v1/admin/tables').set(AUTH).send({ count: 3 });
    expect(res.status).toBe(200);
    const { items } = res.body.data;
    expect(items.map((t) => t.number)).toEqual([1, 2, 3]);
    expect(items.every((t) => t.is_active)).toBe(true);
    expect(new Set(items.map((t) => t.code)).size).toBe(3);
    items.forEach((t) => expect(t.code).toMatch(CODE_RE));
  });

  it('menurunkan jumlah menonaktifkan meja, menaikkan lagi memakai kode lama', async () => {
    const first = await request(app).put('/api/v1/admin/tables').set(AUTH).send({ count: 3 });
    const code3 = first.body.data.items[2].code;

    const down = await request(app).put('/api/v1/admin/tables').set(AUTH).send({ count: 2 });
    expect(down.body.data.items.find((t) => t.number === 3).is_active).toBe(false);
    expect((await request(app).get(`/api/v1/tables/${code3}`)).status).toBe(404);

    const up = await request(app).put('/api/v1/admin/tables').set(AUTH).send({ count: 3 });
    const t3 = up.body.data.items.find((t) => t.number === 3);
    expect(t3.is_active).toBe(true);
    expect(t3.code).toBe(code3);
    expect((await request(app).get(`/api/v1/tables/${code3}`)).status).toBe(200);
  });

  it('count 0 menonaktifkan semua meja', async () => {
    await request(app).put('/api/v1/admin/tables').set(AUTH).send({ count: 3 });
    const res = await request(app).put('/api/v1/admin/tables').set(AUTH).send({ count: 0 });
    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(3);
    expect(res.body.data.items.every((t) => t.is_active === false)).toBe(true);
  });

  it('jumlah meja di luar 0..100 ditolak 400', async () => {
    for (const count of [-1, 101, 'abc']) {
      const res = await request(app).put('/api/v1/admin/tables').set(AUTH).send({ count });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('regenerate mengganti kode dan kode lama tidak berlaku', async () => {
    const t = seedTable();
    const res = await request(app)
      .post(`/api/v1/admin/tables/${t.id}/regenerate`)
      .set(AUTH);
    expect(res.status).toBe(200);
    expect(res.body.data.code).not.toBe('abcd2345');
    expect(res.body.data.code).toMatch(CODE_RE);
    expect((await request(app).get('/api/v1/tables/abcd2345')).status).toBe(404);
    expect((await request(app).get(`/api/v1/tables/${res.body.data.code}`)).status).toBe(200);
  });

  it('regenerate id tak dikenal 404, id bukan UUID 400', async () => {
    const missing = await request(app)
      .post(`/api/v1/admin/tables/${crypto.randomUUID()}/regenerate`)
      .set(AUTH);
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');

    const bad = await request(app).post('/api/v1/admin/tables/bukan-uuid/regenerate').set(AUTH);
    expect(bad.status).toBe(400);
  });
});

describe('Sakelar dine_in_enabled di pengaturan', () => {
  it('GET /orders/settings memuat dine_in_enabled default true dan PATCH admin bisa mematikannya', async () => {
    const before = await request(app).get('/api/v1/orders/settings');
    expect(before.body.data.dine_in_enabled).toBe(true);

    const patch = await request(app)
      .patch('/api/v1/admin/settings/delivery')
      .set(AUTH)
      .send({ dine_in_enabled: false });
    expect(patch.status).toBe(200);
    expect(patch.body.data.dine_in_enabled).toBe(false);

    const after = await request(app).get('/api/v1/orders/settings');
    expect(after.body.data.dine_in_enabled).toBe(false);
  });
});
