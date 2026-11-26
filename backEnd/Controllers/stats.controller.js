import * as service from '../Services/stats.service.js';
import { asyncHandler } from '../Middleware/error.middleware.js';
import { entierOuNull } from '../Middleware/validation.middleware.js';

export const statistiques = asyncHandler(async (req, res) =>
  res.json(await service.statistiques(req.user, { compteId: entierOuNull(req.query.compteId), d1: req.query.d1 || null, d2: req.query.d2 || null })));
