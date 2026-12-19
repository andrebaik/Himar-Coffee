import crypto from 'crypto';
import { supabaseAdmin } from '../config/supabase.js';
import { config } from '../config/env.js';
import { getSnapClient, getCoreClient } from '../config/midtrans.js';
import { AppError } from '../utils/AppError.js';
import { getDeliverySettings } from './settingsService.js';
import { findActiveTableByCode, DINE_IN_MIGRATION_MESSAGE } from './tableService.js';

const SIGNATURE_CATEGORY = 'Signature Coffee';

const formatRupiah = (num) => 'Rp' + num.toLocaleString('id-ID');

const formatDozenQty = (qty) => {
  if (qty >= 12 && qty % 12 === 0) {
    return `${qty / 12} lusin (${qty} item)`;
  }
  return `${qty} item`;
};

const generateOrderCode = () => {
  const random = crypto.randomBytes(6).toString('hex').toUpperCase().slice(0, 8);
  return `HIMAR-${random}`;
};

/**
 * Validasi item pesanan terhadap database dan hitung harga server-side.
 * Mengembalikan snapshot item + subtotal asli + subtotal efektif
 * (menu signature dihitung ganda untuk uji minimum order delivery).
 */
const resolveItems = async (items) => {
  const menuIds = [...new Set(items.map((i) => i.menu_id))];

  const { data: menus, error } = await supabaseAdmin
    .from('menus')
    .select('id, name, price, category, variants, is_available')
    .in('id', menuIds);

  if (error) {
    throw new AppError('INTERNAL_ERROR', 500, 'Gagal mengambil data menu');
  }

  const menuMap = new Map((menus || []).map((m) => [m.id, m]));

  const snapshot = [];
  let subtotal = 0;
  let effectiveSubtotal = 0;

  for (const item of items) {
    const menu = menuMap.get(item.menu_id);

    if (!menu) {
      throw new AppError('VALIDATION_ERROR', 400, `Menu dengan ID ${item.menu_id} tidak ditemukan`, [
        { field: 'items', message: `Menu dengan ID ${item.menu_id} tidak ditemukan` },
      ]);
    }

    if (!menu.is_available) {
      throw new AppError('VALIDATION_ERROR', 400, `Menu "${menu.name}" saat ini sedang tidak tersedia`, [
        { field: 'items', message: `Menu "${menu.name}" tidak tersedia` },
      ]);
    }

    let unitPrice = menu.price;
    let variantLabel = null;

    if (item.variant && item.variant.trim()) {
      const vName = item.variant.trim();
      const variantList = Array.isArray(menu.variants) ? menu.variants : [];
      const foundVariant = variantList.find((v) => v.name.toLowerCase() === vName.toLowerCase());

      if (!foundVariant) {
        throw new AppError(
          'VALIDATION_ERROR',
          400,
          `Varian "${vName}" tidak ditemukan pada menu "${menu.name}"`,
          [{ field: 'items', message: `Varian "${vName}" tidak valid untuk menu "${menu.name}"` }]
        );
      }

      unitPrice += foundVariant.extra_price || 0;
      variantLabel = foundVariant.name;
    }

    const isSignature = menu.category === SIGNATURE_CATEGORY;
    const lineTotal = unitPrice * item.quantity;

    subtotal += lineTotal;
    effectiveSubtotal += lineTotal * (isSignature ? 2 : 1);

    snapshot.push({
      menu_id: menu.id,
      name: menu.name,
      variant: variantLabel,
      unit_price: unitPrice,
      quantity: item.quantity,
      is_signature: isSignature,
    });
  }

  return { snapshot, subtotal, effectiveSubtotal };
};

/**
 * Aturan pengiriman (amandemen spec 15.3 + v2.6):
 * - delivery (Himar Delivery Garut): harus aktif; subtotal efektif (signature 2x) >= delivery_min_order; alamat wajib.
 * - out_of_town (Order Luar Kota): harus aktif; HANYA item Signature Coffee; total jumlah item >= out_of_town_min_qty (default 36 / 3 lusin); alamat wajib.
 * - pickup: tanpa minimum, tanpa ongkir.
 */
