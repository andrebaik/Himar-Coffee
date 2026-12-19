import { describe, it, expect, vi, beforeEach } from 'vitest';
import crypto from 'crypto';
import request from 'supertest';

// State mock dibuat via vi.hoisted agar bisa dipakai di dalam vi.mock factory.
const h = vi.hoisted(() => {
  const state = { menus: [], orders: [], store_settings: [], dining_tables: [], failInsertWith: null };

  const exec = (q) => {
    if (q.table === 'menus') {
      const ids = q.inFilter ? q.inFilter.ids : [];
      const data = state.menus.filter((m) => ids.includes(m.id));
      return { data, error: null };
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

      const rows = state.store_settings.filter((s) =>
        Object.entries(q.eqFilters).every(([col, val]) => s[col] === val)
      );
      return { data: q.isSingle ? rows[0] || null : rows, error: null };
    }

    if (q.table === 'dining_tables') {
      const rows = state.dining_tables.filter((t) =>
        Object.entries(q.eqFilters).every(([col, val]) => t[col] === val)
      );
      return { data: q.isSingle ? rows[0] || null : rows, error: null };
    }

    if (q.table === 'orders') {
      if (q.op === 'insert') {
        if (state.failInsertWith) {
          return { data: null, error: { code: state.failInsertWith.code, message: 'mock insert error' } };
        }
        const row = {
          id: crypto.randomUUID(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ...q.payload,
        };
        state.orders.push(row);
        return { data: row, error: null };
      }

      if (q.op === 'update') {
        const rows = state.orders.filter((o) =>
          Object.entries(q.eqFilters).every(([col, val]) => o[col] === val)
        );
        rows.forEach((o) => Object.assign(o, q.payload));
        return { data: q.selectCols ? rows[0] || null : null, error: null };
      }

      const matchesFilters = (o) => {
        const eqMatch = Object.entries(q.eqFilters).every(([col, val]) => o[col] === val);
        if (!eqMatch) return false;
        if (q.neqFilters.some(({ col, val }) => o[col] === val)) return false;
        if (q.ilikeFilter) {
          const needle = q.ilikeFilter.pattern.replace(/%/g, '').toLowerCase();
          const fieldVal = String(o[q.ilikeFilter.col] || '').toLowerCase();
          if (!fieldVal.includes(needle)) return false;
        }
        if (q.notNullCols.some((col) => o[col] === null || o[col] === undefined)) return false;
        return true;
      };

      if (q.op === 'delete') {
        // Meniru safeupdate Supabase: DELETE tanpa filter ditolak.
        const hasFilter =
          Object.keys(q.eqFilters).length > 0 ||
          q.ilikeFilter ||
          q.notNullCols.length > 0;
        if (!hasFilter) return { data: null, error: { code: '21000', message: 'DELETE requires a WHERE clause' } };
        const hit = state.orders.filter(matchesFilters);
        state.orders = state.orders.filter((o) => !hit.includes(o));
        return {
          data: q.selectCols ? hit.map((o) => ({ id: o.id })) : null,
          count: hit.length,
          error: null,
        };
      }

      const filtered = state.orders.filter(matchesFilters);

      if (q.isSingle) {
        return { data: filtered[0] || null, error: null };
      }

      const sorted = [...filtered];
      if (q.orderBy) {
        const { col, ascending } = q.orderBy;
        sorted.sort((a, b) => {
          if (a[col] === b[col]) return 0;
          return ascending ? (a[col] > b[col] ? 1 : -1) : a[col] < b[col] ? 1 : -1;
        });
      }

      const ranged = q.rangeBounds
        ? sorted.slice(q.rangeBounds.from, q.rangeBounds.to + 1)
        : sorted;
      const paged = q.limitCount != null ? ranged.slice(0, q.limitCount) : ranged;

      return { data: paged, count: sorted.length, error: null };
    }

    return { data: null, error: null };
  };

  const makeBuilder = (table) => {
    const q = {
      table,
      op: null,
      payload: null,
      eqFilters: {},
      neqFilters: [],
      limitCount: null,
      inFilter: null,
      ilikeFilter: null,
      notNullCols: [],
      orderBy: null,
      rangeBounds: null,
      selectCols: null,
      isSingle: false,
    };
    const builder = {
      select(cols) {
        q.selectCols = cols;
        return builder;
      },
      in(col, ids) {
        q.inFilter = { col, ids };
        return builder;
      },
      eq(col, val) {
        q.eqFilters[col] = val;
        return builder;
      },
      neq(col, val) {
        q.neqFilters.push({ col, val });
        return builder;
      },
      limit(n) {
        q.limitCount = n;
        return builder;
      },
      ilike(col, pattern) {
        q.ilikeFilter = { col, pattern };
        return builder;
      },
      not(col, op, val) {
        if (op === 'is' && val === null) q.notNullCols.push(col);
        return builder;
      },
      delete() {
        q.op = 'delete';
        return builder;
      },
      order(col, opts = {}) {
        q.orderBy = { col, ascending: Boolean(opts.ascending) };
        return builder;
      },
      range(from, to) {
        q.rangeBounds = { from, to };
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
  const createTransaction = vi.fn();
  const midtransStatus = vi.fn();

  return { state, supabaseAdmin, createTransaction, midtransStatus, getUser };
});

vi.mock('../src/config/supabase.js', () => ({
  supabaseAdmin: h.supabaseAdmin,
  supabaseAuth: {},
}));

vi.mock('../src/config/midtrans.js', () => ({
  getSnapClient: () => ({ createTransaction: h.createTransaction }),
  getCoreClient: () => ({ transaction: { status: h.midtransStatus } }),
}));

// Nilai env ditetapkan sebelum import app agar config deterministik.
process.env.MIDTRANS_SERVER_KEY = 'SB-Mid-server-test';
process.env.MIDTRANS_CLIENT_KEY = 'SB-Mid-client-test';
process.env.DELIVERY_FEE = '8000';
process.env.DELIVERY_MIN_ORDER = '30000';
process.env.DELIVERY_ENABLED = 'true';
process.env.OUT_OF_TOWN_ENABLED = 'true';
process.env.OUT_OF_TOWN_FEE = '25000';
process.env.OUT_OF_TOWN_MIN_QTY = '36';

const { default: app } = await import('../src/app.js');
const { resetSettingsCache } = await import('../src/services/settingsService.js');

const AMERICANO_ID = '11111111-1111-1111-1111-111111111111';
const LOST_SHEEP_ID = '22222222-2222-2222-2222-222222222222';
const SOLD_OUT_ID = '33333333-3333-3333-3333-333333333333';
const MERRY_GLOSS_ID = '44444444-4444-4444-4444-444444444444';

const seedState = () => {
  h.state.menus = [
    {
      id: AMERICANO_ID,
      name: 'Americano',
      price: 16000,
      category: 'Coffee Based',
      variants: [{ name: 'Cold', extra_price: 2000 }],
      is_available: true,
    },
    {
      id: LOST_SHEEP_ID,
      name: 'The Lost Sheep',
      price: 20000,
      category: 'Signature Coffee',
      variants: [],
      is_available: true,
    },
    {
      id: MERRY_GLOSS_ID,
      name: 'Merry Gloss',
      price: 25000,
      category: 'Signature Coffee',
      variants: [],
      is_available: true,
    },
    {
      id: SOLD_OUT_ID,
      name: 'Menu Habis',
      price: 10000,
      category: 'Coffee Based',
      variants: [],
      is_available: false,
    },
  ];
  h.state.orders = [];
  h.state.store_settings = [];
  h.state.dining_tables = [];
  h.state.failInsertWith = null;
  resetSettingsCache();
};

const baseOrderBody = (overrides = {}) => ({
  items: [{ menu_id: AMERICANO_ID, quantity: 2 }],
  customer_name: 'Budi Santoso',
  customer_phone: '081234567890',
  fulfillment_type: 'pickup',
  ...overrides,
});

describe('POST /api/v1/orders (Checkout Midtrans)', () => {
  beforeEach(() => {
    seedState();
    h.createTransaction.mockReset();
    h.createTransaction.mockResolvedValue({
      token: 'snap-token-test',
      redirect_url: 'https://app.sandbox.midtrans.com/snap/v2/vttoken/snap-token-test',
    });
  });

  it('pickup: subtotal dihitung server-side, tanpa ongkir, snap token dikembalikan', async () => {
    const res = await request(app).post('/api/v1/orders').send(baseOrderBody());

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.order_code).toMatch(/^HIMAR-[A-Z0-9]{8}$/);
    expect(res.body.data.snap_token).toBe('snap-token-test');
    expect(res.body.data.subtotal).toBe(32000);
    expect(res.body.data.delivery_fee).toBe(0);
    expect(res.body.data.total).toBe(32000);
    expect(h.state.orders).toHaveLength(1);
    expect(h.state.orders[0].status).toBe('pending');
    // Harga dari klien (bila dikirim) tidak boleh memengaruhi total
    expect(h.state.orders[0].items[0].unit_price).toBe(16000);
  });

  it('delivery di bawah minimum ditolak dengan pesan sisa nominal', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(
        baseOrderBody({
          items: [{ menu_id: AMERICANO_ID, quantity: 1 }],
          fulfillment_type: 'delivery',
          delivery_address: 'Jl. Merdeka No. 1, Garut',
        })
      );

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toContain('Kurang');
    expect(res.body.error.message).toContain('signature');
  });

  it('delivery: menu signature dihitung ganda sehingga lolos minimum', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(
        baseOrderBody({
          items: [{ menu_id: LOST_SHEEP_ID, quantity: 1 }],
          fulfillment_type: 'delivery',
          delivery_address: 'Jl. Raya Garut No. 10',
        })
      );

    expect(res.status).toBe(201);
    // Subtotal efektif = 20000 x 2 = 40000 >= 30000 (minimum)
    expect(res.body.data.subtotal).toBe(20000);
    expect(res.body.data.delivery_fee).toBe(8000);
    expect(res.body.data.total).toBe(28000);
    expect(h.state.orders[0].items[0].is_signature).toBe(true);
  });

  it('delivery tanpa alamat ditolak 400 VALIDATION_ERROR', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(
        baseOrderBody({
          items: [{ menu_id: LOST_SHEEP_ID, quantity: 2 }],
          fulfillment_type: 'delivery',
        })
      );

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toContain('Alamat');
  });

  it('delivery dengan link Google Maps valid: titik lokasi tersimpan', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(
        baseOrderBody({
          items: [{ menu_id: LOST_SHEEP_ID, quantity: 2 }],
          fulfillment_type: 'delivery',
          delivery_address: 'Jl. Merdeka No. 1, Garut',
          delivery_map_url: 'https://www.google.com/maps?q=-7.150300,107.906500',
        })
      );

    expect(res.status).toBe(201);
    expect(h.state.orders[0].delivery_map_url).toBe('https://www.google.com/maps?q=-7.150300,107.906500');
  });

  it('delivery_map_url bukan URL ditolak 400 VALIDATION_ERROR', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(
        baseOrderBody({
          items: [{ menu_id: LOST_SHEEP_ID, quantity: 2 }],
          fulfillment_type: 'delivery',
          delivery_address: 'Jl. Merdeka No. 1, Garut',
          delivery_map_url: 'bukan-link-maps',
        })
      );

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('pickup tidak menyimpan delivery_map_url meski dikirim', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(
        baseOrderBody({
          items: [{ menu_id: LOST_SHEEP_ID, quantity: 2 }],
          fulfillment_type: 'pickup',
          delivery_map_url: 'https://www.google.com/maps?q=-7.150300,107.906500',
        })
      );

    expect(res.status).toBe(201);
    expect(h.state.orders[0].delivery_map_url).toBeNull();
  });

  it('menu tidak tersedia ditolak 400', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(baseOrderBody({ items: [{ menu_id: SOLD_OUT_ID, quantity: 1 }] }));

    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('Menu Habis');
  });

  it('varian tidak dikenal ditolak 400', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(
        baseOrderBody({
          items: [{ menu_id: AMERICANO_ID, quantity: 1, variant: 'PanasEsTeh' }],
        })
      );

    expect(res.status).toBe(400);
    expect(res.body.error.message).toContain('PanasEsTeh');
  });

  it('validasi Joi: nama kosong dan HP tidak valid ditolak 400', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(baseOrderBody({ customer_name: '', customer_phone: 'abc123' }));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.length).toBeGreaterThanOrEqual(2);
  });

  it('kegagalan Midtrans mengembalikan 503 PAYMENT_UNAVAILABLE', async () => {
    h.createTransaction.mockRejectedValueOnce(new Error('snap down'));

    const res = await request(app).post('/api/v1/orders').send(baseOrderBody());

    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('PAYMENT_UNAVAILABLE');
    // Pesanan yang gagal dibuat transaksinya ditandai failed
    expect(h.state.orders[0].status).toBe('failed');
  });
});

