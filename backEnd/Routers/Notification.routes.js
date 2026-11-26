import express from 'express';
import { lister, lu, toutLu, journal } from '../Controllers/notification.controller.js';
import { exigerRole } from '../Middleware/auth.middleware.js';

const router = express.Router();
router.get('/', lister);
router.get('/journal', exigerRole('admin'), journal); // journal d'audit
router.post('/lire-tout', toutLu);
router.post('/:id/lu', lu);
export default router;
