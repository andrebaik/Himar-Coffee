import { describe, it, expect, vi, beforeEach } from 'vitest';
import crypto from 'crypto';
import request from 'supertest';

// Mock Supabase in-memory untuk tabel gallery_photos (tanpa DB asli).
const h = vi.hoisted(() => {
  const state = { gallery_photos: [], galleryMissing: false };

  const matches = (row, q) => Object.entries(q.eqFilters).every(([col, val]) => row[col] === val);

  const sortRows = (rows, orders) => {
    const sorted = [...rows];
    sorted.sort((a, b) => {
      for (const { col, ascending } of orders) {
        if (a[col] === b[col]) continue;
        const cmp = a[col] < b[col] ? -1 : 1;
        return ascending ? cmp : -cmp;
      }
      return 0;
    });
    return sorted;
  };

  const exec = (q) => {
    if (q.table !== 'gallery_photos') return { data: null, error: null };
    if (state.galleryMissing) return { data: null, error: { code: 'PGRST205', message: 'missing' } };

    if (q.op === 'insert') {
      const now = new Date().toISOString();
      const row = {
        id: crypto.randomUUID(),
        caption: null,
        category: 'kedai',
        sort_order: 0,
        is_visible: true,
        created_at: now,
        updated_at: now,
        ...q.payload,
      };
      state.gallery_photos.push(row);
      return { data: { ...row }, error: null };
    }

    if (q.op === 'update') {
      const rows = state.gallery_photos.filter((r) => matches(r, q));
      rows.forEach((r) => Object.assign(r, q.payload));
      return { data: q.isSingle ? (rows[0] ? { ...rows[0] } : null) : rows, error: null };
    }

    if (q.op === 'delete') {
      state.gallery_photos = state.gallery_photos.filter((r) => !matches(r, q));
      return { data: null, error: null };
    }

    let rows = state.gallery_photos.filter((r) => matches(r, q));
    if (q.orders.length) rows = sortRows(rows, q.orders);
    if (q.limit != null) rows = rows.slice(0, q.limit);
    rows = rows.map((r) => ({ ...r }));
    return { data: q.isSingle ? rows[0] || null : rows, error: null };
  };

  const makeBuilder = (table) => {
    const q = { table, op: null, payload: null, eqFilters: {}, orders: [], limit: null, isSingle: false };
    const builder = {
      select() { return builder; },
      eq(col, val) { q.eqFilters[col] = val; return builder; },
      order(col, opts = {}) { q.orders.push({ col, ascending: opts.ascending !== false }); return builder; },
      limit(n) { q.limit = n; return builder; },
      insert(payload) { q.op = 'insert'; q.payload = payload; return builder; },
      update(payload) { q.op = 'update'; q.payload = payload; return builder; },
      delete() { q.op = 'delete'; return builder; },
      maybeSingle() { q.isSingle = true; return builder; },
      single() { q.isSingle = true; return builder; },
      then(resolve, reject) {
        return Promise.resolve().then(() => exec(q)).then(resolve, reject);
      },
    };
    return builder;
  };

  const getUser = vi.fn();
  const supabaseAdmin = { from: (table) => makeBuilder(table), auth: { getUser } };
  const deleteImage = vi.fn(async () => {});
  return { state, supabaseAdmin, getUser, deleteImage };
});

vi.mock('../src/config/supabase.js', () => ({
  supabaseAdmin: h.supabaseAdmin,
  supabaseAuth: {},
}));

vi.mock('../src/services/uploadService.js', () => ({
  uploadImage: vi.fn(),
  deleteImage: h.deleteImage,
}));

const { default: app } = await import('../src/app.js');

const AUTH = { Authorization: 'Bearer token-admin' };
const IMG = 'https://example.supabase.co/storage/v1/object/public/menu-images/gallery/a.jpg';

