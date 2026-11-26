import { withTransaction } from '../db/connectDb.js';
import * as compteRepo from '../Repositories/compte.repo.js';
import * as clientRepo from '../Repositories/client.repo.js';
import * as operationRepo from '../Repositories/operation.repo.js';
import * as mandatRepo from '../Repositories/mandat.repo.js';
import * as auditRepo from '../Repositories/audit.repo.js';
import { Banque } from '../Models/Banque.model.js';
import { apports } from '../Functional/statistiques.functional.js';
import { ErreurMetier } from '../Rules/erreurs.rules.js';
import { depotTx } from './operations.service.js';

const enrichir = l => ({
  ...Banque.construireCompte(l).toJSON(),
  titulaireNom: l.type === 'collectif' ? l.nom : (l.titulaires_noms?.[0] ?? '—'),
  titulairesNoms: l.titulaires_noms ?? [],
  viaMandat: Boolean(l.via_mandat),
});

export async function lister(utilisateur, { type = null, action = null } = {}) {
  const lignes = utilisateur.role === 'admin'
    ? await compteRepo.lister(type && type !== 'all' ? type : null)
    : await compteRepo.accessibles(utilisateur.clientId, action);
  return lignes.map(enrichir);
}

async function verifierAcces(utilisateur, id) {
  const ligne = await compteRepo.trouver(id);
  if (!ligne) throw new ErreurMetier('Compte introuvable.', 404);
  if (utilisateur.role === 'client') {
    const ok = (await compteRepo.accessibles(utilisateur.clientId)).some(c => c.id === id);
    if (!ok) throw new ErreurMetier('Accès refusé à ce compte.', 403);
  }
  return ligne;
}

export async function detail(utilisateur, id) {
  const ligne = await verifierAcces(utilisateur, id);
  const ops = await operationRepo.lister({ compteId: id });
  const compte = enrichir(ligne);
  return {
    ...compte,
    nbOperations: ops.length,
    mandats: (await mandatRepo.listerParCompte(id)).map(mandatRepo.versJson),
    apports: ligne.type === 'collectif' ? apports(ligne.titulaires, ops) : undefined,
  };
}

// Pour qu'un client vérifie le destinataire d'un virement (sans voir son solde).
export async function destinataire(id) {
  const ligne = await compteRepo.trouver(id);
  if (!ligne) throw new ErreurMetier('Compte introuvable.', 404);
  return { id: ligne.id, type: ligne.type, titulaire: ligne.type === 'collectif' ? ligne.nom : ligne.titulaires_noms[0] };
}

export async function creer({ clientId, type, soldeInitial = 0, decouvert = 0, taux = null, nom = null, membres = [] }) {
  if (!clientId || !(await clientRepo.trouver(clientId))) throw new ErreurMetier('Veuillez choisir un client.');
  if (!['courant', 'epargne', 'collectif'].includes(type)) throw new ErreurMetier('Type de compte invalide.');
  if (soldeInitial === null || soldeInitial < 0) throw new ErreurMetier('Solde initial invalide (nombre positif, 2 décimales maximum).');
  if (type === 'courant' && decouvert === null) throw new ErreurMetier('Découvert invalide.');
  if (type === 'epargne' && (taux === null || Number.isNaN(taux))) throw new ErreurMetier("Taux d'intérêt invalide.");
  if (type === 'collectif' && !(nom && nom.trim())) throw new ErreurMetier('Donnez un nom au compte collectif (ex. « Sortie Tipaza »).');

  return withTransaction(async db => {
    const id = await compteRepo.creer({ type, clientId, decouvert: type === 'courant' ? decouvert : 0, taux: type === 'epargne' ? taux : null, nom: type === 'collectif' ? nom.trim() : null }, db);
    await compteRepo.ajouterTitulaire(id, clientId, db);
    if (type === 'collectif') for (const m of membres) await compteRepo.ajouterTitulaire(id, m, db);
    if (soldeInitial > 0) await depotTx(db, { compteId: id, montant: soldeInitial, membreId: clientId });
    await auditRepo.journaliser('info', 'Admin', 'Création de compte', `#${id} (${type}) · client #${clientId}`, db);
    return { id, message: `Compte n°${id} (${type}) créé.` };
  });
}

export async function associer(id, clientId) {
  const ligne = await compteRepo.trouver(id);
  if (!ligne) throw new ErreurMetier('Compte introuvable.', 404);
  if (!clientId || !(await clientRepo.trouver(clientId))) throw new ErreurMetier('Veuillez choisir un client.');
  return withTransaction(async db => {
    if (ligne.type === 'collectif') {
      await db.query('UPDATE comptes SET client_id = $2 WHERE id = $1', [id, clientId]);
      await compteRepo.ajouterTitulaire(id, clientId, db);
    } else {
      await compteRepo.remplacerTitulaire(id, clientId, db);
    }
    await auditRepo.journaliser('info', 'Admin', 'Compte associé', `#${id} → client #${clientId}`, db);
    return { message: 'Compte associé au client.' };
  });
}
