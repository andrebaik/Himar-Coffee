import { describe, it, expect, vi, beforeEach } from 'vitest';
import crypto from 'crypto';
import request from 'supertest';

// Supabase palsu: tidak ada data asli yang tersentuh.
const h = vi.hoisted(() => {
  const state = { chat_logs: [] };

  const exec = (q) => {
    if (q.table !== 'chat_logs') return { data: null, error: null };
    if (q.op === 'delete') {
      // Meniru ekstensi safeupdate Supabase: DELETE tanpa filter ditolak.
      if (!q.filters.length) return { data: null, error: { code: '21000', message: 'DELETE requires a WHERE clause' } };
      const hit = state.chat_logs.filter((r) => q.filters.every((f) => f(r)));
      state.chat_logs = state.chat_logs.filter((r) => !hit.includes(r));
      return { data: q.returning ? hit : null, count: hit.length, error: null };
    }
    const rows = state.chat_logs.filter((r) => q.filters.every((f) => f(r)));
    return { data: rows, count: rows.length, error: null };
  };

  const makeBuilder = (table) => {
    const q = { table, op: 'select', filters: [], returning: false };
    const builder = {
      select() {
        if (q.op === 'delete') q.returning = true;
        return builder;
      },
      delete() {
        q.op = 'delete';
        return builder;
      },
      eq(col, val) {
        q.filters.push((r) => r[col] === val);
        return builder;
      },
      not(col, op, val) {
        if (op === 'is' && val === null) q.filters.push((r) => r[col] !== null && r[col] !== undefined);
        return builder;
      },
      order() {
        return builder;
      },
      range() {
        return builder;
      },
      then(resolve, reject) {
        return Promise.resolve(exec(q)).then(resolve, reject);
      },
    };
    return builder;
  };

  const getUser = vi.fn();
  return { state, getUser, supabaseAdmin: { from: (t) => makeBuilder(t), auth: { getUser } } };
});

vi.mock('../src/config/supabase.js', () => ({ supabaseAdmin: h.supabaseAdmin, supabaseAuth: {} }));

const { default: app } = await import('../src/app.js');

const AUTH = { Authorization: 'Bearer token-admin' };
const log = (intent) => ({ id: crypto.randomUUID(), session_id: 's1', user_message: 'halo', intent, bot_response: 'hai' });

beforeEach(() => {
  h.state.chat_logs = [log('sapaan'), log('tanya_menu'), log('tanya_menu'), log(null)];
  const adminEmail = (process.env.ADMIN_EMAILS || 'himar@admin.com').split(',')[0].trim();
  h.getUser.mockResolvedValue({ data: { user: { id: 'admin-1', email: adminEmail } }, error: null });
});

describe('DELETE /api/v1/admin/chat-logs/:id', () => {
  it('menghapus satu percakapan', async () => {
    const target = h.state.chat_logs[1];
    const res = await request(app).delete(`/api/v1/admin/chat-logs/${target.id}`).set(AUTH);
    expect(res.status).toBe(200);
    expect(res.body.data.deleted).toBe(1);
    expect(h.state.chat_logs).toHaveLength(3);
    expect(h.state.chat_logs.some((r) => r.id === target.id)).toBe(false);
  });

  it('id tidak ada: 404', async () => {
    const res = await request(app).delete(`/api/v1/admin/chat-logs/${crypto.randomUUID()}`).set(AUTH);
    expect(res.status).toBe(404);
    expect(h.state.chat_logs).toHaveLength(4);
  });

  it('id bukan UUID: 400', async () => {
    const res = await request(app).delete('/api/v1/admin/chat-logs/abc').set(AUTH);
    expect(res.status).toBe(400);
  });

  it('tanpa login: 401 dan tidak ada yang terhapus', async () => {
    const res = await request(app).delete(`/api/v1/admin/chat-logs/${h.state.chat_logs[0].id}`);
    expect(res.status).toBe(401);
    expect(h.state.chat_logs).toHaveLength(4);
  });
});

describe('DELETE /api/v1/admin/chat-logs', () => {
  it('tanpa filter: menghapus semua (tetap lolos aturan safeupdate)', async () => {
    const res = await request(app).delete('/api/v1/admin/chat-logs').set(AUTH);
    expect(res.status).toBe(200);
    expect(res.body.data.deleted).toBe(4);
    expect(h.state.chat_logs).toHaveLength(0);
  });

  it('dengan intent: hanya intent itu', async () => {
    const res = await request(app).delete('/api/v1/admin/chat-logs?intent=tanya_menu').set(AUTH);
    expect(res.status).toBe(200);
    expect(res.body.data.deleted).toBe(2);
    expect(h.state.chat_logs.map((r) => r.intent)).toEqual(['sapaan', null]);
  });

  it('tanpa login: 401', async () => {
    const res = await request(app).delete('/api/v1/admin/chat-logs');
    expect(res.status).toBe(401);
    expect(h.state.chat_logs).toHaveLength(4);
  });
});
