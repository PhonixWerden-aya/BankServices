import * as authService from '../Services/auth.service.js';
import { asyncHandler } from '../Middleware/error.middleware.js';

export const login = asyncHandler(async (req, res) => {
  res.json(await authService.connecter(req.body?.email, req.body?.code));
});
export const me = asyncHandler(async (req, res) => {
  res.json(await authService.profil(req.user));
});
