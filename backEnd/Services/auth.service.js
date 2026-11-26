import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import * as utilisateurRepo from '../Repositories/utilisateur.repo.js';
import * as clientRepo from '../Repositories/client.repo.js';
import { ErreurMetier } from '../Rules/erreurs.rules.js';

export async function connecter(email, code) {
  const u = await utilisateurRepo.trouverParEmail((email ?? '').trim());
  // même message dans les deux cas : on ne révèle pas si l'e-mail existe
  if (!u || !(await bcrypt.compare(String(code ?? ''), u.mot_de_passe))) throw new ErreurMetier('Identifiant ou code incorrect.', 401);
  const payload = { id: u.id, role: u.role, clientId: u.client_id };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '8h' });
  return { token, utilisateur: await profil(payload) };
}

export async function profil(payload) {
  if (payload.role === 'admin') return { role: 'admin', nom: 'Administrateur', email: 'admin@bankservices.dz' };
  const c = await clientRepo.trouver(payload.clientId);
  return { role: 'client', clientId: c.id, nom: `${c.prenom} ${c.nom}`, email: c.email };
}
