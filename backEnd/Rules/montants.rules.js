// PARADIGMES : procédural (fonctions réutilisables) + impératif (boucles, conditions).
// Tous les montants sont des ENTIERS en centimes (règle 8 : précision décimale exacte).

export const SEUIL_ALERTE = 10000000; // 100 000 DA : opération jugée sensible
export const SIGNES = { depot: 1, virement_in: 1, retrait: -1, virement_out: -1 };

export function verifierMontant(m) {
  return Number.isInteger(m) && m > 0;
}

// "12 000,50" ou "12000.5" -> centimes ; null si invalide (plus de 2 décimales, négatif, texte...)
export function parseMontant(saisie) {
  const t = String(saisie ?? '').trim().replace(',', '.');
  return /^\d+(\.\d{1,2})?$/.test(t) ? Math.round(parseFloat(t) * 100) : null;
}

export function formatMontant(centimes) {
  return (centimes / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' DA';
}

// Impératif : parcourt la collection d'opérations avec une boucle et des conditions.
export function calculerSolde(soldeInitial, operations) {
  let solde = soldeInitial;
  for (const op of operations) {
    if (op.type in SIGNES) solde += SIGNES[op.type] * op.montant;
  }
  return solde;
}
