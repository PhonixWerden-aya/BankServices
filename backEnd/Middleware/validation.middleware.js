import { parseMontant } from '../Rules/montants.rules.js';
import { ErreurMetier } from '../Rules/erreurs.rules.js';

export function entier(valeur, nom = 'identifiant') {
  const n = Number(valeur);
  if (!Number.isInteger(n) || n <= 0) throw new ErreurMetier(`Valeur invalide : ${nom}.`);
  return n;
}
export const entierOuNull = v => (v === undefined || v === null || v === '' ? null : entier(v));

export function montantObligatoire(valeur) {
  const m = parseMontant(valeur);
  if (m === null) throw new ErreurMetier('Montant invalide : nombre positif avec 2 décimales maximum.');
  return m;
}