describe('GET /api/v1/orders/:code', () => {
  beforeEach(() => {
    seedState();
    h.midtransStatus.mockReset();
    h.midtransStatus.mockRejectedValue(new Error('tidak dipanggil pada tes ini'));
  });

  it('mengembalikan status pesanan yang ada', async () => {
    h.state.orders.push({
      order_code: 'HIMAR-TEST0001',
      customer_name: 'Budi',
      customer_phone: '081234567890',
      fulfillment_type: 'pickup',
      delivery_address: null,
      note: null,
      items: [],
      subtotal: 32000,
      delivery_fee: 0,
      total: 32000,
      status: 'pending',
      midtrans_payment_type: null,
      created_at: new Date().toISOString(),
      paid_at: null,
    });

    const res = await request(app).get('/api/v1/orders/HIMAR-TEST0001');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('pending');
    expect(res.body.data.order_code).toBe('HIMAR-TEST0001');
  });

  it('kode tidak dikenal mengembalikan 404 NOT_FOUND', async () => {
    const res = await request(app).get('/api/v1/orders/HIMAR-TIDAKADA');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('sinkron status settlement dari Midtrans bila webhook tidak sampai', async () => {
    h.state.orders.push({
      order_code: 'HIMAR-TEST0002',
      customer_name: 'Sari',
      customer_phone: '081234567890',
      fulfillment_type: 'pickup',
      delivery_address: null,
      note: null,
      items: [],
      subtotal: 32000,
      delivery_fee: 0,
      total: 32000,
      status: 'pending',
      midtrans_payment_type: null,
      created_at: new Date().toISOString(),
      paid_at: null,
    });
    h.midtransStatus.mockResolvedValue({
      order_id: 'HIMAR-TEST0002',
      gross_amount: '32000.00',
      transaction_status: 'settlement',
      fraud_status: 'accept',
      transaction_id: 'trx-sync-1',
      payment_type: 'qris',
    });

    const res = await request(app).get('/api/v1/orders/HIMAR-TEST0002');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('paid');
    expect(res.body.data.midtrans_payment_type).toBe('qris');
    expect(h.state.orders.find((o) => o.order_code === 'HIMAR-TEST0002').status).toBe('paid');
  });

  it('tidak menandai paid bila nominal status Midtrans tidak cocok', async () => {
    h.state.orders.push({
      order_code: 'HIMAR-TEST0003',
      customer_name: 'Sari',
      customer_phone: '081234567890',
      fulfillment_type: 'pickup',
      delivery_address: null,
      note: null,
      items: [],
      subtotal: 32000,
      delivery_fee: 0,
      total: 32000,
      status: 'pending',
      midtrans_payment_type: null,
      created_at: new Date().toISOString(),
      paid_at: null,
    });
    h.midtransStatus.mockResolvedValue({
      order_id: 'HIMAR-TEST0003',
      gross_amount: '1000.00',
      transaction_status: 'settlement',
      fraud_status: 'accept',
      transaction_id: 'trx-sync-2',
      payment_type: 'qris',
    });

    const res = await request(app).get('/api/v1/orders/HIMAR-TEST0003');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('pending');
    expect(h.state.orders.find((o) => o.order_code === 'HIMAR-TEST0003').status).toBe('pending');
  });
});

describe('POST /api/v1/payments/notifications (Webhook Midtrans)', () => {
  beforeEach(() => {
    seedState();
    h.state.orders.push({
      id: 'order-internal-1',
      order_code: 'HIMAR-TEST0001',
      customer_name: 'Budi',
      customer_phone: '081234567890',
      fulfillment_type: 'pickup',
      delivery_address: null,
      note: null,
      items: [],
      subtotal: 32000,
      delivery_fee: 0,
      total: 32000,
      status: 'pending',
      midtrans_transaction_id: null,
      midtrans_payment_type: null,
      paid_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  });

  const buildPayload = (overrides = {}) => {
    const payload = {
      order_id: 'HIMAR-TEST0001',
      status_code: '200',
      gross_amount: '32000.00',
      transaction_status: 'settlement',
      fraud_status: 'accept',
      transaction_id: 'txn-123',
      payment_type: 'qris',
      ...overrides,
    };
    payload.signature_key = crypto
      .createHash('sha512')
      .update(
        `${payload.order_id}${payload.status_code}${payload.gross_amount}${process.env.MIDTRANS_SERVER_KEY}`
      )
      .digest('hex');
    return payload;
  };

  it('signature valid + settlement mengubah status menjadi paid', async () => {
    const res = await request(app).post('/api/v1/payments/notifications').send(buildPayload());

    expect(res.status).toBe(200);
    expect(res.body.data.processed).toBe(true);
    expect(res.body.data.status).toBe('paid');
    expect(h.state.orders[0].status).toBe('paid');
    expect(h.state.orders[0].paid_at).toBeTruthy();
    expect(h.state.orders[0].midtrans_payment_type).toBe('qris');
  });

  it('notifikasi tes dari dasbor MAP (tanpa signature) di-ack 200 tanpa mengubah status', async () => {
    const res = await request(app).post('/api/v1/payments/notifications').send({ test: true });

    expect(res.status).toBe(200);
    expect(res.body.data.processed).toBe(false);
    expect(res.body.data.reason).toBe('TEST_OR_INCOMPLETE_PAYLOAD');
    expect(h.state.orders[0].status).toBe('pending');
  });

  it('signature salah tetap 200 tetapi status pesanan tidak berubah', async () => {
    const payload = buildPayload();
    payload.signature_key = 'signature-palsu';

    const res = await request(app).post('/api/v1/payments/notifications').send(payload);

    expect(res.status).toBe(200);
    expect(res.body.data.processed).toBe(false);
    expect(res.body.data.reason).toBe('INVALID_SIGNATURE');
    expect(h.state.orders[0].status).toBe('pending');
  });

  it('nominal tidak sesuai pesanan diabaikan tanpa mengubah status', async () => {
    const payload = buildPayload({ gross_amount: '999999.00' });

    const res = await request(app).post('/api/v1/payments/notifications').send(payload);

    expect(res.status).toBe(200);
    expect(res.body.data.processed).toBe(false);
    expect(res.body.data.reason).toBe('AMOUNT_MISMATCH');
    expect(h.state.orders[0].status).toBe('pending');
  });

  it('order tidak dikenal di-ack 200 tanpa error', async () => {
    const payload = buildPayload({ order_id: 'HIMAR-TIDAKADA' });

    const res = await request(app).post('/api/v1/payments/notifications').send(payload);

    expect(res.status).toBe(200);
    expect(res.body.data.processed).toBe(false);
    expect(res.body.data.reason).toBe('ORDER_NOT_FOUND');
  });

  it('expire mengubah status menjadi expired', async () => {
    const payload = buildPayload({
      status_code: '407',
      transaction_status: 'expire',
    });

    const res = await request(app).post('/api/v1/payments/notifications').send(payload);

    expect(res.status).toBe(200);
    expect(res.body.data.processed).toBe(true);
    expect(res.body.data.status).toBe('expired');
    expect(h.state.orders[0].paid_at).toBeFalsy();
  });
});

describe('Admin Orders Management (/api/v1/admin/orders)', () => {
  const ORDER_PAID_DELIVERY_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const ORDER_PAID_PICKUP_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const ORDER_PENDING_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

  beforeEach(() => {
    seedState();
    const adminEmail = (process.env.ADMIN_EMAILS || 'himar@admin.com').split(',')[0].trim();
    h.getUser.mockResolvedValue({
      data: { user: { id: 'admin-1', email: adminEmail } },
      error: null,
    });

    h.state.orders = [
      {
        id: ORDER_PAID_DELIVERY_ID,
        order_code: 'HIMAR-DLV00001',
        customer_name: 'Rina Garut',
        customer_phone: '081234567890',
        fulfillment_type: 'delivery',
        fulfillment_status: 'waiting',
        delivery_address: 'Jl. Pembangunan No. 12',
        delivery_map_url: 'https://www.google.com/maps?q=-7.21,107.90',
        items: [{ menu_id: LOST_SHEEP_ID, name: 'The Lost Sheep', quantity: 1, unit_price: 32000 }],
        subtotal: 32000,
        delivery_fee: 8000,
        total: 40000,
        status: 'paid',
        midtrans_payment_type: 'qris',
        created_at: '2026-11-27T10:00:00.000Z',
        paid_at: '2026-11-27T10:01:00.000Z',
      },
      {
        id: ORDER_PAID_PICKUP_ID,
        order_code: 'HIMAR-PKP00002',
        customer_name: 'Budi Tarogong',
        customer_phone: '089876543210',
        fulfillment_type: 'pickup',
        fulfillment_status: 'preparing',
        delivery_address: null,
        delivery_map_url: null,
        items: [{ menu_id: AMERICANO_ID, name: 'Americano', quantity: 2, unit_price: 22000 }],
        subtotal: 44000,
        delivery_fee: 0,
        total: 44000,
        status: 'paid',
        midtrans_payment_type: 'gopay',
        created_at: '2026-11-27T09:30:00.000Z',
        paid_at: '2026-11-27T09:31:00.000Z',
      },
      {
        id: ORDER_PENDING_ID,
        order_code: 'HIMAR-PND00003',
        customer_name: 'Citra',
        customer_phone: '081111222333',
        fulfillment_type: 'pickup',
        fulfillment_status: 'waiting',
        delivery_address: null,
        delivery_map_url: null,
        items: [{ menu_id: AMERICANO_ID, name: 'Americano', quantity: 1, unit_price: 22000 }],
        subtotal: 22000,
        delivery_fee: 0,
        total: 22000,
        status: 'pending',
        created_at: '2026-11-27T10:05:00.000Z',
      },
    ];
  });

  it('menolak akses tanpa token admin (401)', async () => {
    const res = await request(app).get('/api/v1/admin/orders');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('mengembalikan daftar pesanan dengan filter status dan pencarian kode', async () => {
    const res = await request(app)
      .get('/api/v1/admin/orders?status=paid&q=HIMAR-DLV')
      .set('Authorization', 'Bearer admin-token');

    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(1);
    expect(res.body.data.items[0].order_code).toBe('HIMAR-DLV00001');
  });

  it('memperbarui progres pemenuhan pesanan delivery yang sudah paid dan terlihat di halaman publik', async () => {
    const patchRes = await request(app)
      .patch(`/api/v1/admin/orders/${ORDER_PAID_DELIVERY_ID}/fulfillment`)
      .set('Authorization', 'Bearer admin-token')
      .send({ fulfillment_status: 'delivering' });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.fulfillment_status).toBe('delivering');

    const publicRes = await request(app).get('/api/v1/orders/HIMAR-DLV00001');
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.data.fulfillment_status).toBe('delivering');
    expect(publicRes.body.data.customer_phone).toBeUndefined();
  });

  it('menolak perubahan progres pemenuhan untuk pesanan yang belum dibayar (pending)', async () => {
    const res = await request(app)
      .patch(`/api/v1/admin/orders/${ORDER_PENDING_ID}/fulfillment`)
      .set('Authorization', 'Bearer admin-token')
      .send({ fulfillment_status: 'preparing' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('menolak status delivering untuk pesanan pickup dan status ready untuk pesanan delivery', async () => {
    const pickupRes = await request(app)
      .patch(`/api/v1/admin/orders/${ORDER_PAID_PICKUP_ID}/fulfillment`)
      .set('Authorization', 'Bearer admin-token')
      .send({ fulfillment_status: 'delivering' });
    expect(pickupRes.status).toBe(400);

    const deliveryRes = await request(app)
      .patch(`/api/v1/admin/orders/${ORDER_PAID_DELIVERY_ID}/fulfillment`)
      .set('Authorization', 'Bearer admin-token')
      .send({ fulfillment_status: 'ready' });
    expect(deliveryRes.status).toBe(400);
  });

  it('membatalkan pesanan pending menjadi cancelled tetapi menolak pembatalan pesanan paid', async () => {
    const cancelPending = await request(app)
      .patch(`/api/v1/admin/orders/${ORDER_PENDING_ID}/cancel`)
      .set('Authorization', 'Bearer admin-token');

    expect(cancelPending.status).toBe(200);
    expect(cancelPending.body.data.status).toBe('cancelled');

    const cancelPaid = await request(app)
      .patch(`/api/v1/admin/orders/${ORDER_PAID_PICKUP_ID}/cancel`)
      .set('Authorization', 'Bearer admin-token');

    expect(cancelPaid.status).toBe(400);
    expect(cancelPaid.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('menghapus satu pesanan dari riwayat', async () => {
    const res = await request(app)
      .delete(`/api/v1/admin/orders/${ORDER_PAID_PICKUP_ID}`)
      .set('Authorization', 'Bearer admin-token');

    expect(res.status).toBe(200);
    expect(res.body.data.deleted).toBe(1);
    expect(h.state.orders).toHaveLength(2);
    expect(h.state.orders.some((o) => o.id === ORDER_PAID_PICKUP_ID)).toBe(false);
  });

  it('menghapus satu pesanan: 404 bila tidak ditemukan, 400 bila id bukan UUID, 401 tanpa login', async () => {
    const notFound = await request(app)
      .delete(`/api/v1/admin/orders/${crypto.randomUUID()}`)
      .set('Authorization', 'Bearer admin-token');
    expect(notFound.status).toBe(404);
    expect(h.state.orders).toHaveLength(3);

    const invalidId = await request(app)
      .delete('/api/v1/admin/orders/abc')
      .set('Authorization', 'Bearer admin-token');
    expect(invalidId.status).toBe(400);

    const unauth = await request(app).delete(`/api/v1/admin/orders/${ORDER_PAID_DELIVERY_ID}`);
    expect(unauth.status).toBe(401);
    expect(h.state.orders).toHaveLength(3);
  });

  it('menghapus seluruh riwayat pesanan tanpa filter (lolos safeupdate)', async () => {
    const res = await request(app)
      .delete('/api/v1/admin/orders')
      .set('Authorization', 'Bearer admin-token');

    expect(res.status).toBe(200);
    expect(res.body.data.deleted).toBe(3);
    expect(h.state.orders).toHaveLength(0);
  });

  it('menghapus riwayat pesanan sesuai filter sehingga pesanan aktif lain tetap aman', async () => {
    const res = await request(app)
      .delete('/api/v1/admin/orders?status=pending')
      .set('Authorization', 'Bearer admin-token');

    expect(res.status).toBe(200);
    expect(res.body.data.deleted).toBe(1);
    expect(h.state.orders.map((o) => o.id)).toEqual([ORDER_PAID_DELIVERY_ID, ORDER_PAID_PICKUP_ID]);
  });

  it('menolak filter hapus yang tidak valid dan menolak akses tanpa token', async () => {
    const invalid = await request(app)
      .delete('/api/v1/admin/orders?status=entah')
      .set('Authorization', 'Bearer admin-token');
    expect(invalid.status).toBe(400);

    const unauth = await request(app).delete('/api/v1/admin/orders');
    expect(unauth.status).toBe(401);
    expect(h.state.orders).toHaveLength(3);
  });
});

describe('Delivery Settings Toggle & Order Luar Kota (v2.6)', () => {
  const ORDER_OOT_PAID_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

  beforeEach(() => {
    seedState();
    h.createTransaction.mockReset();
    h.createTransaction.mockResolvedValue({
      token: 'snap-token-test',
      redirect_url: 'https://app.sandbox.midtrans.com/snap/v2/vttoken/snap-token-test',
    });

    const adminEmail = (process.env.ADMIN_EMAILS || 'himar@admin.com').split(',')[0].trim();
    h.getUser.mockResolvedValue({
      data: { user: { id: 'admin-1', email: adminEmail } },
      error: null,
    });
  });

  it('GET /api/v1/orders/settings mengembalikan konfigurasi default pengiriman', async () => {
    const res = await request(app).get('/api/v1/orders/settings');

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      delivery_enabled: true,
      delivery_fee: 8000,
      delivery_min_order: 30000,
      out_of_town_enabled: true,
      out_of_town_fee: 25000,
      out_of_town_min_qty: 36,
    });
  });

  it('PATCH /api/v1/admin/settings/delivery menolak tanpa token admin (401)', async () => {
    const res = await request(app)
      .patch('/api/v1/admin/settings/delivery')
      .send({ delivery_enabled: false });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('admin mematikan Himar Delivery → order delivery ditolak 400, pickup tetap lolos', async () => {
    const toggleRes = await request(app)
      .patch('/api/v1/admin/settings/delivery')
      .set('Authorization', 'Bearer admin-token')
      .send({ delivery_enabled: false });

    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.data.delivery_enabled).toBe(false);

    const deliveryOrder = await request(app)
      .post('/api/v1/orders')
      .send(
        baseOrderBody({
          items: [{ menu_id: LOST_SHEEP_ID, quantity: 1 }],
          fulfillment_type: 'delivery',
          delivery_address: 'Jl. Patriot No. 12, Garut',
        })
      );

    expect(deliveryOrder.status).toBe(400);
    expect(deliveryOrder.body.error.code).toBe('VALIDATION_ERROR');
    expect(deliveryOrder.body.error.message).toContain('ditutup');

    const pickupOrder = await request(app)
      .post('/api/v1/orders')
      .send(baseOrderBody());

    expect(pickupOrder.status).toBe(201);
  });

  it('out_of_town menolak jika ada menu non-signature meski jumlah >= 36 (400)', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(
        baseOrderBody({
          items: [
            { menu_id: LOST_SHEEP_ID, quantity: 36 },
            { menu_id: AMERICANO_ID, quantity: 1 },
          ],
          fulfillment_type: 'out_of_town',
          delivery_address: 'Jl. Dago No. 10, Bandung, Jawa Barat',
        })
      );

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toContain('Signature Coffee');
    expect(res.body.error.message).toContain('Americano');
  });

  it('out_of_town menolak jika total item Signature kurang dari 3 lusin / 36 item (400)', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(
        baseOrderBody({
          items: [
            { menu_id: LOST_SHEEP_ID, quantity: 20 },
            { menu_id: MERRY_GLOSS_ID, quantity: 15 },
          ],
          fulfillment_type: 'out_of_town',
          delivery_address: 'Jl. Dago No. 10, Bandung, Jawa Barat',
        })
      );

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.message).toContain('3 lusin (36 item)');
    expect(res.body.error.message).toContain('kurang 1 item');
  });

  it('out_of_town menolak jika alamat kosong (400)', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(
        baseOrderBody({
          items: [{ menu_id: LOST_SHEEP_ID, quantity: 36 }],
          fulfillment_type: 'out_of_town',
          delivery_address: '',
        })
      );

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('out_of_town lolos (201) untuk gabungan beberapa menu Signature >= 36 item (3 lusin) + ongkir luar kota', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(
        baseOrderBody({
          items: [
            { menu_id: LOST_SHEEP_ID, quantity: 20 },
            { menu_id: MERRY_GLOSS_ID, quantity: 16 },
          ],
          fulfillment_type: 'out_of_town',
          delivery_address: 'Jl. Dago No. 10, Bandung, Jawa Barat',
        })
      );

    expect(res.status).toBe(201);
    // 20 * 20000 + 16 * 25000 = 400000 + 400000 = 800000
    expect(res.body.data.subtotal).toBe(800000);
    expect(res.body.data.delivery_fee).toBe(25000);
    expect(res.body.data.total).toBe(825000);
  });

  it('out_of_town mendukung pesanan grosir > 50 pcs (mis. 5 lusin / 60 pcs satu menu)', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .send(
        baseOrderBody({
          items: [{ menu_id: LOST_SHEEP_ID, quantity: 60 }],
          fulfillment_type: 'out_of_town',
          delivery_address: 'Jl. Braga No. 5, Bandung, Jawa Barat',
        })
      );

    expect(res.status).toBe(201);
    expect(res.body.data.subtotal).toBe(1200000);
    expect(res.body.data.delivery_fee).toBe(25000);
    expect(res.body.data.total).toBe(1225000);
  });

  it('admin mengubah minimal jumlah & ongkir luar kota dan langsung berlaku saat checkout', async () => {
    const patchRes = await request(app)
      .patch('/api/v1/admin/settings/delivery')
      .set('Authorization', 'Bearer admin-token')
      .send({ out_of_town_min_qty: 24, out_of_town_fee: 30000 });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.out_of_town_min_qty).toBe(24);

    const orderRes = await request(app)
      .post('/api/v1/orders')
      .send(
        baseOrderBody({
          items: [{ menu_id: LOST_SHEEP_ID, quantity: 24 }],
          fulfillment_type: 'out_of_town',
          delivery_address: 'Jl. Asia Afrika No. 1, Bandung',
        })
      );

    expect(orderRes.status).toBe(201);
    expect(orderRes.body.data.subtotal).toBe(480000);
    expect(orderRes.body.data.delivery_fee).toBe(30000);
    expect(orderRes.body.data.total).toBe(510000);
  });

  it('admin fulfillment mengizinkan delivering dan menolak ready untuk pesanan out_of_town', async () => {
    h.state.orders = [
      {
        id: ORDER_OOT_PAID_ID,
        order_code: 'HIMAR-OOT00001',
        customer_name: 'Sari Bandung',
        customer_phone: '081234567890',
        fulfillment_type: 'out_of_town',
        fulfillment_status: 'preparing',
        delivery_address: 'Jl. Dago No. 10, Bandung',
        items: [{ menu_id: LOST_SHEEP_ID, name: 'The Lost Sheep', quantity: 5, unit_price: 20000 }],
        subtotal: 100000,
        delivery_fee: 25000,
        total: 125000,
        status: 'paid',
        created_at: '2026-12-10T10:00:00.000Z',
      },
    ];

    const readyRes = await request(app)
      .patch(`/api/v1/admin/orders/${ORDER_OOT_PAID_ID}/fulfillment`)
      .set('Authorization', 'Bearer admin-token')
      .send({ fulfillment_status: 'ready' });
    expect(readyRes.status).toBe(400);

    const deliveringRes = await request(app)
      .patch(`/api/v1/admin/orders/${ORDER_OOT_PAID_ID}/fulfillment`)
      .set('Authorization', 'Bearer admin-token')
      .send({ fulfillment_status: 'delivering' });
    expect(deliveringRes.status).toBe(200);
    expect(deliveringRes.body.data.fulfillment_status).toBe('delivering');
  });
});

describe('Pesan dari meja (dine_in)', () => {
  const TABLE_CODE = 'abcd2345';
  const adminHeader = ['Authorization', 'Bearer admin-token'];

  const dineInBody = (overrides = {}) => {
    const { customer_phone: _omit, ...rest } = baseOrderBody();
    return { ...rest, fulfillment_type: 'dine_in', table_code: TABLE_CODE, ...overrides };
  };

  const paidOrder = (id, code, extra = {}) => ({
    id,
    order_code: code,
    customer_name: 'Tamu',
    customer_phone: null,
    fulfillment_type: 'dine_in',
    fulfillment_status: 'waiting',
    table_number: 5,
    items: [],
    subtotal: 16000,
    delivery_fee: 0,
    total: 16000,
    status: 'paid',
    created_at: '2026-12-13T09:00:00.000Z',
    ...extra,
  });

  beforeEach(() => {
    seedState();
    h.createTransaction.mockReset();
    h.createTransaction.mockResolvedValue({
      token: 'snap-token-test',
      redirect_url: 'https://app.sandbox.midtrans.com/snap/v2/vttoken/snap-token-test',
    });
    h.state.dining_tables = [
      { id: 't-5', number: 5, code: TABLE_CODE, is_active: true },
      { id: 't-9', number: 9, code: 'zzzz9999', is_active: false },
    ];
    const adminEmail = (process.env.ADMIN_EMAILS || 'himar@admin.com').split(',')[0].trim();
    h.getUser.mockResolvedValue({
      data: { user: { id: 'admin-1', email: adminEmail } },
      error: null,
    });
  });

  it('dine_in dengan kode meja aktif: 201, nomor meja dari database, tanpa ongkir, HP boleh kosong', async () => {
    const res = await request(app).post('/api/v1/orders').send(dineInBody({ table_number: 99 }));

    expect(res.status).toBe(201);
    expect(res.body.data.delivery_fee).toBe(0);
    expect(res.body.data.total).toBe(32000);
    expect(h.state.orders).toHaveLength(1);
    expect(h.state.orders[0]).toMatchObject({
      fulfillment_type: 'dine_in',
      table_number: 5,
      customer_phone: null,
      delivery_address: null,
      delivery_map_url: null,
    });
    const payload = h.createTransaction.mock.calls[0][0];
    expect(payload.customer_details).not.toHaveProperty('phone');
  });

  it('dine_in dengan HP diisi tetap divalidasi formatnya', async () => {
    const bad = await request(app).post('/api/v1/orders').send(dineInBody({ customer_phone: 'abc' }));
    expect(bad.status).toBe(400);

    const ok = await request(app)
      .post('/api/v1/orders')
      .send(dineInBody({ customer_phone: '081234567890' }));
    expect(ok.status).toBe(201);
    expect(h.state.orders[0].customer_phone).toBe('081234567890');
    expect(h.createTransaction.mock.calls[0][0].customer_details.phone).toBe('081234567890');
  });

  it('dine_in tanpa table_code ditolak 400 dengan field table_code', async () => {
    const { table_code: _omit, ...body } = dineInBody();
    const res = await request(app).post('/api/v1/orders').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.details.some((d) => d.field === 'table_code')).toBe(true);
  });

  it('dine_in dengan kode tak dikenal atau meja nonaktif ditolak 400 field table_code', async () => {
    for (const code of ['nokode99', 'zzzz9999']) {
      const res = await request(app).post('/api/v1/orders').send(dineInBody({ table_code: code }));
      expect(res.status).toBe(400);
      expect(res.body.error.message).toBe('QR meja tidak dikenali. Scan ulang QR di mejamu.');
      expect(res.body.error.details.some((d) => d.field === 'table_code')).toBe(true);
    }
    expect(h.state.orders).toHaveLength(0);
    expect(h.createTransaction).not.toHaveBeenCalled();
  });

  it('dine_in ditolak saat sakelar pesan dari meja dimatikan', async () => {
    h.state.store_settings = [{ key: 'delivery', value: { dine_in_enabled: false } }];
    resetSettingsCache();

    const res = await request(app).post('/api/v1/orders').send(dineInBody());

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe(
      'Pesan dari meja sedang ditutup. Silakan pesan langsung di kasir.'
    );
    expect(res.body.error.details.some((d) => d.field === 'fulfillment_type')).toBe(true);
    expect(h.state.orders).toHaveLength(0);
  });

  it('pickup tetap mewajibkan HP dan mengabaikan table_code', async () => {
    const { customer_phone: _omit, ...noPhone } = baseOrderBody({ table_code: TABLE_CODE });
    const missing = await request(app).post('/api/v1/orders').send(noPhone);
    expect(missing.status).toBe(400);
    expect(missing.body.error.details.some((d) => d.field === 'customer_phone')).toBe(true);

    const ok = await request(app)
      .post('/api/v1/orders')
      .send(baseOrderBody({ table_code: TABLE_CODE }));
    expect(ok.status).toBe(201);
    expect(h.state.orders[0]).not.toHaveProperty('table_number');
  });

  it('pickup yang gagal dengan 23514 tetap berpesan luar kota lama', async () => {
    h.state.failInsertWith = { code: '23514' };
    const res = await request(app).post('/api/v1/orders').send(baseOrderBody());
    expect(res.status).toBe(500);
    expect(res.body.error.message).toBe(
      'Skema database orders belum mendukung order luar kota. Jalankan migrasi SQL terbaru di docs/schema.sql terlebih dahulu.'
    );
  });

  it('dine_in saat migrasi belum jalan mengembalikan 500 berpesan migrasi', async () => {
    const { DINE_IN_MIGRATION_MESSAGE } = await import('../src/services/tableService.js');
    for (const code of ['23514', '23502', '42703', 'PGRST204']) {
      h.state.failInsertWith = { code };
      const res = await request(app).post('/api/v1/orders').send(dineInBody());
      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_ERROR');
      expect(res.body.error.message).toBe(DINE_IN_MIGRATION_MESSAGE);
    }
  });

  it('GET /orders/:code memuat table_number', async () => {
    h.state.orders.push(paidOrder('o-1', 'HIMAR-DINE0001', { status: 'pending' }));
    const res = await request(app).get('/api/v1/orders/HIMAR-DINE0001');
    expect(res.status).toBe(200);
    expect(res.body.data.table_number).toBe(5);
  });

  it('GET /admin/orders/active hanya pesanan paid yang belum selesai, urut paid_at terlama', async () => {
    h.state.orders = [
      paidOrder('o-1', 'HIMAR-WAIT0005', { paid_at: '2026-12-13T10:05:00.000Z' }),
      paidOrder('o-2', 'HIMAR-PREP0001', { fulfillment_status: 'preparing', paid_at: '2026-12-13T10:01:00.000Z' }),
      paidOrder('o-3', 'HIMAR-READY003', { fulfillment_status: 'ready', paid_at: '2026-12-13T10:03:00.000Z' }),
      paidOrder('o-4', 'HIMAR-DONE0000', { fulfillment_status: 'completed', paid_at: '2026-12-13T09:00:00.000Z' }),
      paidOrder('o-5', 'HIMAR-PEND0000', { status: 'pending', paid_at: null }),
    ];

    const res = await request(app).get('/api/v1/admin/orders/active').set(...adminHeader);

    expect(res.status).toBe(200);
    expect(res.body.data.items.map((o) => o.order_code)).toEqual([
      'HIMAR-PREP0001',
      'HIMAR-READY003',
      'HIMAR-WAIT0005',
    ]);
    expect(res.body.data.truncated).toBe(false);
    expect(typeof res.body.data.server_time).toBe('string');
    expect(Number.isNaN(Date.parse(res.body.data.server_time))).toBe(false);

    const unauth = await request(app).get('/api/v1/admin/orders/active');
    expect(unauth.status).toBe(401);
  });

  it('GET /admin/orders/active memuat 100 pesanan terbaru dan menandai truncated', async () => {
    h.state.orders = Array.from({ length: 101 }, (_, i) =>
      paidOrder(`o-${i}`, `HIMAR-BULK${String(i).padStart(4, '0')}`, {
        paid_at: new Date(Date.UTC(2026, 11, 13, 10, 0, i)).toISOString(),
      })
    );

    const res = await request(app).get('/api/v1/admin/orders/active').set(...adminHeader);

    expect(res.status).toBe(200);
    const codes = res.body.data.items.map((o) => o.order_code);
    expect(res.body.data.truncated).toBe(true);
    expect(codes).toHaveLength(100);
    expect(codes).not.toContain('HIMAR-BULK0000');
    expect(codes[0]).toBe('HIMAR-BULK0001');
    expect(codes[99]).toBe('HIMAR-BULK0100');
  });

  it('progres dine_in: ready diizinkan, delivering ditolak', async () => {
    h.state.orders = [paidOrder('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'HIMAR-DINE0002')];
    const url = '/api/v1/admin/orders/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1/fulfillment';

    const ready = await request(app).patch(url).set(...adminHeader).send({ fulfillment_status: 'ready' });
    expect(ready.status).toBe(200);
    expect(ready.body.data.fulfillment_status).toBe('ready');

    const delivering = await request(app)
      .patch(url)
      .set(...adminHeader)
      .send({ fulfillment_status: 'delivering' });
    expect(delivering.status).toBe(400);
  });

  it('filter admin fulfillment_type dine_in diterima', async () => {
    h.state.orders = [
      paidOrder('o-1', 'HIMAR-DINE0003'),
      paidOrder('o-2', 'HIMAR-PICK0003', { fulfillment_type: 'pickup', table_number: null }),
    ];
    const res = await request(app)
      .get('/api/v1/admin/orders?fulfillment_type=dine_in')
      .set(...adminHeader);
    expect(res.status).toBe(200);
    expect(res.body.data.items.map((o) => o.order_code)).toEqual(['HIMAR-DINE0003']);
  });
});
