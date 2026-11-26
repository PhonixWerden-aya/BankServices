import { CompteBancaire } from './CompteBancaire.model.js';

// Règle de retrait spécifique : jamais de découvert, le retrait est limité au solde.
export class CompteEpargne extends CompteBancaire {
  constructor({ taux = 0, ...base }) { super(base); this.taux = taux; }
  get type() { return 'epargne'; }
  peutRetirer(montant) { return montant <= this.solde; }
  toJSON() { return { ...super.toJSON(), taux: this.taux }; }
}
