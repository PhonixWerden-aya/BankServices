// PARADIGME : procédural. Chaque fonction a des paramètres clairs et retourne un résultat exploitable
// { ok, msg }. Elles agissent sur des objets du domaine (Models) et ne connaissent NI SQL NI HTTP.
import { verifierMontant, formatMontant } from './montants.rules.js';

const OK = msg => ({ ok: true, msg });
const KO = msg => ({ ok: false, msg });

export function effectuerDepot(compte, montant) {
  if (!verifierMontant(montant)) return KO('Le montant du dépôt doit être strictement positif.');
  compte.crediter(montant);
  return OK(`Dépôt de ${formatMontant(montant)} effectué. Nouveau solde : ${formatMontant(compte.solde)}.`);
}

export function effectuerRetrait(compte, montant) {
  if (!verifierMontant(montant)) return KO('Le montant du retrait doit être strictement positif.');
  if (!compte.peutRetirer(montant)) { // polymorphisme : la règle dépend du type de compte
    return KO(`Retrait refusé : solde disponible insuffisant (${formatMontant(compte.disponible)}).`);
  }
  compte.debiter(montant);
  return OK(`Retrait de ${formatMontant(montant)} effectué. Nouveau solde : ${formatMontant(compte.solde)}.`);
}

// Atomique en mémoire : TOUTES les vérifications précèdent la moindre modification.
export function effectuerVirement(source, destination, montant) {
  if (source.id === destination.id) return KO('Un virement doit concerner deux comptes distincts.');
  if (!verifierMontant(montant)) return KO('Le montant du virement doit être strictement positif.');
  if (!source.peutRetirer(montant)) {
    return KO(`Virement refusé : solde disponible insuffisant (${formatMontant(source.disponible)}).`);
  }
  source.debiter(montant);
  destination.crediter(montant);
  return OK(`Virement de ${formatMontant(montant)} du compte #${source.id} vers #${destination.id} réalisé.`);
}

// Impératif : total des montants d'un type donné (boucle + condition).
export function calculerTotalOperations(operations, type) {
  let total = 0;
  for (const op of operations) {
    if (op.type === type) total += op.montant;
  }
  return total;
}
