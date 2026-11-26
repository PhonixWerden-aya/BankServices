import express from 'express';
import { depot, retrait, virement, lister } from '../Controllers/operation.controller.js';
import { exigerRole } from '../Middleware/auth.middleware.js';

const router = express.Router();
router.get('/', lister);
router.post('/depot', exigerRole('admin'), depot);
router.post('/retrait', exigerRole('admin'), retrait);
router.post('/virement', exigerRole('admin'), virement);
export default router;
