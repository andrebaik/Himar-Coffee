import { Router } from 'express';
import multer from 'multer';
import * as adminController from '../controllers/adminController.js';
import requireAdmin from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  menuCreateSchema,
  eventCreateSchema,
  chatLogQuerySchema,
  chatLogIdSchema,
  chatLogDeleteQuerySchema,
  orderIdSchema,
  adminOrderQuerySchema,
  adminOrderDeleteQuerySchema,
  orderFulfillmentSchema,
  deliverySettingsUpdateSchema,
} from '../validators/adminValidator.js';
import { tableCountSchema, tableIdSchema } from '../validators/tableValidator.js';
import * as tableController from '../controllers/tableController.js';
import { menuIdSchema } from '../validators/menuValidator.js';
import { eventIdSchema } from '../validators/eventValidator.js';
import * as galleryController from '../controllers/galleryController.js';
import {
  galleryIdSchema,
  galleryCreateSchema,
  galleryUpdateSchema,
  galleryOrderSchema,
} from '../validators/galleryValidator.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
});

// All admin routes require authentication
router.use(requireAdmin);

// Menu CRUD
router.post('/menus', validate(menuCreateSchema), adminController.createMenu);
router.put('/menus/:id', validate(menuIdSchema, 'params'), validate(menuCreateSchema), adminController.updateMenu);
router.delete('/menus/:id', validate(menuIdSchema, 'params'), adminController.deleteMenu);

// Event CRUD
router.post('/events', validate(eventCreateSchema), adminController.createEvent);
router.put('/events/:id', validate(eventIdSchema, 'params'), validate(eventCreateSchema), adminController.updateEvent);
router.delete('/events/:id', validate(eventIdSchema, 'params'), adminController.deleteEvent);
router.get('/events', adminController.getAllEvents);

// Galeri foto (rute /order sebelum /:id)
router.get('/gallery', galleryController.getAdminGallery);
router.post('/gallery', validate(galleryCreateSchema), galleryController.createGalleryPhoto);
router.put('/gallery/order', validate(galleryOrderSchema), galleryController.reorderGallery);
router.put(
  '/gallery/:id',
  validate(galleryIdSchema, 'params'),
  validate(galleryUpdateSchema),
  galleryController.updateGalleryPhoto
);
router.delete('/gallery/:id', validate(galleryIdSchema, 'params'), galleryController.deleteGalleryPhoto);

// Upload
router.post('/uploads', upload.single('file'), adminController.uploadFile);

// Chat logs
router.get('/chat-logs', validate(chatLogQuerySchema, 'query'), adminController.getChatLogsHandler);
router.delete('/chat-logs', validate(chatLogDeleteQuerySchema, 'query'), adminController.deleteChatLogsHandler);
router.delete('/chat-logs/:id', validate(chatLogIdSchema, 'params'), adminController.deleteChatLogHandler);

// Orders management
router.get('/orders/active', adminController.getActiveOrdersHandler);
router.get('/orders', validate(adminOrderQuerySchema, 'query'), adminController.getOrdersHandler);
router.patch(
  '/orders/:id/fulfillment',
  validate(orderIdSchema, 'params'),
  validate(orderFulfillmentSchema),
  adminController.updateOrderFulfillmentHandler
);
router.patch(
  '/orders/:id/cancel',
  validate(orderIdSchema, 'params'),
  adminController.cancelOrderHandler
);
router.delete(
  '/orders',
  validate(adminOrderDeleteQuerySchema, 'query'),
  adminController.deleteOrdersHandler
);
router.delete(
  '/orders/:id',
  validate(orderIdSchema, 'params'),
  adminController.deleteOrderHandler
);

// Delivery & out-of-town settings
router.get('/settings/delivery', adminController.getDeliverySettingsHandler);
router.patch(
  '/settings/delivery',
  validate(deliverySettingsUpdateSchema),
  adminController.updateDeliverySettingsHandler
);

// Meja & QR (pesan dari meja)
router.get('/tables', tableController.listTablesHandler);
router.put('/tables', validate(tableCountSchema), tableController.syncTablesHandler);
router.post(
  '/tables/:id/regenerate',
  validate(tableIdSchema, 'params'),
  tableController.regenerateTableHandler
);

export default router;
