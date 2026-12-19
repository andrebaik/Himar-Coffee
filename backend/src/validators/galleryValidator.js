import Joi from 'joi';

export const GALLERY_CATEGORIES = ['kedai', 'menu', 'event'];

const caption = Joi.string().trim().max(120).allow('', null).messages({
  'string.max': 'Keterangan maksimal 120 karakter',
});
const category = Joi.string().valid(...GALLERY_CATEGORIES).messages({
  'any.only': 'Kategori harus kedai, menu, atau event',
});

export const galleryQuerySchema = Joi.object({
  category: category.optional(),
});

export const galleryIdSchema = Joi.object({
  id: Joi.string().uuid().required().messages({ 'string.guid': 'ID foto tidak valid' }),
});

export const galleryCreateSchema = Joi.object({
  image_url: Joi.string().uri().required().messages({
    'any.required': 'Gambar wajib diunggah',
    'string.uri': 'URL gambar tidak valid',
  }),
  caption: caption.optional(),
  category: category.default('kedai'),
});

export const galleryUpdateSchema = Joi.object({
  caption: caption.optional(),
  category: category.optional(),
  is_visible: Joi.boolean().optional(),
})
  .min(1)
  .messages({ 'object.min': 'Tidak ada perubahan yang dikirim' });

export const galleryOrderSchema = Joi.object({
  ids: Joi.array().items(Joi.string().uuid()).min(1).unique().required().messages({
    'array.unique': 'Daftar urutan berisi foto ganda',
  }),
});
