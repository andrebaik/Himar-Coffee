import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

const STORAGE_KEY = 'himar_table';
const TTL_MS = 4 * 60 * 60 * 1000;

// Cadangan bila sessionStorage tidak bisa dipakai (mode privat): mode meja tetap jalan selama kunjungan ini.
let memoryRecord = null;

const isFresh = (record) =>
  Boolean(record) &&
  typeof record.code === 'string' &&
  Number.isFinite(record.number) &&
  Number.isFinite(record.savedAt) &&
  Date.now() - record.savedAt < TTL_MS &&
  record.savedAt <= Date.now() + 60 * 1000;

const readRecord = () => {
  let record = null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw) record = JSON.parse(raw);
  } catch {
    record = null;
  }
  if (!record) record = memoryRecord;
  if (isFresh(record)) return record;
  return null;
};

const writeRecord = (record) => {
  memoryRecord = record;
  try {
    if (record) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(record));
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage tidak tersedia: cukup memori.
  }
};

const TableSessionContext = createContext(null);

export function TableSessionProvider({ children }) {
  const [record, setRecord] = useState(readRecord);

  const setTable = useCallback(({ code, number }) => {
    const next = { code: String(code).trim().toLowerCase(), number: Number(number), savedAt: Date.now() };
    writeRecord(next);
    setRecord(next);
  }, []);

  const clearTable = useCallback(() => {
    writeRecord(null);
    setRecord(null);
  }, []);

  // Kedaluwarsa diperiksa tiap render, jadi sesi lama langsung dianggap tidak ada.
  const table = record && isFresh(record) ? { code: record.code, number: record.number } : null;

  const value = useMemo(() => ({ table, setTable, clearTable }), [table?.code, table?.number, setTable, clearTable]); // eslint-disable-line react-hooks/exhaustive-deps

  return <TableSessionContext.Provider value={value}>{children}</TableSessionContext.Provider>;
}

export function useTableSession() {
  const ctx = useContext(TableSessionContext);
  if (!ctx) throw new Error('useTableSession harus dipakai di dalam TableSessionProvider');
  return ctx;
}
