import client from './client.js';

export const getTableByCode = async (code) => {
  const res = await client.get(`/tables/${encodeURIComponent(code)}`);
  return res.data.data;
};