const validateFulfillmentRules = ({
  fulfillmentType,
  snapshot,
  effectiveSubtotal,
  deliveryAddress,
  settings,
}) => {
  if (fulfillmentType === 'delivery') {
    if (!settings.delivery_enabled) {
      throw new AppError(
        'VALIDATION_ERROR',
        400,
        'Layanan Himar Delivery sedang ditutup sementara oleh kedai. Silakan pilih Ambil di Kedai.',
        [{ field: 'fulfillment_type', message: 'Himar Delivery sedang tidak aktif' }]
      );
    }

    const minimum = settings.delivery_min_order;
    if (effectiveSubtotal < minimum) {
      const shortage = minimum - effectiveSubtotal;
      throw new AppError(
        'VALIDATION_ERROR',
        400,
        `Minimum pesanan Himar Delivery adalah ${formatRupiah(minimum)}. Kurang ${formatRupiah(
          shortage
        )} lagi — menu signature dihitung ganda, coba tambah menu signature favoritmu!`,
        [{ field: 'items', message: `Kurang ${formatRupiah(shortage)} dari minimum order delivery` }]
      );
    }

    if (!deliveryAddress || !deliveryAddress.trim()) {
      throw new AppError('VALIDATION_ERROR', 400, 'Alamat pengiriman wajib diisi untuk Himar Delivery', [
        { field: 'delivery_address', message: 'Alamat pengiriman wajib diisi' },
      ]);
    }
    return;
  }

  if (fulfillmentType === 'out_of_town') {
    if (!settings.out_of_town_enabled) {
      throw new AppError(
        'VALIDATION_ERROR',
        400,
        'Layanan Order Luar Kota sedang ditutup sementara oleh kedai.',
        [{ field: 'fulfillment_type', message: 'Order Luar Kota sedang tidak aktif' }]
      );
    }

    const nonSignature = snapshot.filter((item) => !item.is_signature);
    if (nonSignature.length > 0) {
      throw new AppError(
        'VALIDATION_ERROR',
        400,
        `Order Luar Kota hanya berlaku untuk produk Signature Coffee. Hapus menu non-signature berikut: ${nonSignature
          .map((i) => i.name)
          .join(', ')}`,
        [{ field: 'items', message: 'Order Luar Kota hanya untuk produk Signature Coffee' }]
      );
    }

    const totalSignatureQty = snapshot.reduce(
      (acc, item) => acc + (item.is_signature ? item.quantity : 0),
      0
    );
    const minQty = settings.out_of_town_min_qty;
    if (totalSignatureQty < minQty) {
      const shortage = minQty - totalSignatureQty;
      throw new AppError(
        'VALIDATION_ERROR',
        400,
        `Minimum pesanan Order Luar Kota adalah ${formatDozenQty(minQty)} menu Signature Coffee (boleh campur rasa). Saat ini baru ${totalSignatureQty} item — kurang ${shortage} item lagi.`,
        [
          {
            field: 'items',
            message: `Kurang ${shortage} item Signature Coffee dari minimal ${formatDozenQty(minQty)}`,
          },
        ]
      );
    }

    if (!deliveryAddress || !deliveryAddress.trim()) {
      throw new AppError(
        'VALIDATION_ERROR',
        400,
        'Alamat pengiriman lengkap (beserta kota/kabupaten) wajib diisi untuk Order Luar Kota',
        [{ field: 'delivery_address', message: 'Alamat pengiriman luar kota wajib diisi' }]
      );
    }
  }
};

/**
 * Aturan pesan dari meja: sakelar harus aktif dan kode QR harus cocok dengan meja aktif.
 * Mengembalikan nomor meja dari database (nomor kiriman klien diabaikan).
 */
