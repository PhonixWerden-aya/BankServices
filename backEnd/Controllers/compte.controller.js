import * as service from '../Services/comptes.service.js';
import { asyncHandler } from '../Middleware/error.middleware.js';
import { entier, entierOuNull } from '../Middleware/validation.middleware.js';
import { parseMontant } from '../Rules/montants.rules.js';

export const lister = asyncHandler(async (req, res) =>
  res.json(await service.lister(req.user, { type: req.query.type, action: req.query.action })));
export const detail = asyncHandler(async (req, res) => res.json(await service.detail(req.user, entier(req.params.id))));
export const destinataire = asyncHandler(async (req, res) => res.json(await service.destinataire(entier(req.params.id))));

export const creer = asyncHandler(async (req, res) => {
  const b = req.body ?? {};
  const taux = /^\d+([.,]\d+)?$/.test(String(b.taux ?? '').trim()) ? parseFloat(String(b.taux).replace(',', '.')) : null;
  const r = await service.creer({
    clientId: entierOuNull(b.clientId), type: b.type,
    soldeInitial: parseMontant(b.soldeInitial ?? '0'), decouvert: parseMontant(b.decouvert ?? '0'),
    taux, nom: b.nom ?? null, membres: (b.membres ?? []).map(m => entier(m)),
  });
  res.status(201).json(r);
});
export const associer = asyncHandler(async (req, res) =>
  res.json(await service.associer(entier(req.params.id), entierOuNull(req.body?.clientId))));
