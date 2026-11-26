import * as service from '../Services/mandats.service.js';
import { asyncHandler } from '../Middleware/error.middleware.js';
import { entier, entierOuNull } from '../Middleware/validation.middleware.js';
import { parseMontant } from '../Rules/montants.rules.js';

export const lister = asyncHandler(async (req, res) => res.json(await service.lister(req.user)));
export const creer = asyncHandler(async (req, res) => {
  const b = req.body ?? {};
  res.status(201).json(await service.creer({
    compteId: entierOuNull(b.compteId), mandataireId: entierOuNull(b.mandataireId), droits: b.droits,
    plafond: parseMontant(b.plafond ?? ''), dateFin: b.dateFin || null, reference: b.reference,
  }));
});
export const revoquer = asyncHandler(async (req, res) => res.json(await service.revoquer(entier(req.params.id), req.user)));