const resolveDineInTable = async ({ tableCode, settings }) => {
  if (!settings.dine_in_enabled) {
    throw new AppError(
      'VALIDATION_ERROR',
      400,
      'Pesan dari meja sedang ditutup. Silakan pesan langsung di kasir.',
      [{ field: 'fulfillment_type', message: 'Pesan dari meja sedang tidak aktif' }]
    );
  }

  const table = await findActiveTableByCode(tableCode);
  if (!table) {
    throw new AppError('VALIDATION_ERROR', 400, 'QR meja tidak dikenali. Scan ulang QR di mejamu.', [
      { field: 'table_code', message: 'QR meja tidak dikenali' },
    ]);
  }
  return table.number;
};

const DINE_IN_SCHEMA_ERROR_CODES = ['23514', '23502', '42703', 'PGRST204'];

/**
 * Buat pesanan baru + transaksi Midtrans Snap.
 */
export const createOrder = async (payload) => {
  const { items, note, customer_name, fulfillment_type, delivery_address, delivery_map_url, table_code } = payload;
  const customerPhone =
    typeof payload.customer_phone === 'string' && payload.customer_phone.trim()
      ? payload.customer_phone.trim()
      : null;
  const isDineIn = fulfillment_type === 'dine_in';

  const [resolved, settings] = await Promise.all([resolveItems(items), getDeliverySettings()]);
  const { snapshot, subtotal, effectiveSubtotal } = resolved;

  validateFulfillmentRules({
    fulfillmentType: fulfillment_type,
    snapshot,
    effectiveSubtotal,
    deliveryAddress: delivery_address,
    settings,
  });

  const tableNumber = isDineIn ? await resolveDineInTable({ tableCode: table_code, settings }) : null;

  const isShipped = fulfillment_type === 'delivery' || fulfillment_type === 'out_of_town';
  const deliveryFee =
    fulfillment_type === 'delivery'
      ? settings.delivery_fee
      : fulfillment_type === 'out_of_town'
        ? settings.out_of_town_fee
        : 0;
  const total = subtotal + deliveryFee;

  const snap = getSnapClient();
  if (!snap) {
    throw new AppError(
      'INTERNAL_ERROR',
      500,
      'Pembayaran belum dikonfigurasi. Silakan hubungi kedai atau pesan via WhatsApp.'
    );
  }

  let order = null;
  for (let attempt = 0; attempt < 3 && !order; attempt += 1) {
    const orderCode = generateOrderCode();
    const { data, error } = await supabaseAdmin
      .from('orders')
      .insert({
        order_code: orderCode,
        customer_name,
        customer_phone: customerPhone,
        fulfillment_type,
        ...(isDineIn ? { table_number: tableNumber } : {}),
        delivery_address: isShipped ? delivery_address.trim() : null,
        delivery_map_url:
          isShipped && delivery_map_url && delivery_map_url.trim()
            ? delivery_map_url.trim()
            : null,
        note: note && note.trim() ? note.trim() : null,
        items: snapshot,
        subtotal,
        delivery_fee: deliveryFee,
        total,
        status: 'pending',
      })
      .select()
      .single();

    if (!error) {
      order = data;
    } else if (isDineIn && DINE_IN_SCHEMA_ERROR_CODES.includes(error.code)) {
      throw new AppError('INTERNAL_ERROR', 500, DINE_IN_MIGRATION_MESSAGE);
    } else if (error.code === '23514') {
      throw new AppError(
        'INTERNAL_ERROR',
        500,
        'Skema database orders belum mendukung order luar kota. Jalankan migrasi SQL terbaru di docs/schema.sql terlebih dahulu.'
      );
    }
  }

  if (!order) {
    throw new AppError('INTERNAL_ERROR', 500, 'Gagal menyimpan pesanan');
  }

  const itemDetails = snapshot.map((item) => ({
    id: item.menu_id,
    price: item.unit_price,
    quantity: item.quantity,
    name: item.variant ? `${item.name} (${item.variant})` : item.name,
  }));

  if (deliveryFee > 0) {
    itemDetails.push({
      id: 'DELIVERY_FEE',
      price: deliveryFee,
      quantity: 1,
      name: fulfillment_type === 'out_of_town' ? 'Ongkir Order Luar Kota' : 'Ongkir Himar Delivery',
    });
  }

  let snapResponse;
  try {
    snapResponse = await snap.createTransaction({
      transaction_details: {
        order_id: order.order_code,
        gross_amount: total,
      },
      item_details: itemDetails,
      customer_details: {
        first_name: customer_name,
        ...(customerPhone ? { phone: customerPhone } : {}),
      },
      credit_card: { secure: false },
    });
  } catch (err) {
    // Transaksi Snap gagal dibuat: tandai pesanan gagal agar tidak menggantung.
    await supabaseAdmin
      .from('orders')
      .update({ status: 'failed', updated_at: new Date().toISOString() })
      .eq('id', order.id);

    throw new AppError(
      'PAYMENT_UNAVAILABLE',
      503,
      'Layanan pembayaran sedang tidak tersedia. Coba lagi sebentar atau pesan via WhatsApp.'
    );
  }

  return {
    order_code: order.order_code,
    snap_token: snapResponse.token,
    redirect_url: snapResponse.redirect_url,
    total,
    subtotal,
    delivery_fee: deliveryFee,
  };
};

