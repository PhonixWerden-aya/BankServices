import { withTransaction } from '../db/connectDb.js';
import * as mandatRepo from '../Repositories/mandat.repo.js';
import * as compteRepo from '../Repositories/compte.repo.js';
import * as clientRepo from '../Repositories/client.repo.js';
import * as notifRepo from '../Repositories/notification.repo.js';
import * as auditRepo from '../Repositories/audit.repo.js';
import { verifierMontant, formatMontant } from '../Rules/montants.rules.js';
import { ErreurMetier } from '../Rules/erreurs.rules.js';

export async function creer({ compteId, mandataireId, droits, plafond, dateFin, reference }) {
  const compte = compteId ? await compteRepo.trouver(compteId) : null;
  if (!compte) throw new ErreurMetier('Choisissez un compte.');
  if (!mandataireId || !(await clientRepo.trouver(mandataireId))) throw new ErreurMetier('Choisissez le mandataire.');
  if (compte.titulaires.includes(mandataireId)) throw new ErreurMetier('Le mandataire ne peut pas être titulaire du compte.');
  if (await mandatRepo.trouverValide(compteId, mandataireId)) throw new ErreurMetier('Une procuration valide existe déjà pour ce mandataire sur ce compte.');
  const d = { depot: !!droits?.depot, retrait: !!droits?.retrait, virement: !!droits?.virement };
  if ((d.depot || d.retrait || d.virement) && !verifierMontant(plafond)) throw new ErreurMetier('Le plafond par opération est obligatoire (nombre strictement positif).');
  if (dateFin && dateFin < new Date().toISOString().slice(0, 10)) throw new ErreurMetier('La date de fin est déjà passée.');
  if (!reference || !reference.trim()) throw new ErreurMetier('Indiquez la référence du document de procuration.');

  return withTransaction(async db => {
    const id = await mandatRepo.creer({ compteId, mandataireId, droits: d, plafond: plafond || 0, dateFin, reference: reference.trim() }, db);
    await notifRepo.notifier(mandataireId, 'info', 'Procuration reçue', `Vous pouvez agir sur le compte #${compteId} (plafond ${formatMontant(plafond || 0)}).`, db);
    for (const t of compte.titulaires) {
      await notifRepo.notifier(t, 'info', 'Procuration accordée', `Un mandataire peut agir sur votre compte #${compteId}.`, db);
    }
    await auditRepo.journaliser('info', 'Admin', 'Procuration créée', `#${id} · compte #${compteId} → client #${mandataireId} · ${reference.trim()}`, db);
    return { id, message: 'Procuration enregistrée.' };
  });
}

export async function revoquer(id, utilisateur) {
  const m = await mandatRepo.trouver(id);
  if (!m || !m.actif) throw new ErreurMetier('Procuration introuvable.', 404);
  if (utilisateur.role === 'client') {
    const compte = await compteRepo.trouver(m.compte_id);
    if (!compte.titulaires.includes(utilisateur.clientId)) throw new ErreurMetier('Seul un titulaire peut révoquer cette procuration.', 403);
  }
  return withTransaction(async db => {
    await mandatRepo.revoquer(id, db);
    await notifRepo.notifier(m.mandataire_id, 'alerte', 'Procuration révoquée', `Votre procuration sur le compte #${m.compte_id} a été révoquée.`, db);
    await auditRepo.journaliser('alerte', utilisateur.role === 'admin' ? 'Admin' : `Client #${utilisateur.clientId}`, 'Procuration révoquée', `#${id} · compte #${m.compte_id}`, db);
    return { message: 'Procuration révoquée.' };
  });
}

export async function lister(utilisateur) {
  const lignes = await mandatRepo.lister({ clientId: utilisateur.role === 'client' ? utilisateur.clientId : null });
  return lignes.map(mandatRepo.versJson);
}
