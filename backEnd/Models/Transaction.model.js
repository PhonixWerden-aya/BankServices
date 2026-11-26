export class Transaction {
  static TYPES = { depot: 'Dépôt', retrait: 'Retrait', virement_out: 'Virement émis', virement_in: 'Virement reçu' };

  constructor({ id, compteId, type, montant, soldeApres, libelle, date, ref = null, parClientId = null, membreId = null, viaMandat = false }) {
    Object.assign(this, { id, compteId, type, montant, soldeApres, libelle, date, ref, parClientId, membreId, viaMandat });
  }
  get estEntrante() { return this.type === 'depot' || this.type === 'virement_in'; }
  get montantSigne() { return this.estEntrante ? this.montant : -this.montant; }
}
