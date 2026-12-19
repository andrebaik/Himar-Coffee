import { supabaseAdmin } from '../config/supabase.js';

export const saveChatLog = async ({ session_id, user_message, intent, confidence, bot_response }) => {
  try {
    await supabaseAdmin.from('chat_logs').insert({
      session_id,
      user_message,
      intent,
      confidence,
      bot_response,
    });
  } catch {
    // Best effort — don't fail the response
    console.error('[logService] Gagal menyimpan chat log (best effort)');
  }
};

// Menghapus riwayat chat. `id` = satu baris; tanpa id = semua (atau per `intent`).
// Supabase menolak DELETE tanpa WHERE (safeupdate), jadi hapus-semua memakai filter id IS NOT NULL.
export const deleteChatLogs = async ({ id, intent } = {}) => {
  let query = supabaseAdmin.from('chat_logs').delete().select('id');
  if (id) query = query.eq('id', id);
  else if (intent) query = query.eq('intent', intent);
  else query = query.not('id', 'is', null);

  const { data, error } = await query;
  if (error) throw new Error('Gagal menghapus riwayat chat');
  return { deleted: Array.isArray(data) ? data.length : 0 };
};

export const getChatLogs = async ({ page = 1, limit = 20, intent }) => {
  const offset = (page - 1) * limit;

  let query = supabaseAdmin.from('chat_logs').select('*', { count: 'exact' });

  if (intent) {
    query = query.eq('intent', intent);
  }

  query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);

  const { data, count, error } = await query;

  if (error) {
    throw new Error('Gagal mengambil riwayat chat');
  }

  return {
    items: data,
    page,
    limit,
    total: count || 0,
  };
};
