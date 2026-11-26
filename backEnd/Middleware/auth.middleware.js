import jwt from 'jsonwebtoken';
import { ErreurMetier } from '../Rules/erreurs.rules.js';

// PARADIGME événementiel : chaque requête HTTP est un événement traité par une chaîne de fonctions (middlewares).
export function verifierToken(req, res, next) {
  const h = req.headers.authorization ?? '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return next(new ErreurMetier('Connexion requise.', 401));
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { id, role, clientId }
    next();
  } catch {
    next(new ErreurMetier('Session expirée, reconnectez-vous.', 401));
  }
}

export const exigerRole = role => (req, res, next) =>
  req.user?.role === role ? next() : next(new ErreurMetier('Accès refusé.', 403));
