export class Client {
  constructor({ id, nom, prenom, email, telephone = '', adresse = '' }) {
    Object.assign(this, { id, nom, prenom, email, telephone, adresse });
  }
  get nomComplet() { return `${this.prenom} ${this.nom}`; }
  toJSON() { return { ...this, nomComplet: this.nomComplet }; }
}
