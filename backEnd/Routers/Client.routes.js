import express from 'express';
import { lister, fiche, creer, modifier } from '../Controllers/client.controller.js';

const router = express.Router(); // réservé à l'administrateur (voir server.js)
router.get('/', lister);
router.get('/:id', fiche);
router.post('/', creer);
router.put('/:id', modifier);
export default router;
