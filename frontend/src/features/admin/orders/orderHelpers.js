// Aturan dan label pesanan untuk halaman Pesanan masuk (dipindah dari AdminOrders.jsx).
import {
  Clock,
  CheckCircle2,
  XCircle,
  Coffee,
  Truck,
  PackageCheck,
  Globe,
  UtensilsCrossed,
  Store,
} from 'lucide-react';

export const PAYMENT_STATUS_META = {
  paid: {
    label: 'Dibayar',
    className: 'border-facet/35 bg-facet/15 text-facet',
    icon: CheckCircle2,
  },
  pending: {
    label: 'Menunggu bayar',
    className: 'border-sand/35 bg-sand/15 text-sand',
    icon: Clock,
  },
  failed: {
    label: 'Gagal',
    className: 'border-sand/35 bg-sand/15 text-sand',
    icon: XCircle,
  },
  expired: {
    label: 'Kedaluwarsa',
    className: 'border-line-strong bg-roast text-husk',
    icon: XCircle,
  },
  cancelled: {
    label: 'Dibatalkan',
    className: 'border-line-strong bg-roast text-husk',
    icon: XCircle,
  },
};

export const FULFILLMENT_LABELS = {
  waiting: 'Antrean dapur',
  preparing: 'Sedang diracik',
  ready: 'Siap diambil',
  delivering: 'Dalam pengantaran',
  completed: 'Selesai',
};

export const getFulfillmentLabel = (order, status) =>
  order.fulfillment_type === 'dine_in' && status === 'ready'
    ? 'Siap diantar ke meja'
    : FULFILLMENT_LABELS[status] || status;

export const isShippingType = (type) => type === 'delivery' || type === 'out_of_town';

export const getTypeIcon = (type) => {
  if (type === 'dine_in') return UtensilsCrossed;
  if (type === 'out_of_town') return Globe;
  if (type === 'delivery') return Truck;
  return Store;
};

export const getNextAction = (order) => {
  if (order.status !== 'paid') return null;
  const current = order.fulfillment_status || 'waiting';
  if (current === 'waiting') {
    return { next: 'preparing', label: 'Mulai racik', icon: Coffee };
  }
  if (current === 'preparing') {
    if (order.fulfillment_type === 'out_of_town') {
      return { next: 'delivering', label: 'Kirim ekspedisi', icon: Globe };
    }
    if (order.fulfillment_type === 'dine_in') {
      return { next: 'ready', label: 'Siap diantar', icon: Store };
    }
    return order.fulfillment_type === 'delivery'
      ? { next: 'delivering', label: 'Kirim kurir', icon: Truck }
      : { next: 'ready', label: 'Siap diambil', icon: Store };
  }
  if (current === 'ready' || current === 'delivering') {
    return { next: 'completed', label: 'Selesaikan', icon: PackageCheck };
  }
  return null;
};

export const getAllowedFulfillmentOptions = (fulfillmentType) =>
  fulfillmentType === 'dine_in'
    ? [
        { value: 'waiting', label: 'Antrean dapur' },
        { value: 'preparing', label: 'Sedang diracik' },
        { value: 'ready', label: 'Siap diantar ke meja' },
        { value: 'completed', label: 'Selesai' },
      ]
    : isShippingType(fulfillmentType)
      ? [
          { value: 'waiting', label: 'Antrean dapur' },
          { value: 'preparing', label: 'Sedang diracik' },
          { value: 'delivering', label: 'Dalam pengantaran' },
          { value: 'completed', label: 'Selesai' },
        ]
      : [
          { value: 'waiting', label: 'Antrean dapur' },
          { value: 'preparing', label: 'Sedang diracik' },
          { value: 'ready', label: 'Siap diambil' },
          { value: 'completed', label: 'Selesai' },
        ];

export const buildCustomerWaUrl = (order) => {
  const digits = String(order.customer_phone || '').replace(/\D/g, '');
  if (!digits) return null;
  const normalized = digits.startsWith('0')
    ? `62${digits.slice(1)}`
    : digits.startsWith('62')
      ? digits
      : `62${digits}`;
  const greeting = `Halo Kak ${order.customer_name}, kami dari Himar Coffee Garut menginfokan pesanan *${order.order_code}* `;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(greeting)}`;
};

// Lencana ringkas untuk satu baris pesanan: progres dapur bila sudah lunas, status bayar bila belum.
const PROGRESS_BADGE = {
  waiting: { label: 'Antrean', className: 'adm-badge-wait' },
  preparing: { label: 'Diracik', className: 'adm-badge-prep' },
  ready: { label: 'Siap', className: 'adm-badge-ready' },
  delivering: { label: 'Diantar', className: 'adm-badge-ready' },
  completed: { label: 'Selesai', className: 'adm-badge-done' },
};

export const getRowBadge = (order) => {
  if (order.status === 'paid') return PROGRESS_BADGE[order.fulfillment_status || 'waiting'] || PROGRESS_BADGE.waiting;
  if (order.status === 'pending') return { label: 'Menunggu bayar', className: 'adm-badge-warn' };
  const meta = PAYMENT_STATUS_META[order.status];
  return { label: meta ? meta.label : order.status, className: 'adm-badge-muted' };
};

const JAM = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
const TGL = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'Asia/Jakarta' });
const HARI = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' });

// "19.17" untuk hari ini (WIB), "13 Des 19.17" untuk hari lain.
export const formatOrderTime = (iso, now = new Date()) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return HARI.format(d) === HARI.format(now) ? JAM.format(d) : `${TGL.format(d)} ${JAM.format(d)}`;
};

export const getShortTypeLabel = (order) => {
  if (order.fulfillment_type === 'dine_in') return `Meja ${order.table_number}`;
  if (order.fulfillment_type === 'delivery') return 'Antar';
  if (order.fulfillment_type === 'out_of_town') return 'Luar kota';
  return 'Ambil';
};
