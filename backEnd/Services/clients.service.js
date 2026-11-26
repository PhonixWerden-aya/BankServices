import bcrypt from 'bcryptjs';
import { withTransaction } from '../db/connectDb.js';
import * as clientRepo from '../Repositories/client.repo.js';
import * as compteRepo from '../Repositories/compte.repo.js';
import * as mandatRepo from '../Repositories/mandat.repo.js';
import * as utilisateurRepo from '../Repositories/utilisateur.repo.js';
import { ErreurMetier } from '../Rules/erreurs.rules.js';

const CODE_PAR_DEFAUT = '1234'; // simulation pédagogique : à changer en production

function valider(d) {
  if (!d.nom?.trim() || !d.prenom?.trim()) throw new ErreurMetier('Le nom et le prénom sont obligatoires.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email ?? '')) throw new ErreurMetier('Adresse e-mail invalide.');
  return { nom: d.nom.trim(), prenom: d.prenom.trim(), email: d.email.trim(), telephone: d.telephone ?? '', adresse: d.adresse ?? '' };
}
const versJson = c => ({ id: c.id, nom: c.nom, prenom: c.prenom, nomComplet: `${c.prenom} ${c.nom}`, email: c.email, telephone: c.telephone, adresse: c.adresse, nbComptes: c.nb_comptes });

export const lister = async q => (await clientRepo.lister(q)).map(versJson);

export async function fiche(id) {
  const c = await clientRepo.trouver(id);
  if (!c) throw new ErreurMetier('Client introuvable.', 404);
  const comptes = (await compteRepo.accessibles(id)).filter(x => !x.via_mandat);
  const mandats = (await mandatRepo.lister({ clientId: id })).map(mandatRepo.versJson).filter(m => m.actif);
  return {
    ...versJson(c),
    comptes: comptes.map(x => ({ id: x.id, type: x.type, solde: x.solde })),
    mandatsDonnes: mandats.filter(m => m.mandataireId !== id),
    mandatsRecus: mandats.filter(m => m.mandataireId === id),
  };
}

export async function creer(donnees) {
  const d = valider(donnees);
  return withTransaction(async db => {
    const id = await clientRepo.creer(d, db);
    await utilisateurRepo.creerClient(d.email, await bcrypt.hash(CODE_PAR_DEFAUT, 10), id, db);
    return { id, message: `Client ajouté (code d'accès initial : ${CODE_PAR_DEFAUT}).` };
  });
}

export async function modifier(id, donnees) {
  if (!(await clientRepo.trouver(id))) throw new ErreurMetier('Client introuvable.', 404);
  const d = valider(donnees);
  return withTransaction(async db => {
    await clientRepo.modifier(id, d, db);
    await utilisateurRepo.changerEmail(id, d.email, db);
    return { message: 'Client modifié.' };
  });
}
