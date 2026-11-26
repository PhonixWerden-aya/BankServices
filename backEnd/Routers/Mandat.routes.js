import express from 'express';
import { lister, creer, revoquer } from '../Controllers/mandat.controller.js';
import { exigerRole } from '../Middleware/auth.middleware.js';

const router = express.Router();
router.get('/', lister);
router.post('/', exigerRole('admin'), creer);
router.delete('/:id', revoquer); // admin, ou titulaire du compte (vérifié dans le service)
export default router;
