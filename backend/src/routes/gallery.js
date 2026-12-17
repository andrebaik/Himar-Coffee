import { Router } from 'express';
import * as galleryController from '../controllers/galleryController.js';
import validate from '../middleware/validate.js';
import { galleryQuerySchema } from '../validators/galleryValidator.js';

const router = Router();

router.get('/', validate(galleryQuerySchema, 'query'), galleryController.getPublicGallery);

export default router;
