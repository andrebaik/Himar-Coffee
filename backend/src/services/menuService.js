import { supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../utils/AppError.js';

export const getMenus = async ({ category, q, featured, available }) => {
  let query = supabaseAdmin.from('menus').select('*');

  if (category) {
    query = query.eq('category', category);
  }
  if (q) {
    // Escape special LIKE characters
    const escaped = q.replace(/[%_]/g, '\\$&');
    query = query.ilike('name', `%${escaped}%`);
  }
  if (featured === 'true') {
    query = query.eq('is_featured', true);
  }
  if (available === 'true') {
    query = query.eq('is_available', true);
  }

  query = query.order('is_featured', { ascending: false }).order('name', { ascending: true });

  const { data, error } = await query;
  if (error) throw new AppError('INTERNAL_ERROR', 500, 'Gagal mengambil data menu');
  return data;
};

export const getCategories = async () => {
  const { data, error } = await supabaseAdmin
    .from('menus')
    .select('category')
    .order('category', { ascending: true });

  if (error) throw new AppError('INTERNAL_ERROR', 500, 'Gagal mengambil kategori');

  const unique = [...new Set(data.map((d) => d.category))];
  return unique;
};

export const getMenuById = async (id) => {
  const { data, error } = await supabaseAdmin
    .from('menus')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) {
    throw new AppError('NOT_FOUND', 404, 'Menu tidak ditemukan');
  }
  return data;
};

/**
 * Mengembalikan daftar menu paling laris berdasarkan agregasi tabel sales dan orders (paid).
 */
export const getBestSellers = async (limit = 10) => {
  const counts = new Map();

  // 1. Agregasi dari tabel sales (data transaksi kedai)
  const batchSize = 1000;
  for (let offset = 0; offset < 10000; offset += batchSize) {
    const { data, error } = await supabaseAdmin
      .from('sales')
      .select('menu_name, category, quantity')
      .range(offset, offset + batchSize - 1);

    if (error) break;
    const rows = data || [];
    for (const row of rows) {
      const name = row.menu_name;
      if (!name) continue;
      const prev = counts.get(name) || { name, category: row.category || '', total_sold: 0 };
      prev.total_sold += Number(row.quantity) || 1;
      if (!prev.category && row.category) prev.category = row.category;
      counts.set(name, prev);
    }
    if (rows.length < batchSize) break;
  }

  // 2. Tambahkan dari pesanan online yang sudah dibayar (orders.status = 'paid')
  const { data: paidOrders } = await supabaseAdmin
    .from('orders')
    .select('items')
    .eq('status', 'paid')
    .limit(1000);

  for (const order of paidOrders || []) {
    const items = Array.isArray(order.items) ? order.items : [];
    for (const item of items) {
      const name = item.name;
      if (!name) continue;
      const prev = counts.get(name) || { name, category: '', total_sold: 0 };
      prev.total_sold += Number(item.quantity) || 1;
      counts.set(name, prev);
    }
  }

  return [...counts.values()]
    .sort((a, b) => b.total_sold - a.total_sold)
    .slice(0, Math.min(Math.max(Number(limit) || 10, 1), 25));
};
