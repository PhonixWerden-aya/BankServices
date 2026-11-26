// Procuration : un mandataire agit sur le compte d'un titulaire, dans les limites fixées.
export class Mandat {
  constructor({ id, compteId, mandataireId, droits, plafond, dateFin = null, reference = '', actif = true }) {
    Object.assign(this, { id, compteId, mandataireId, droits, plafond, dateFin, reference, actif });
  }
  estValide(aujourdhui = new Date().toISOString().slice(0, 10)) {
    return this.actif && (!this.dateFin || aujourdhui <= this.dateFin);
  }
  autorise(action) { return this.estValide() && Boolean(this.droits[action]); }
}
