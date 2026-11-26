import { CompteBancaire } from './CompteBancaire.model.js';

// HÉRITAGE + POLYMORPHISME : seul le compte courant autorise un découvert.
export class CompteCourant extends CompteBancaire {
  constructor({ decouvert = 0, ...base }) { super(base); this.decouvert = decouvert; }
  get type() { return 'courant'; }
  get disponible() { return this.solde + this.decouvert; }
  toJSON() { return { ...super.toJSON(), decouvert: this.decouvert }; }
}
