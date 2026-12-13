import crypto from 'crypto';
import { supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../utils/AppError.js';

export const TABLE_CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
export const DINE_IN_MIGRATION_MESSAGE =
  'Database belum mendukung pesan dari meja. Jalankan docs/migrations/2026-12-13-pesan-dari-meja.sql di SQL Editor Supabase.';

const TABLE_COLUMNS = 'id, number, code, is_active, created_at, updated_at';
const MAX_CODE_ATTEMPTS = 5;

const isMissingTableError = (error) =>
  error && (error.code === '42P01' || error.code === 'PGRST205');

const isUniqueViolation = (error) => error && error.code === '23505';

export const generateTableCode = () => {
  let code = '';
  for (let i = 0; i < 8; i += 1) {
    code += TABLE_CODE_ALPHABET[crypto.randomInt(TABLE_CODE_ALPHABET.length)];
  }
  return code;
};

export const normalizeTableCode = (raw) => {
  if (typeof raw !== 'string') return null;
  const code = raw.trim().toLowerCase();
  return /^[a-z0-9]{8}$/.test(code) ? code : null;
};

export const findActiveTableByCode = async (raw) => {
  const code = normalizeTableCode(raw);
  if (!code) return null;

  const { data, error } = await supabaseAdmin
    .from('dining_tables')
    .select('id, number, code')
    .eq('code', code)
    .eq('is_active', true)
    .maybeSingle();

  if (isMissingTableError(error)) {
    console.warn('[tableService] Tabel dining_tables belum ada. Jalankan migrasi pesan dari meja.');
    return null;
  }
  if (error) {
    throw new AppError('INTERNAL_ERROR', 500, 'Gagal memeriksa meja');
  }
  return data || null;
};

export const listTables = async () => {
  const { data, error } = await supabaseAdmin
    .from('dining_tables')
    .select(TABLE_COLUMNS)
    .order('number', { ascending: true });

  if (isMissingTableError(error)) {
    throw new AppError('INTERNAL_ERROR', 500, DINE_IN_MIGRATION_MESSAGE);
  }
  if (error) {
    throw new AppError('INTERNAL_ERROR', 500, 'Gagal memuat daftar meja');
  }
  return data || [];
};

const createTable = async (number) => {
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
    const { error } = await supabaseAdmin
      .from('dining_tables')
      .insert({ number, code: generateTableCode(), is_active: true });
    if (!error) return;
    if (!isUniqueViolation(error)) {
      throw new AppError('INTERNAL_ERROR', 500, 'Gagal menyimpan meja');
    }
  }
  throw new AppError('INTERNAL_ERROR', 500, 'Gagal membuat kode meja unik');
};

const setActive = async (id, isActive) => {
  const { error } = await supabaseAdmin
    .from('dining_tables')
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) {
    throw new AppError('INTERNAL_ERROR', 500, 'Gagal menyimpan meja');
  }
};

export const syncTableCount = async (count) => {
  const existing = await listTables();
  const byNumber = new Map(existing.map((t) => [t.number, t]));

  for (let number = 1; number <= count; number += 1) {
    const table = byNumber.get(number);
    if (!table) {
      await createTable(number);
    } else if (!table.is_active) {
      await setActive(table.id, true);
    }
  }

  for (const table of existing) {
    if (table.number > count && table.is_active) {
      await setActive(table.id, false);
    }
  }

  return listTables();
};

export const regenerateTableCode = async (id) => {
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
    const { data, error } = await supabaseAdmin
      .from('dining_tables')
      .update({ code: generateTableCode(), updated_at: new Date().toISOString() })
      .eq('id', id)
      .select(TABLE_COLUMNS)
      .maybeSingle();

    if (!error) {
      if (!data) throw new AppError('NOT_FOUND', 404, 'Meja tidak ditemukan');
      return data;
    }
    if (isMissingTableError(error)) {
      throw new AppError('INTERNAL_ERROR', 500, DINE_IN_MIGRATION_MESSAGE);
    }
    if (!isUniqueViolation(error)) {
      throw new AppError('INTERNAL_ERROR', 500, 'Gagal mengganti kode meja');
    }
  }
  throw new AppError('INTERNAL_ERROR', 500, 'Gagal membuat kode meja unik');
};