const seed = (overrides = {}) => {
  const row = {
    id: crypto.randomUUID(),
    image_url: IMG,
    caption: null,
    category: 'kedai',
    sort_order: h.state.gallery_photos.length,
    is_visible: true,
    created_at: new Date(Date.now() - h.state.gallery_photos.length * 1000).toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
  h.state.gallery_photos.push(row);
  return row;
};

beforeEach(() => {
  h.state.gallery_photos = [];
  h.state.galleryMissing = false;
  h.deleteImage.mockClear();
  const adminEmail = (process.env.ADMIN_EMAILS || 'himar@admin.com').split(',')[0].trim();
  h.getUser.mockResolvedValue({ data: { user: { id: 'admin-1', email: adminEmail } }, error: null });
});

describe('GET /api/v1/gallery (publik)', () => {
  it('hanya foto yang terlihat, urut sort_order', async () => {
    const b = seed({ sort_order: 2 });
    const a = seed({ sort_order: 1 });
    seed({ sort_order: 0, is_visible: false });
    const res = await request(app).get('/api/v1/gallery');
    expect(res.status).toBe(200);
    expect(res.body.data.items.map((p) => p.id)).toEqual([a.id, b.id]);
  });

  it('menyaring per kategori', async () => {
    seed({ category: 'kedai' });
    const m = seed({ category: 'menu' });
    const res = await request(app).get('/api/v1/gallery?category=menu');
    expect(res.body.data.items.map((p) => p.id)).toEqual([m.id]);
  });

  it('kategori tak dikenal ditolak 400', async () => {
    const res = await request(app).get('/api/v1/gallery?category=lain');
    expect(res.status).toBe(400);
  });

  it('tabel belum dibuat → daftar kosong, bukan error', async () => {
    h.state.galleryMissing = true;
    const res = await request(app).get('/api/v1/gallery');
    expect(res.status).toBe(200);
    expect(res.body.data.items).toEqual([]);
  });
});

describe('admin galeri', () => {
  it('butuh login admin', async () => {
    const res = await request(app).get('/api/v1/admin/gallery');
    expect(res.status).toBe(401);
  });

  it('GET mengembalikan semua termasuk yang disembunyikan', async () => {
    seed();
    seed({ is_visible: false });
    const res = await request(app).get('/api/v1/admin/gallery').set(AUTH);
    expect(res.status).toBe(200);
    expect(res.body.data.items).toHaveLength(2);
  });

  it('tabel belum dibuat → 503 GALLERY_NOT_READY', async () => {
    h.state.galleryMissing = true;
    const res = await request(app).get('/api/v1/admin/gallery').set(AUTH);
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('GALLERY_NOT_READY');
    expect(res.body.error.message).toBe('Tabel galeri belum dibuat. Jalankan migrasi galeri dulu.');
  });

  it('POST tanpa image_url ditolak 400', async () => {
    const res = await request(app).post('/api/v1/admin/gallery').set(AUTH).send({ caption: 'x' });
    expect(res.status).toBe(400);
  });

  it('POST caption 121 karakter ditolak 400', async () => {
    const res = await request(app)
      .post('/api/v1/admin/gallery')
      .set(AUTH)
      .send({ image_url: IMG, caption: 'a'.repeat(121) });
    expect(res.status).toBe(400);
  });

  it('POST caption kosong disimpan null, kategori default kedai, sort_order = max+1', async () => {
    seed({ sort_order: 4 });
    const res = await request(app)
      .post('/api/v1/admin/gallery')
      .set(AUTH)
      .send({ image_url: IMG, caption: '   ' });
    expect(res.status).toBe(201);
    expect(res.body.data.caption).toBeNull();
    expect(res.body.data.category).toBe('kedai');
    expect(res.body.data.sort_order).toBe(5);
  });

  it('POST kategori menu dan caption di-trim', async () => {
    const res = await request(app)
      .post('/api/v1/admin/gallery')
      .set(AUTH)
      .send({ image_url: IMG, caption: '  Merry Gloss  ', category: 'menu' });
    expect(res.status).toBe(201);
    expect(res.body.data.caption).toBe('Merry Gloss');
    expect(res.body.data.category).toBe('menu');
    expect(res.body.data.sort_order).toBe(0);
  });

  it('PUT body kosong ditolak 400', async () => {
    const p = seed();
    const res = await request(app).put(`/api/v1/admin/gallery/${p.id}`).set(AUTH).send({});
    expect(res.status).toBe(400);
  });

  it('PUT id tak dikenal → 404', async () => {
    const res = await request(app)
      .put(`/api/v1/admin/gallery/${crypto.randomUUID()}`)
      .set(AUTH)
      .send({ is_visible: false });
    expect(res.status).toBe(404);
  });

  it('PUT menyembunyikan foto', async () => {
    const p = seed();
    const res = await request(app).put(`/api/v1/admin/gallery/${p.id}`).set(AUTH).send({ is_visible: false });
    expect(res.status).toBe(200);
    expect(h.state.gallery_photos[0].is_visible).toBe(false);
  });

  it('DELETE menghapus baris dan gambar storage', async () => {
    const p = seed();
    const res = await request(app).delete(`/api/v1/admin/gallery/${p.id}`).set(AUTH);
    expect(res.status).toBe(200);
    expect(h.state.gallery_photos).toHaveLength(0);
    expect(h.deleteImage).toHaveBeenCalledWith(IMG);
  });

  it('DELETE id tak dikenal → 404', async () => {
    const res = await request(app).delete(`/api/v1/admin/gallery/${crypto.randomUUID()}`).set(AUTH);
    expect(res.status).toBe(404);
    expect(h.deleteImage).not.toHaveBeenCalled();
  });

  it('PUT order: id tak dikenal → 400 dan urutan tidak berubah', async () => {
    const a = seed({ sort_order: 0 });
    const b = seed({ sort_order: 1 });
    const res = await request(app)
      .put('/api/v1/admin/gallery/order')
      .set(AUTH)
      .send({ ids: [b.id, crypto.randomUUID(), a.id] });
    expect(res.status).toBe(400);
    expect(h.state.gallery_photos.map((p) => p.sort_order)).toEqual([0, 1]);
  });

  it('PUT order: id duplikat → 400', async () => {
    const a = seed();
    const res = await request(app).put('/api/v1/admin/gallery/order').set(AUTH).send({ ids: [a.id, a.id] });
    expect(res.status).toBe(400);
  });

  it('PUT order: daftar tidak lengkap → 400 dan urutan tidak berubah', async () => {
    const a = seed({ sort_order: 0 });
    const b = seed({ sort_order: 1 });
    const res = await request(app).put('/api/v1/admin/gallery/order').set(AUTH).send({ ids: [b.id] });
    expect(res.status).toBe(400);
    expect(h.state.gallery_photos.map((p) => p.sort_order)).toEqual([0, 1]);
    expect(a.sort_order).toBe(0);
  });

  it('DELETE tidak menyentuh file di luar folder gallery/ (mis. foto menu)', async () => {
    const menuImg = 'https://example.supabase.co/storage/v1/object/public/menu-images/menus/kopi.jpg';
    const p = seed({ image_url: menuImg });
    const res = await request(app).delete(`/api/v1/admin/gallery/${p.id}`).set(AUTH);
    expect(res.status).toBe(200);
    expect(h.state.gallery_photos).toHaveLength(0);
    expect(h.deleteImage).not.toHaveBeenCalled();
  });

  it('PUT order: sort_order mengikuti indeks', async () => {
    const a = seed({ sort_order: 0 });
    const b = seed({ sort_order: 1 });
    const c = seed({ sort_order: 2 });
    const res = await request(app)
      .put('/api/v1/admin/gallery/order')
      .set(AUTH)
      .send({ ids: [c.id, a.id, b.id] });
    expect(res.status).toBe(200);
    expect(res.body.data.items.map((p) => p.id)).toEqual([c.id, a.id, b.id]);
  });
});
