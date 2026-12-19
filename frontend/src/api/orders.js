import client from './client.js';

/**
 * Amandemen v2: checkout online dengan Midtrans Snap.
 */
export const getDeliverySettings = async () => {
  const res = await client.get('/orders/settings');
  return res.data.data;
};

export const createOrder = async (payload) => {
  const res = await client.post('/orders', payload);
  return res.data.data;
};

export const getOrderStatus = async (orderCode) => {
  const res = await client.get(`/orders/${orderCode}`);
  return res.data.data;
};

export const createWhatsappOrderLink = async (payload) => {
  const res = await client.post('/orders/whatsapp-link', payload);
  return res.data.data;
};

export const getAdminOrders = async (params = {}) => {
  const res = await client.get('/admin/orders', { params });
  return res.data.data;
};

export const updateOrderFulfillment = async (orderId, fulfillmentStatus) => {
  const res = await client.patch(`/admin/orders/${orderId}/fulfillment`, {
    fulfillment_status: fulfillmentStatus,
  });
  return res.data.data;
};

export const getActiveOrders = async () => {
  const res = await client.get('/admin/orders/active');
  return res.data.data;
};

export const cancelAdminOrder = async (orderId) => {
  const res = await client.patch(`/admin/orders/${orderId}/cancel`);
  return res.data.data;
};

export const deleteAdminOrder = async (orderId) => {
  const res = await client.delete(`/admin/orders/${orderId}`);
  return res.data.data;
};

export const deleteAdminOrders = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value != null)
  );
  const res = await client.delete('/admin/orders', { params: cleanParams });
  return res.data.data;
};

export const getAdminDeliverySettings = async () => {
  const res = await client.get('/admin/settings/delivery');
  return res.data.data;
};

export const updateAdminDeliverySettings = async (payload) => {
  const res = await client.patch('/admin/settings/delivery', payload);
  return res.data.data;
};
