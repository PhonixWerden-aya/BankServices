import express from 'express';
import { statistiques } from '../Controllers/stats.controller.js';

const router = express.Router(); // administrateur uniquement
router.get('/', statistiques);
export default router;
