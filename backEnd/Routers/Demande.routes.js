import express from 'express';
import { lister, demander, valider, rejeter, annuler } from '../Controllers/demande.controller.js';
import { exigerRole } from '../Middleware/auth.middleware.js';

const router = express.Router();
router.get('/', lister);
router.post('/', exigerRole('client'), demander);
router.post('/:id/valider', exigerRole('admin'), valider);
router.post('/:id/rejeter', exigerRole('admin'), rejeter);
router.post('/:id/annuler', exigerRole('client'), annuler);
export default router;
