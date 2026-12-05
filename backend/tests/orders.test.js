import { describe, it, expect, vi, beforeEach } from 'vitest';
import crypto from 'crypto';
import request from 'supertest';

// State mock dibuat via vi.hoisted agar bisa dipakai di dalam vi.mock factory.
const h = vi.hoisted(() => {
  const state = { menus: [], orders: [] };

  const exec = (q) => {
    if (q.table === 'menus') {
      const ids = q.inFilter ? q.inFilter.ids : [];
      const data = state.menus.filter((m) => ids.includes(m.id));
      return { data, error: null };
    }

    if (q.table === 'orders') {
      if (q.op === 'insert') {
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

      const filtered = state.orders.filter((o) => {
        const eqMatch = Object.entries(q.eqFilters).every(([col, val]) => o[col] === val);
        if (!eqMatch) return false;
        if (q.ilikeFilter) {
          const needle = q.ilikeFilter.pattern.replace(/%/g, '').toLowerCase();
          const fieldVal = String(o[q.ilikeFilter.col] || '').toLowerCase();
          if (!fieldVal.includes(needle)) return false;
        }
        return true;
      });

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

      const paged = q.rangeBounds
        ? sorted.slice(q.rangeBounds.from, q.rangeBounds.to + 1)
        : sorted;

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
      inFilter: null,
      ilikeFilter: null,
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
      ilike(col, pattern) {
        q.ilikeFilter = { col, pattern };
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

  return { state, supabaseAdmin, createTransaction, getUser };
});

vi.mock('../src/config/supabase.js', () => ({
  supabaseAdmin: h.supabaseAdmin,
  supabaseAuth: {},
}));

vi.mock('../src/config/midtrans.js', () => ({
  getSnapClient: () => ({ createTransaction: h.createTransaction }),
}));

// Nilai env ditetapkan sebelum import app agar config deterministik.
process.env.MIDTRANS_SERVER_KEY = 'SB-Mid-server-test';
process.env.MIDTRANS_CLIENT_KEY = 'SB-Mid-client-test';
process.env.DELIVERY_FEE = '8000';
process.env.DELIVERY_MIN_ORDER = '30000';

const { default: app } = await import('../src/app.js');

const AMERICANO_ID = '11111111-1111-1111-1111-111111111111';
const LOST_SHEEP_ID = '22222222-2222-2222-2222-222222222222';
const SOLD_OUT_ID = '33333333-3333-3333-3333-333333333333';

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
      id: SOLD_OUT_ID,
      name: 'Menu Habis',
      price: 10000,
      category: 'Coffee Based',
      variants: [],
      is_available: false,
    },
  ];
  h.state.orders = [];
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
  beforeEach(seedState);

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
});
