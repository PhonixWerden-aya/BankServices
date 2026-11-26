import { CompteBancaire } from './CompteBancaire.model.js';

// Compte de groupe (sortie, projet...) : plusieurs titulaires, jamais de découvert.
export class CompteCollectif extends CompteBancaire {
  constructor({ nom = '', ...base }) { super(base); this.nom = nom; }
  get type() { return 'collectif'; }
  peutRetirer(montant) { return montant <= this.solde; }
  toJSON() { return { ...super.toJSON(), nom: this.nom }; }
}
