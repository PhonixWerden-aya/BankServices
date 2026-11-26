import * as service from '../Services/demandes.service.js';
import { asyncHandler } from '../Middleware/error.middleware.js';
import { entier, montantObligatoire } from '../Middleware/validation.middleware.js';

export const lister = asyncHandler(async (req, res) => res.json(await service.lister(req.user, req.query.statut)));
export const demander = asyncHandler(async (req, res) => {
  const b = req.body ?? {};
  res.status(201).json(await service.demander({
    srcId: entier(b.srcId, 'compte à débiter'), dstId: entier(b.dstId, 'compte destinataire'),
    montant: montantObligatoire(b.montant), parId: req.user.clientId,
  }));
});
export const valider = asyncHandler(async (req, res) => res.json(await service.valider(entier(req.params.id))));
export const rejeter = asyncHandler(async (req, res) => res.json(await service.rejeter(entier(req.params.id), req.body?.motif)));
export const annuler = asyncHandler(async (req, res) => res.json(await service.annuler(entier(req.params.id), req.user.clientId)));
