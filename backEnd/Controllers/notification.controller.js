import * as service from '../Services/notifications.service.js';
import { asyncHandler } from '../Middleware/error.middleware.js';
import { entier } from '../Middleware/validation.middleware.js';

export const lister = asyncHandler(async (req, res) => res.json(await service.lister(req.user)));
export const lu = asyncHandler(async (req, res) => { await service.marquerLu(entier(req.params.id), req.user); res.json({ message: 'ok' }); });
export const toutLu = asyncHandler(async (req, res) => { await service.toutMarquerLu(req.user); res.json({ message: 'ok' }); });
export const journal = asyncHandler(async (req, res) => res.json(await service.journal(req.query.niveau)));
