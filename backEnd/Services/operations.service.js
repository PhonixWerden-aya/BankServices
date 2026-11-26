// Relie les règles métier (Rules/Models, sans SQL) à la base (Repositories). Les opérations
// s'exécutent dans UNE transaction : tout réussit ou rien n'est enregistré (atomicité, règle 6).
import { pool, withTransaction } from '../db/connectDb.js';
import * as compteRepo from '../Repositories/compte.repo.js';
import * as operationRepo from '../Repositories/operation.repo.js';
import * as mandatRepo from '../Repositories/mandat.repo.js';
import * as notifRepo from '../Repositories/notification.repo.js';
import * as auditRepo from '../Repositories/audit.repo.js';
import * as clientRepo from '../Repositories/client.repo.js';
import { Banque } from '../Models/Banque.model.js';
import { Transaction } from '../Models/Transaction.model.js';
import { effectuerDepot, effectuerRetrait, effectuerVirement } from '../Rules/operations.rules.js';
import { autoriser, estSensible } from '../Rules/autorisations.rules.js';
import { verifierMontant, formatMontant } from '../Rules/montants.rules.js';
import { ErreurMetier } from '../Rules/erreurs.rules.js';

export async function libelleActeur(parId, titulaires = [], db = pool) {
  if (parId == null) return 'Guichet';
  const c = await clientRepo.trouver(parId, db);
  const nom = c ? `${c.prenom} ${c.nom}` : `Client #${parId}`;
  return titulaires.includes(parId) ? nom : `${nom} (mandataire)`;
}

async function chargerCompte(db, id, verrou = false) {
  const ligne = await compteRepo.trouver(id, db, verrou);
  if (!ligne) throw new ErreurMetier('Compte introuvable.', 404);
  return Banque.construireCompte(ligne);
}

async function verifierDroits(db, compte, parId, action, montant) {
  const estTitulaire = parId == null || compte.titulaires.includes(parId);
  const mandat = estTitulaire ? null : await mandatRepo.trouverValide(compte.id, parId, db);
  const refus = autoriser(parId, compte, mandat, action, montant);
  if (refus) throw new ErreurMetier(refus, 403);
}

// Enregistre l'opération (règle 7), notifie les titulaires et alerte l'admin si sensible.
async function tracer(db, { type, compte, montant, parId, membreId, ref, libelle }) {
  const entrant = type === 'virement_in';
  const viaMandat = !entrant && parId != null && !compte.titulaires.includes(parId);
  const membre = membreId ?? (parId != null && compte.titulaires.includes(parId) ? parId : null);
  await operationRepo.inserer({ compteId: compte.id, type, montant, soldeApres: compte.solde, libelle, ref,
    parClientId: entrant ? null : parId, membreId: membre, viaMandat }, db);
  const nomType = Transaction.TYPES[type];
  for (const t of compte.titulaires) {
    await notifRepo.notifier(t, 'info', nomType, `${formatMontant(montant)} sur le compte #${compte.id}. Nouveau solde : ${formatMontant(compte.solde)}.`, db);
  }
  if (entrant) return;
  const acteur = await libelleActeur(parId, compte.titulaires, db);
  await auditRepo.journaliser('info', acteur, nomType, `Compte #${compte.id} · ${formatMontant(montant)}`, db);
  if (estSensible(montant, viaMandat)) {
    await notifRepo.notifier(null, 'alerte', 'Opération sensible',
      `${nomType} de ${formatMontant(montant)} sur #${compte.id} par ${acteur}${montant >= 10000000 ? ' (montant élevé)' : ''}.`, db);
  }
}

// ---- Versions « dans une transaction » (réutilisées par la validation d'une demande) ----
export async function depotTx(db, { compteId, montant, parId = null, membreId = null }) {
  const compte = await chargerCompte(db, compteId, true);
  if (!verifierMontant(montant)) throw new ErreurMetier('Le montant du dépôt doit être strictement positif.');
  await verifierDroits(db, compte, parId, 'depot', montant);
  const r = effectuerDepot(compte, montant);
  await compteRepo.majSolde(compte.id, compte.solde, db);
  await tracer(db, { type: 'depot', compte, montant, parId, membreId, libelle: 'Dépôt' });
  return { message: r.msg, solde: compte.solde };
}

export async function retraitTx(db, { compteId, montant, parId = null, membreId = null }) {
  const compte = await chargerCompte(db, compteId, true);
  if (!verifierMontant(montant)) throw new ErreurMetier('Le montant du retrait doit être strictement positif.');
  await verifierDroits(db, compte, parId, 'retrait', montant);
  const r = effectuerRetrait(compte, montant);
  if (!r.ok) throw new ErreurMetier(r.msg);
  await compteRepo.majSolde(compte.id, compte.solde, db);
  await tracer(db, { type: 'retrait', compte, montant, parId, membreId, libelle: 'Retrait' });
  return { message: r.msg, solde: compte.solde };
}

export async function virementTx(db, { srcId, dstId, montant, parId = null, membreId = null }) {
  if (srcId === dstId) throw new ErreurMetier('Un virement doit concerner deux comptes distincts.');
  const [premier, second] = [srcId, dstId].sort((a, b) => a - b);   // même ordre de verrouillage -> pas d'interblocage
  const a = await chargerCompte(db, premier, true);
  const b = await chargerCompte(db, second, true);
  const src = a.id === srcId ? a : b;
  const dst = a.id === srcId ? b : a;
  if (!verifierMontant(montant)) throw new ErreurMetier('Le montant du virement doit être strictement positif.');
  await verifierDroits(db, src, parId, 'virement', montant);
  const r = effectuerVirement(src, dst, montant);
  if (!r.ok) throw new ErreurMetier(r.msg);
  await compteRepo.majSolde(src.id, src.solde, db);
  await compteRepo.majSolde(dst.id, dst.solde, db);
  const ref = `VIR-${Date.now()}`;
  await tracer(db, { type: 'virement_out', compte: src, montant, parId, membreId, ref, libelle: `Virement vers #${dst.id}` });
  await tracer(db, { type: 'virement_in', compte: dst, montant, parId: null, ref, libelle: `Virement depuis #${src.id}` });
  return { message: r.msg };
}

// Un refus est journalisé HORS de la transaction annulée.
export async function avecJournalDesRefus(parId, compteId, fn) {
  try {
    return await withTransaction(fn);
  } catch (e) {
    if (e instanceof ErreurMetier) {
      const ligne = compteId ? await compteRepo.trouver(compteId) : null;
      const acteur = await libelleActeur(parId ?? null, ligne?.titulaires ?? []);
      await auditRepo.journaliser('alerte', acteur, 'Opération refusée', e.message);
    }
    throw e;
  }
}

export const depot = i => avecJournalDesRefus(i.parId, i.compteId, db => depotTx(db, i));
export const retrait = i => avecJournalDesRefus(i.parId, i.compteId, db => retraitTx(db, i));
export const virement = i => avecJournalDesRefus(i.parId, i.srcId, db => virementTx(db, i));

export async function lister(utilisateur, filtres) {
  let compteIds = null;
  if (utilisateur.role === 'client') {
    compteIds = (await compteRepo.accessibles(utilisateur.clientId)).map(c => c.id);
    if (filtres.compteId && !compteIds.includes(Number(filtres.compteId))) throw new ErreurMetier('Accès refusé à ce compte.', 403);
  }
  return operationRepo.lister({ ...filtres, compteIds });
}
