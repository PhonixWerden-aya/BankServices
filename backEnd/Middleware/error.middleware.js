import { ErreurMetier } from '../Rules/erreurs.rules.js';

export const asyncHandler = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const introuvable = (req, res) => res.status(404).json({ message: 'Route introuvable.' });

// Toutes les erreurs arrivent ici : message compréhensible pour l'utilisateur (contrainte 9).
export function erreurHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  if (err instanceof ErreurMetier) return res.status(err.statut).json({ message: err.message });
  if (err.code === '23505') return res.status(409).json({ message: 'Cette valeur existe déjà (doublon).' });
  if (err.code === '23514' || err.code === '23503') return res.status(400).json({ message: 'Opération contraire aux règles de la banque.' });
  console.error(err);
  res.status(500).json({ message: 'Erreur interne du serveur.' });
}