// Cegah polling tiap 3 detik membanjiri API status Midtrans untuk order yang sama.
const lastStatusSync = new Map();
const STATUS_SYNC_MIN_INTERVAL_MS = 3000;

/**
 * Sinkronkan status order pending langsung ke Midtrans Get Status API.
 * Webhook tetap jalur utama; ini fallback untuk lokal/ketika notifikasi
 * tidak sampai. Status paid tetap hanya dipasang setelah nominal & order_id cocok.
 */
const syncPendingOrderWithMidtrans = async (order) => {
  if (!order || order.status !== 'pending') return order;
  const core = getCoreClient();
  if (!core) return order;

  const now = Date.now();
  const last = lastStatusSync.get(order.order_code) || 0;
  if (now - last < STATUS_SYNC_MIN_INTERVAL_MS) return order;
  lastStatusSync.set(order.order_code, now);

  try {
    const status = await core.transaction.status(order.order_code);
    if (!status || status.order_id !== order.order_code) return order;

    const notifiedAmount = Math.round(parseFloat(status.gross_amount));
    if (Number.isNaN(notifiedAmount) || notifiedAmount !== order.total) {
      return order;
    }

    const nextStatus = mapTransactionStatus(status.transaction_status, status.fraud_status || 'accept');
    if (nextStatus === order.status) return order;

    const isPaid = nextStatus === 'paid';
    const { data: updated, error } = await supabaseAdmin
      .from('orders')
      .update({
        status: nextStatus,
        midtrans_transaction_id: status.transaction_id || null,
        midtrans_payment_type: status.payment_type || null,
        paid_at: isPaid ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id)
      .select('*')
      .single();

    if (error || !updated) return order;
    return updated;
  } catch {
    // Gagal cek status (mis. offline/404) tidak boleh menggagalkan halaman pesanan.
    return order;
  }
};

/**
 * Ambil status pesanan untuk halaman publik (tanpa data sensitif berlebih).
 */
export const getOrderByCode = async (orderCode) => {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('*')
    .eq('order_code', orderCode)
    .maybeSingle();

  if (error || !data) {
    throw new AppError('NOT_FOUND', 404, 'Pesanan tidak ditemukan');
  }

  const synced = await syncPendingOrderWithMidtrans(data);

  return {
    order_code: synced.order_code,
    customer_name: synced.customer_name,
    fulfillment_type: synced.fulfillment_type,
    fulfillment_status: synced.fulfillment_status || 'waiting',
    table_number: synced.table_number ?? null,
    delivery_address: synced.delivery_address,
    delivery_map_url: synced.delivery_map_url,
    note: synced.note,
    items: synced.items,
    subtotal: synced.subtotal,
    delivery_fee: synced.delivery_fee,
    total: synced.total,
    status: synced.status,
    midtrans_payment_type: synced.midtrans_payment_type,
    created_at: synced.created_at,
    paid_at: synced.paid_at,
  };
};

const escapeIlike = (str) => str.replace(/[%_\\]/g, '\\$&');

const normalizeAdminOrder = (row) => ({
  ...row,
  fulfillment_status: row.fulfillment_status || 'waiting',
});

const applyAdminOrderFilters = (query, { status, fulfillment_type, fulfillment_status, q }) => {
  let filtered = query;

  if (status) {
    filtered = filtered.eq('status', status);
  }
  if (fulfillment_type) {
    filtered = filtered.eq('fulfillment_type', fulfillment_type);
  }
  if (fulfillment_status) {
    filtered = filtered.eq('fulfillment_status', fulfillment_status);
  }
  if (q && q.trim()) {
    const trimmed = q.trim();
    const pattern = `%${escapeIlike(trimmed)}%`;
    if (/^himar[-_]?/i.test(trimmed)) {
      filtered = filtered.ilike('order_code', pattern);
    } else {
      filtered = filtered.ilike('customer_name', pattern);
    }
  }

  return filtered;
};

/**
 * Daftar pesanan untuk panel Admin dengan filter & paginasi.
 */
export const getAdminOrders = async ({
  page = 1,
  limit = 20,
  status,
  fulfillment_type,
  fulfillment_status,
  q,
}) => {
  const offset = (page - 1) * limit;

  let query = supabaseAdmin.from('orders').select('*', { count: 'exact' });
  query = applyAdminOrderFilters(query, { status, fulfillment_type, fulfillment_status, q });

  query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

  const { data, count, error } = await query;

  if (error) {
    if (error.code === '42703' || error.code === 'PGRST204') {
      throw new AppError(
        'INTERNAL_ERROR',
        500,
        'Kolom fulfillment_status belum tersedia di database. Jalankan migrasi SQL di docs/schema.sql terlebih dahulu.'
      );
    }
    throw new AppError('INTERNAL_ERROR', 500, 'Gagal mengambil daftar pesanan');
  }

  return {
    items: (data || []).map(normalizeAdminOrder),
    page,
    limit,
    total: count || 0,
  };
};

/**
 * Hapus riwayat pesanan. `id` = satu pesanan; tanpa id = semua pesanan yang cocok
 * dengan filter (atau seluruh riwayat bila tanpa filter). Supabase menolak DELETE
 * tanpa WHERE (safeupdate), jadi hapus-semua memakai filter id IS NOT NULL.
 */
export const deleteAdminOrders = async ({ id, status, fulfillment_type, fulfillment_status, q } = {}) => {
  let query = supabaseAdmin.from('orders').delete().select('id');

  if (id) {
    query = query.eq('id', id);
  } else {
    query = applyAdminOrderFilters(query, { status, fulfillment_type, fulfillment_status, q });
    if (!status && !fulfillment_type && !fulfillment_status && !(q && q.trim())) {
      query = query.not('id', 'is', null);
    }
  }

  const { data, error } = await query;
  if (error) {
    throw new AppError('INTERNAL_ERROR', 500, 'Gagal menghapus riwayat pesanan');
  }

  return { deleted: Array.isArray(data) ? data.length : 0 };
};

/**
 * Antrean kasir: 100 pesanan lunas terbaru yang belum selesai, ditampilkan dari paid_at terlama.
 * `truncated` true bila ada lebih dari 100 pesanan aktif.
 */
export const getActiveOrders = async () => {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('*')
    .eq('status', 'paid')
    .neq('fulfillment_status', 'completed')
    .order('paid_at', { ascending: false })
    .limit(101);

  if (error) {
    if (error.code === '42703' || error.code === 'PGRST204') {
      throw new AppError('INTERNAL_ERROR', 500, DINE_IN_MIGRATION_MESSAGE);
    }
    throw new AppError('INTERNAL_ERROR', 500, 'Gagal mengambil antrean kasir');
  }

  const rows = data || [];
  return {
    items: rows.slice(0, 100).reverse().map(normalizeAdminOrder),
    server_time: new Date().toISOString(),
    truncated: rows.length > 100,
  };
};

/**
 * Ubah status progres dapur/pengantaran pesanan (hanya untuk pesanan berstatus paid).
 */
export const updateOrderFulfillment = async (orderId, fulfillmentStatus) => {
  const { data: existing, error: fetchError } = await supabaseAdmin
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle();

  if (fetchError || !existing) {
    throw new AppError('NOT_FOUND', 404, 'Pesanan tidak ditemukan');
  }

  if (existing.status !== 'paid') {
    throw new AppError(
      'VALIDATION_ERROR',
      400,
      'Hanya pesanan yang sudah dibayar yang dapat diperbarui progres pemenuhannya',
      [{ field: 'fulfillment_status', message: 'Pesanan belum berstatus paid' }]
    );
  }

  const isShippingOrder =
    existing.fulfillment_type === 'delivery' || existing.fulfillment_type === 'out_of_town';

  if (fulfillmentStatus === 'delivering' && !isShippingOrder) {
    throw new AppError(
      'VALIDATION_ERROR',
      400,
      'Status pengantaran (delivering) hanya berlaku untuk pesanan Himar Delivery atau Order Luar Kota',
      [{ field: 'fulfillment_status', message: 'Pesanan ini bertipe ambil di kedai (pickup)' }]
    );
  }

  if (
    fulfillmentStatus === 'ready' &&
    existing.fulfillment_type !== 'pickup' &&
    existing.fulfillment_type !== 'dine_in'
  ) {
    throw new AppError(
      'VALIDATION_ERROR',
      400,
      'Status siap (ready) hanya berlaku untuk pesanan ambil di kedai (pickup) atau makan di tempat (dine_in)',
      [{ field: 'fulfillment_status', message: 'Pesanan ini bertipe pengiriman' }]
    );
  }

  const { data: updated, error: updateError } = await supabaseAdmin
    .from('orders')
    .update({
      fulfillment_status: fulfillmentStatus,
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId)
    .select('*')
    .single();

  if (updateError || !updated) {
    if (updateError && (updateError.code === '42703' || updateError.code === 'PGRST204')) {
      throw new AppError(
        'INTERNAL_ERROR',
        500,
        'Kolom fulfillment_status belum tersedia di database. Jalankan migrasi SQL di docs/schema.sql terlebih dahulu.'
      );
    }
    throw new AppError('INTERNAL_ERROR', 500, 'Gagal memperbarui progres pesanan');
  }

  return normalizeAdminOrder(updated);
};

/**
 * Batalkan pesanan yang masih menunggu pembayaran (pending).
 * Pesanan berstatus paid tidak dapat dibatalkan dari endpoint ini.
 */
export const cancelPendingOrder = async (orderId) => {
  const { data: existing, error: fetchError } = await supabaseAdmin
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle();

  if (fetchError || !existing) {
    throw new AppError('NOT_FOUND', 404, 'Pesanan tidak ditemukan');
  }

  if (existing.status === 'paid') {
    throw new AppError(
      'VALIDATION_ERROR',
      400,
      'Pesanan yang sudah dibayar tidak dapat dibatalkan dari panel ini',
      [{ field: 'status', message: 'Pesanan sudah berstatus paid' }]
    );
  }

  if (existing.status !== 'pending') {
    throw new AppError(
      'VALIDATION_ERROR',
      400,
      `Pesanan berstatus "${existing.status}" tidak dapat dibatalkan`,
      [{ field: 'status', message: `Status saat ini: ${existing.status}` }]
    );
  }

  const { data: updated, error: updateError } = await supabaseAdmin
    .from('orders')
    .update({
      status: 'cancelled',
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId)
    .select('*')
    .single();

  if (updateError || !updated) {
    throw new AppError('INTERNAL_ERROR', 500, 'Gagal membatalkan pesanan');
  }

  return normalizeAdminOrder(updated);
};

const mapTransactionStatus = (transactionStatus, fraudStatus) => {
  switch (transactionStatus) {
    case 'capture':
      if (fraudStatus === 'challenge') return 'pending';
      if (fraudStatus === 'deny') return 'failed';
      return 'paid';
    case 'settlement':
      return 'paid';
    case 'deny':
    case 'cancel':
    case 'refund':
      return 'failed';
    case 'expire':
      return 'expired';
    case 'pending':
    default:
      return 'pending';
  }
};

/**
 * Webhook notifikasi Midtrans.
 *
 * Kontrak Midtrans: endpoint WAJIB membalas 2xx untuk setiap notifikasi yang
 * diterima (termasuk notifikasi tes dari dasbor MAP). Keamanan tidak bergantung
 * pada kode HTTP, melainkan pada aturan: status pesanan HANYA berubah jika
 * signature sha512 valid DAN nominal cocok. Notifikasi tidak valid dicatat di
 * log lalu diabaikan (processed: false).
 */
export const handlePaymentNotification = async (payload) => {
  const orderId = payload?.order_id;
  const statusCode = payload?.status_code;
  const grossAmount = payload?.gross_amount;
  const signatureKey = payload?.signature_key;
  const transactionStatus = payload?.transaction_status;
  const fraudStatus = payload?.fraud_status || 'accept';

  // Notifikasi tes dari dasbor MAP / ping tanpa data penuh: ack saja.
  if (!orderId || !signatureKey || !transactionStatus) {
    return { received: true, processed: false, reason: 'TEST_OR_INCOMPLETE_PAYLOAD' };
  }

  const expectedSignature = crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${config.MIDTRANS_SERVER_KEY}`)
    .digest('hex');

  if (expectedSignature !== signatureKey) {
    console.warn(`[midtrans-webhook] signature tidak valid untuk order ${orderId}`);
    return { received: true, processed: false, reason: 'INVALID_SIGNATURE' };
  }

  const { data: order, error } = await supabaseAdmin
    .from('orders')
    .select('id, total, status')
    .eq('order_code', orderId)
    .maybeSingle();

  if (error || !order) {
    console.warn(`[midtrans-webhook] order tidak ditemukan: ${orderId}`);
    return { received: true, processed: false, reason: 'ORDER_NOT_FOUND' };
  }

  const notifiedAmount = Math.round(parseFloat(grossAmount));
  if (Number.isNaN(notifiedAmount) || notifiedAmount !== order.total) {
    console.warn(`[midtrans-webhook] nominal tidak cocok untuk order ${orderId}: ${grossAmount}`);
    return { received: true, processed: false, reason: 'AMOUNT_MISMATCH' };
  }

  // Status paid tidak boleh ditimpa mundur oleh notifikasi lama/berulang.
  if (order.status === 'paid') {
    return { order_code: orderId, status: order.status, processed: false, reason: 'ALREADY_PAID' };
  }

  const nextStatus = mapTransactionStatus(transactionStatus, fraudStatus);
  const isPaid = nextStatus === 'paid';

  const { data: updated, error: updateError } = await supabaseAdmin
    .from('orders')
    .update({
      status: nextStatus,
      midtrans_transaction_id: payload.transaction_id || null,
      midtrans_payment_type: payload.payment_type || null,
      paid_at: isPaid ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', order.id)
    .select('order_code, status')
    .single();

  if (updateError || !updated) {
    throw new AppError('INTERNAL_ERROR', 500, 'Gagal memperbarui status pesanan');
  }

  return { order_code: updated.order_code, status: updated.status, processed: true };
};
