import { Router } from 'express';
import * as tableController from '../controllers/tableController.js';

const router = Router();

router.get('/:code', tableController.getTableByCodeHandler);

export default router;
