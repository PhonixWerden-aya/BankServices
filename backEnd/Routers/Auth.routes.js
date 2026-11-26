import express from 'express';
import { login, me } from '../Controllers/auth.controller.js';
import { verifierToken } from '../Middleware/auth.middleware.js';

const router = express.Router();
router.post('/login', login);
router.get('/me', verifierToken, me);
export default router;
