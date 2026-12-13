// Label pesanan yang dipakai bersama papan Kasir dan daftar Pesanan masuk.

const TYPE_LABELS = {
  pickup: 'Ambil di kedai',
  delivery: 'Himar Delivery',
  out_of_town: 'Order Luar Kota',
};

export const getTypeLabel = (order) => {
  if (order.fulfillment_type === 'dine_in') {
    return `Makan di tempat, Meja ${order.table_number}`;
  }
  return TYPE_LABELS[order.fulfillment_type] || TYPE_LABELS.pickup;
};

export const getKasirTag = (order) => {
  switch (order.fulfillment_type) {
    case 'dine_in':
      return `Meja ${order.table_number}`;
    case 'delivery':
      return 'Antar';
    case 'out_of_town':
      return 'Luar kota';
    default:
      return 'Ambil';
  }
};

// Satu tombol utama per kartu Kasir; null bila tidak ada langkah berikutnya.
export const getKasirAction = (order) => {
  const current = order.fulfillment_status || 'waiting';
  if (current === 'waiting') return { next: 'preparing', label: 'Mulai racik' };
  if (current === 'preparing') {
    if (order.fulfillment_type === 'dine_in') return { next: 'ready', label: 'Siap diantar' };
    if (order.fulfillment_type === 'pickup') return { next: 'ready', label: 'Siap diambil' };
    return { next: 'delivering', label: 'Kirim' };
  }
  if (current === 'ready' || current === 'delivering') return { next: 'completed', label: 'Selesai' };
  return null;
};

const PAYMENT_LABELS = {
  qris: 'QRIS',
  gopay: 'GoPay',
  shopeepay: 'ShopeePay',
  bank_transfer: 'Transfer bank',
  echannel: 'Mandiri Bill',
  credit_card: 'Kartu kredit',
  cstore: 'Gerai retail',
};

// Nama metode bayar Midtrans yang ramah dibaca; nilai tak dikenal ditampilkan apa adanya.
export const getPaymentLabel = (type) => {
  if (!type) return '';
  return PAYMENT_LABELS[type] || type;
};
