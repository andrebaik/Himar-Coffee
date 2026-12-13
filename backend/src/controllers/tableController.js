import * as tableService from '../services/tableService.js';
import { getDeliverySettings } from '../services/settingsService.js';
import { AppError } from '../utils/AppError.js';
import { success } from '../utils/response.js';

export const getTableByCodeHandler = async (req, res, next) => {
  try {
    const table = await tableService.findActiveTableByCode(req.params.code);
    if (!table) {
      throw new AppError('NOT_FOUND', 404, 'QR meja tidak dikenali');
    }
    const settings = await getDeliverySettings();
    return success(res, {
      table_number: table.number,
      dine_in_enabled: settings.dine_in_enabled,
    });
  } catch (err) {
    next(err);
  }
};

export const listTablesHandler = async (req, res, next) => {
  try {
    const items = await tableService.listTables();
    return success(res, { items });
  } catch (err) {
    next(err);
  }
};

export const syncTablesHandler = async (req, res, next) => {
  try {
    const items = await tableService.syncTableCount(req.body.count);
    return success(res, { items });
  } catch (err) {
    next(err);
  }
};

export const regenerateTableHandler = async (req, res, next) => {
  try {
    const table = await tableService.regenerateTableCode(req.params.id);
    return success(res, table);
  } catch (err) {
    next(err);
  }
};
