import * as service from '../Services/operations.service.js';
import { asyncHandler } from '../Middleware/error.middleware.js';
import { entier, entierOuNull, montantObligatoire } from '../Middleware/validation.middleware.js';

// Opérations au guichet (administrateur). parId = mandataire éventuel qui agit pour le titulaire.
const lire = b => ({ montant: montantObligatoire(b.montant), parId: entierOuNull(b.parId), membreId: entierOuNull(b.membreId) });

export const depot = asyncHandler(async (req, res) =>
  res.json(await service.depot({ compteId: entier(req.body?.compteId, 'compte'), ...lire(req.body ?? {}) })));
export const retrait = asyncHandler(async (req, res) =>
  res.json(await service.retrait({ compteId: entier(req.body?.compteId, 'compte'), ...lire(req.body ?? {}) })));
export const virement = asyncHandler(async (req, res) =>
  res.json(await service.virement({ srcId: entier(req.body?.srcId, 'compte source'), dstId: entier(req.body?.dstId, 'compte destination'), ...lire(req.body ?? {}) })));

export const lister = asyncHandler(async (req, res) => {
  const { compteId, type, d1, d2 } = req.query;
  res.json(await service.lister(req.user, {
    compteId: entierOuNull(compteId), type: type && type !== 'all' ? type : null, d1: d1 || null, d2: d2 || null,
  }));
});
