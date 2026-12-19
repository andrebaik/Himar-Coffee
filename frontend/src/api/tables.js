import client from './client.js';

export const getTableByCode = async (code) => {
  const res = await client.get(`/tables/${encodeURIComponent(code)}`);
  return res.data.data;
};

export const getAdminTables = async () => {
  const res = await client.get('/admin/tables');
  return res.data.data.items;
};

export const syncAdminTables = async (count) => {
  const res = await client.put('/admin/tables', { count });
  return res.data.data.items;
};

export const regenerateAdminTableCode = async (id) => {
  const res = await client.post(`/admin/tables/${encodeURIComponent(id)}/regenerate`);
  return res.data.data;
};
