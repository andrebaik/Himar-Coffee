import Joi from 'joi';

const itemsSchema = Joi.array()
  .items(
    Joi.object({
      menu_id: Joi.string().uuid().required().messages({
        'string.guid': 'ID menu tidak valid',
        'any.required': 'ID menu wajib diisi',
      }),
      quantity: Joi.number().integer().min(1).max(200).required().messages({
        'number.min': 'Jumlah item minimal 1',
        'number.max': 'Jumlah item maksimal 200',
        'any.required': 'Jumlah item wajib diisi',
      }),
      variant: Joi.string().trim().max(50).optional().allow('', null),
    })
  )
  .min(1)
  .max(30)
  .required()
  .messages({
    'array.min': 'Pesanan minimal berisi 1 item',
    'array.max': 'Pesanan maksimal berisi 30 item',
    'any.required': 'Daftar item pesanan wajib diisi',
  });

const noteSchema = Joi.string().trim().max(200).optional().allow('', null).messages({
  'string.max': 'Catatan maksimal 200 karakter',
});

export const orderWhatsappSchema = Joi.object({
  items: itemsSchema,
  note: noteSchema,
});

export const createOrderSchema = Joi.object({
  items: itemsSchema,
  note: noteSchema,
  customer_name: Joi.string().trim().min(2).max(60).required().messages({
    'string.min': 'Nama minimal 2 karakter',
    'string.max': 'Nama maksimal 60 karakter',
    'any.required': 'Nama pemesan wajib diisi',
  }),
  customer_phone: Joi.string()
    .trim()
    .custom((value, helpers) => {
      const digits = value.replace(/\D/g, '');
      if (digits.length < 9 || digits.length > 16) {
        return helpers.error('format');
      }
      if (!/^(0|62|8)\d+$/.test(digits)) {
        return helpers.error('format');
      }
      return value;
    })
    .when('fulfillment_type', {
      is: 'dine_in',
      then: Joi.optional().allow('', null),
      otherwise: Joi.required(),
    })
    .messages({
      format: 'Nomor HP tidak valid (contoh: 081234567890)',
      'any.required': 'Nomor HP wajib diisi',
    }),
  fulfillment_type: Joi.string()
    .valid('pickup', 'delivery', 'out_of_town', 'dine_in')
    .required()
    .messages({
      'any.only': 'Metode pesanan harus pickup, delivery, out_of_town, atau dine_in',
      'any.required': 'Metode pesanan wajib dipilih',
    }),
  table_code: Joi.when('fulfillment_type', {
    is: 'dine_in',
    then: Joi.string().trim().max(32).required().messages({
      'any.required': 'QR meja tidak dikenali. Scan ulang QR di mejamu.',
      'string.empty': 'QR meja tidak dikenali. Scan ulang QR di mejamu.',
      'string.base': 'QR meja tidak dikenali. Scan ulang QR di mejamu.',
      'string.max': 'QR meja tidak dikenali. Scan ulang QR di mejamu.',
    }),
    otherwise: Joi.any().strip(),
  }),
  delivery_address: Joi.string().trim().max(250).optional().allow('', null).messages({
    'string.max': 'Alamat maksimal 250 karakter',
  }),
  delivery_map_url: Joi.string()
    .trim()
    .max(500)
    .uri({ scheme: ['http', 'https'] })
    .optional()
    .allow('', null)
    .messages({
      'string.max': 'Link Google Maps maksimal 500 karakter',
      'string.uri': 'Link lokasi harus berupa URL yang valid (mis. link Google Maps)',
    }),
});
