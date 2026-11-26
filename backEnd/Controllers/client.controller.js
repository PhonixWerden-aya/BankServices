import * as service from '../Services/clients.service.js';
import { asyncHandler } from '../Middleware/error.middleware.js';
import { entier } from '../Middleware/validation.middleware.js';

export const lister = asyncHandler(async (req, res) => res.json(await service.lister(req.query.q ?? '')));
export const fiche = asyncHandler(async (req, res) => res.json(await service.fiche(entier(req.params.id))));
export const creer = asyncHandler(async (req, res) => res.status(201).json(await service.creer(req.body ?? {})));
export const modifier = asyncHandler(async (req, res) => res.json(await service.modifier(entier(req.params.id), req.body ?? {})));
