import { pool, withTransaction } from '../db/connectDb.js';
import * as demandeRepo from '../Repositories/demande.repo.js';
import * as compteRepo from '../Repositories/compte.repo.js';
import * as mandatRepo from '../Repositories/mandat.repo.js';
import * as notifRepo from '../Repositories/notification.repo.js';
import * as auditRepo from '../Repositories/audit.repo.js';
import { Banque } from '../Models/Banque.model.js';
import { autoriser } from '../Rules/autorisations.rules.js';
import { verifierMontant, formatMontant } from '../Rules/montants.rules.js';
import { ErreurMetier } from '../Rules/erreurs.rules.js';
import { virementTx, libelleActeur } from './operations.service.js';

// Le CLIENT envoie une demande (statut « attente ») : aucun argent ne bouge.
export async function demander({ srcId, dstId, montant, parId }) {
  const srcLigne = srcId ? await compteRepo.trouver(srcId) : null;
  if (!srcLigne) throw new ErreurMetier('Choisissez le compte à débiter.');
  const dstLigne = dstId ? await compteRepo.trouver(dstId) : null;
  if (!dstLigne) throw new ErreurMetier('Compte destinataire introuvable. Vérifiez le numéro.');
  if (srcId === dstId) throw new ErreurMetier('Un virement doit concerner deux comptes distincts.');
  if (!verifierMontant(montant)) throw new ErreurMetier('Montant invalide : nombre strictement positif, 2 décimales maximum.');
  const src = Banque.construireCompte(srcLigne);
  const mandat = src.titulaires.includes(parId) ? null : await mandatRepo.trouverValide(srcId, parId);
  const refus = autoriser(parId, src, mandat, 'virement', montant);
  if (refus) throw new ErreurMetier(refus, 403);
  if (!src.peutRetirer(montant)) throw new ErreurMetier(`Solde disponible insuffisant (${formatMontant(src.disponible)}).`);

  return withTransaction(async db => {
    const id = await demandeRepo.creer({ srcId, dstId, montant, parClientId: parId }, db);
    const acteur = await libelleActeur(parId, src.titulaires, db);
    await notifRepo.notifier(null, 'info', 'Virement à valider', `Demande #${id} : ${formatMontant(montant)} de #${srcId} vers #${dstId} (${acteur}).`, db);
    await notifRepo.notifier(parId, 'info', 'Demande enregistrée', `Votre virement de ${formatMontant(montant)} vers #${dstId} est en attente de validation.`, db);
    await auditRepo.journaliser('info', acteur, 'Demande de virement', `#${id} · ${formatMontant(montant)} · #${srcId} → #${dstId}`, db);
    return { id, message: `Demande #${id} enregistrée : en attente de validation par la banque.` };
  });
}

// L'ADMIN valide : toutes les règles sont revérifiées (solde, procuration...) DANS la même transaction.
// Si le virement échoue, la transaction est annulée et la demande reste « attente ».
export async function valider(id) {
  return withTransaction(async db => {
    const d = await demandeRepo.trouver(id, db, true);
    if (!d || d.statut !== 'attente') throw new ErreurMetier('Cette demande a déjà été traitée.');
    const r = await virementTx(db, { srcId: d.src_id, dstId: d.dst_id, montant: d.montant, parId: d.par_client_id });
    await demandeRepo.changerStatut(id, 'valide', null, db);
    await notifRepo.notifier(d.par_client_id, 'info', 'Virement validé', `Votre demande #${id} (${formatMontant(d.montant)}) a été exécutée.`, db);
    await auditRepo.journaliser('info', 'Admin', 'Demande validée', `#${id}`, db);
    return { message: `Demande #${id} validée et exécutée.`, detail: r.message };
  });
}

export async function rejeter(id, motif) {
  if (!motif || !motif.trim()) throw new ErreurMetier('Indiquez le motif du rejet.');
  return withTransaction(async db => {
    const d = await demandeRepo.trouver(id, db, true);
    if (!d || d.statut !== 'attente') throw new ErreurMetier('Cette demande a déjà été traitée.');
    await demandeRepo.changerStatut(id, 'rejete', motif.trim(), db);
    await notifRepo.notifier(d.par_client_id, 'alerte', 'Virement rejeté', `Votre demande #${id} a été rejetée. Motif : ${motif.trim()}`, db);
    await auditRepo.journaliser('info', 'Admin', 'Demande rejetée', `#${id} · ${motif.trim()}`, db);
    return { message: `Demande #${id} rejetée.` };
  });
}

export async function annuler(id, clientId) {
  return withTransaction(async db => {
    const d = await demandeRepo.trouver(id, db, true);
    if (!d || d.statut !== 'attente' || d.par_client_id !== clientId) throw new ErreurMetier('Annulation impossible.');
    await demandeRepo.changerStatut(id, 'annule', null, db);
    await auditRepo.journaliser('info', `Client #${clientId}`, 'Demande annulée', `#${id}`, db);
    return { message: `Demande #${id} annulée.` };
  });
}

export async function lister(utilisateur, statut) {
  const st = statut && statut !== 'all' ? statut : null;
  if (utilisateur.role === 'admin') return demandeRepo.lister({ statut: st });
  const compteIds = (await compteRepo.accessibles(utilisateur.clientId)).map(c => c.id);
  return demandeRepo.lister({ statut: st, clientId: utilisateur.clientId, compteIds });
}
