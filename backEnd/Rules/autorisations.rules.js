import { formatMontant, SEUIL_ALERTE } from './montants.rules.js';

// Retourne null si l'opération est autorisée, sinon le message d'erreur.
// Un titulaire (ou le guichet : parId = null) peut tout faire ; un mandataire est limité par sa procuration.
export function autoriser(parId, compte, mandat, action, montant) {
  if (parId == null || compte.titulaires.includes(parId)) return null;
  if (!mandat) return 'Aucune procuration valide sur ce compte.';
  if (!mandat.autorise(action)) return `La procuration n'autorise pas cette opération (${action}).`;
  if (montant > mandat.plafond) return `Montant supérieur au plafond de la procuration (${formatMontant(mandat.plafond)}).`;
  return null;
}

export const estSensible = (montant, viaMandat) => montant >= SEUIL_ALERTE || viaMandat;
