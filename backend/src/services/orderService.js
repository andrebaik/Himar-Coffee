import crypto from 'crypto';
import { supabaseAdmin } from '../config/supabase.js';
import { config } from '../config/env.js';
import { getSnapClient } from '../config/midtrans.js';
import { AppError } from '../utils/AppError.js';

const SIGNATURE_CATEGORY = 'Signature Coffee';

const formatRupiah = (num) => 'Rp' + num.toLocaleString('id-ID');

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
 * Aturan Himar Delivery (amandemen spec 15.3):
 * - delivery: subtotal efektif (signature dihitung ganda) harus >= DELIVERY_MIN_ORDER
 * - pickup: tanpa minimum
 */
const validateDeliveryRules = (fulfillmentType, effectiveSubtotal) => {
  if (fulfillmentType !== 'delivery') return;

  const minimum = config.DELIVERY_MIN_ORDER;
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
};

/**
 * Buat pesanan baru + transaksi Midtrans Snap.
 */
export const createOrder = async (payload) => {
  const { items, note, customer_name, customer_phone, fulfillment_type, delivery_address, delivery_map_url } = payload;

  const { snapshot, subtotal, effectiveSubtotal } = await resolveItems(items);
  validateDeliveryRules(fulfillment_type, effectiveSubtotal);

  const deliveryFee = fulfillment_type === 'delivery' ? config.DELIVERY_FEE : 0;
  const total = subtotal + deliveryFee;

  if (fulfillment_type === 'delivery' && (!delivery_address || !delivery_address.trim())) {
    throw new AppError('VALIDATION_ERROR', 400, 'Alamat pengiriman wajib diisi untuk Himar Delivery', [
      { field: 'delivery_address', message: 'Alamat pengiriman wajib diisi' },
    ]);
  }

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
        customer_phone,
        fulfillment_type,
        delivery_address: fulfillment_type === 'delivery' ? delivery_address.trim() : null,
        delivery_map_url:
          fulfillment_type === 'delivery' && delivery_map_url && delivery_map_url.trim()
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

    if (!error) order = data;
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
      name: 'Ongkir Himar Delivery',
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
        phone: customer_phone,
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

  return {
    order_code: data.order_code,
    customer_name: data.customer_name,
    fulfillment_type: data.fulfillment_type,
    fulfillment_status: data.fulfillment_status || 'waiting',
    delivery_address: data.delivery_address,
    delivery_map_url: data.delivery_map_url,
    note: data.note,
    items: data.items,
    subtotal: data.subtotal,
    delivery_fee: data.delivery_fee,
    total: data.total,
    status: data.status,
    midtrans_payment_type: data.midtrans_payment_type,
    created_at: data.created_at,
    paid_at: data.paid_at,
  };
};

const escapeIlike = (str) => str.replace(/[%_\\]/g, '\\$&');

const normalizeAdminOrder = (row) => ({
  ...row,
  fulfillment_status: row.fulfillment_status || 'waiting',
});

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

  if (status) {
    query = query.eq('status', status);
  }
  if (fulfillment_type) {
    query = query.eq('fulfillment_type', fulfillment_type);
  }
  if (fulfillment_status) {
    query = query.eq('fulfillment_status', fulfillment_status);
  }
  if (q && q.trim()) {
    const trimmed = q.trim();
    const pattern = `%${escapeIlike(trimmed)}%`;
    if (/^himar[-_]?/i.test(trimmed)) {
      query = query.ilike('order_code', pattern);
    } else {
      query = query.ilike('customer_name', pattern);
    }
  }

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

  if (fulfillmentStatus === 'delivering' && existing.fulfillment_type !== 'delivery') {
    throw new AppError(
      'VALIDATION_ERROR',
      400,
      'Status pengantaran (delivering) hanya berlaku untuk pesanan Himar Delivery',
      [{ field: 'fulfillment_status', message: 'Pesanan ini bertipe ambil di kedai (pickup)' }]
    );
  }

  if (fulfillmentStatus === 'ready' && existing.fulfillment_type !== 'pickup') {
    throw new AppError(
      'VALIDATION_ERROR',
      400,
      'Status siap diambil (ready) hanya berlaku untuk pesanan ambil di kedai (pickup)',
      [{ field: 'fulfillment_status', message: 'Pesanan ini bertipe Himar Delivery' }]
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
