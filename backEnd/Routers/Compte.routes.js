import express from 'express';
import { lister, detail, destinataire, creer, associer } from '../Controllers/compte.controller.js';
import { exigerRole } from '../Middleware/auth.middleware.js';

const router = express.Router();
router.get('/', lister);
router.get('/destinataire/:id', destinataire); // avant '/:id'
router.get('/:id', detail);
router.post('/', exigerRole('admin'), creer);
router.put('/:id/titulaire', exigerRole('admin'), associer);
export default router;
