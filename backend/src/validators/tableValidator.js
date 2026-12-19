import Joi from 'joi';

export const tableCountSchema = Joi.object({
  count: Joi.number().integer().min(0).max(100).required().messages({
    'number.base': 'Jumlah meja harus berupa angka',
    'number.integer': 'Jumlah meja harus bilangan bulat',
    'number.min': 'Jumlah meja minimal 0',
    'number.max': 'Jumlah meja maksimal 100',
    'any.required': 'Jumlah meja wajib diisi',
  }),
});

export const tableIdSchema = Joi.object({
  id: Joi.string().uuid().required().messages({
    'string.guid': 'ID meja harus berformat UUID valid',
    'any.required': 'ID meja wajib diisi',
  }),
});
