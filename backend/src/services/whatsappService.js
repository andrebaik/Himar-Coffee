import { supabaseAdmin } from '../config/supabase.js';
import { config } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const formatRupiah = (num) => {
  return 'Rp' + num.toLocaleString('id-ID');
};

export const generateWhatsappOrderLink = async ({
  items,
  note,
  order_type = 'regular',
  customer_name,
  customer_phone,
  delivery_address,
  delivery_province,
  delivery_map_url,
  courier,
}) => {
  const menuIds = [...new Set(items.map((i) => i.menu_id))];

  // Fetch menus from database
  const { data: menus, error } = await supabaseAdmin
    .from('menus')
    .select('id, name, price, category, variants, is_available')
    .in('id', menuIds);

  if (error) {
    throw new AppError('INTERNAL_ERROR', 500, 'Gagal mengambil data menu');
  }

  const menuMap = new Map((menus || []).map((m) => [m.id, m]));

  // Check existence
  for (const item of items) {
    const menu = menuMap.get(item.menu_id);
    if (!menu) {
      throw new AppError(
        'VALIDATION_ERROR',
        400,
        `Menu dengan ID ${item.menu_id} tidak ditemukan`,
        [{ field: 'items', message: `Menu dengan ID ${item.menu_id} tidak ditemukan` }]
      );
    }
  }

  if (order_type === 'out_of_town') {
    const nonSignature = items.find((item) => menuMap.get(item.menu_id)?.category !== 'Signature Coffee');
    if (nonSignature) {
      throw new AppError(
        'VALIDATION_ERROR',
        400,
        'Pengiriman luar kota hanya tersedia untuk menu Signature Coffee',
        [{ field: 'items', message: 'Hapus menu non-signature dari keranjang untuk pengiriman luar kota' }]
      );
    }

    const bottleCount = items.reduce((sum, item) => sum + item.quantity, 0);
    if (bottleCount < 6) {
      throw new AppError(
        'VALIDATION_ERROR',
        400,
        `Minimal pemesanan luar kota adalah 6 menu Signature Coffee. Saat ini ${bottleCount}.`,
        [{ field: 'items', message: `Tambahkan ${6 - bottleCount} menu Signature Coffee lagi` }]
      );
    }
  }

  // Check availability
  for (const item of items) {
    const menu = menuMap.get(item.menu_id);
    if (!menu.is_available) {
      throw new AppError(
        'VALIDATION_ERROR',
        400,
        `Menu "${menu.name}" saat ini sedang tidak tersedia`,
        [{ field: 'items', message: `Menu "${menu.name}" tidak tersedia` }]
      );
    }
  }

  // Calculate pricing & build lines
  let grandTotal = 0;
  const lines = [];

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    const menu = menuMap.get(item.menu_id);
    let unitPrice = menu.price;
    let variantLabel = '';

    if (item.variant && item.variant.trim()) {
      const vName = item.variant.trim();
      const variantList = Array.isArray(menu.variants) ? menu.variants : [];
      const foundVariant = variantList.find(
        (v) => v.name.toLowerCase() === vName.toLowerCase()
      );

      if (!foundVariant) {
        throw new AppError(
          'VALIDATION_ERROR',
          400,
          `Varian "${vName}" tidak ditemukan pada menu "${menu.name}"`,
          [{ field: 'items', message: `Varian "${vName}" tidak valid untuk menu "${menu.name}"` }]
        );
      }

      unitPrice += foundVariant.extra_price || 0;
      variantLabel = ` (${foundVariant.name})`;
    }

    const itemTotal = unitPrice * item.quantity;
    grandTotal += itemTotal;

    lines.push(
      `${idx + 1}. ${menu.name}${variantLabel} x${item.quantity} - ${formatRupiah(itemTotal)}`
    );
  }

  // Construct message text
  let text = order_type === 'out_of_town'
    ? 'Halo Himar Coffee Garut, saya ingin memesan Signature Coffee untuk pengiriman luar kota:\n'
    : 'Halo Himar Coffee Garut, saya ingin memesan:\n';
  text += lines.join('\n') + '\n\n';
  if (order_type === 'out_of_town') {
    const couriers = { jne: 'JNE', jnt: 'J&T', pos_indonesia: 'POS Indonesia', other: 'Kurir lain' };
    const signatureQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
    text += `Jumlah menu signature: ${signatureQuantity} (minimum 6, rasa boleh dicampur)\n`;
    text += `Subtotal produk: ${formatRupiah(grandTotal)}\n`;
    text += 'Ongkir: mohon cek dan konfirmasi berdasarkan kurir dan alamat (belum termasuk subtotal produk).\n';
    text += `Kurir pilihan: ${couriers[courier] || courier}\n`;
    text += `Provinsi tujuan: ${delivery_province}\n`;
    text += `Alamat: ${delivery_address}\n`;
    if (delivery_map_url) text += `Titik lokasi: ${delivery_map_url}\n`;
    if (customer_name) text += `Nama pemesan: ${customer_name}\n`;
    if (customer_phone) text += `Nomor WhatsApp: ${customer_phone}\n`;
    text += '\nMohon konfirmasi ongkir dan total akhir sebelum saya melakukan pembayaran. Terima kasih!';
  } else {
    text += `Total: ${formatRupiah(grandTotal)}\n`;
    text += '\nNama pemesan:\nMohon konfirmasi ketersediaan. Terima kasih!';
  }

  if (note && note.trim()) {
    text += `\nCatatan: ${note.trim()}\n`;
  }

  const waNumber = config.WHATSAPP_NUMBER.replace(/\D/g, '');
  const url = `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;

  return {
    url,
    text,
    total: grandTotal,
    order_type,
    shipping_pending: order_type === 'out_of_town',
  };
};
