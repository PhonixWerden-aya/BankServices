// Montants : le backend envoie des CENTIMES (entiers) ; on affiche des DA avec 2 décimales.
export const fmt = c => (c / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' DA';
export const dt = d => new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

export function parseMontant(s) {
  const t = String(s ?? '').trim().replace(',', '.');
  return /^\d+(\.\d{1,2})?$/.test(t) ? Math.round(parseFloat(t) * 100) : null;
}

export const TYPES = { depot: 'Dépôt', retrait: 'Retrait', virement_out: 'Virement émis', virement_in: 'Virement reçu' };
export const STATUTS = { attente: 'En attente', valide: 'Validé', rejete: 'Rejeté', annule: 'Annulé' };
export const LBL = { courant: 'Courant', epargne: 'Épargne', collectif: 'Collectif', info: 'Info', alerte: 'Alerte', ...TYPES, ...STATUTS };
export const estEntrante = t => t === 'depot' || t === 'virement_in';

// Fonctionnel : fonctions pures filter / map / reduce
export const totalParType = (ops, type) => ops.filter(o => o.type === type).map(o => o.montant).reduce((a, b) => a + b, 0);
export const libCompte = c => `#${c.id} · ${c.titulaireNom} · ${LBL[c.type]}`;
