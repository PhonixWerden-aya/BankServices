// PARADIGME : orienté objet. Classe ABSTRAITE : on ne l'instancie pas directement.
export class CompteBancaire {
  #solde; // ENCAPSULATION : le solde n'est modifiable que par crediter() / debiter()

  constructor({ id, clientId, solde = 0, titulaires }) {
    if (new.target === CompteBancaire) throw new Error('CompteBancaire est abstrait.');
    this.id = id;
    this.clientId = clientId;                       // titulaire principal
    this.titulaires = titulaires?.length ? titulaires : [clientId];
    this.#solde = solde;
  }

  get type() { throw new Error('type : à définir dans la sous-classe.'); }
  get solde() { return this.#solde; }
  get disponible() { return this.#solde; }          // redéfini par CompteCourant (découvert)

  crediter(montant) { this.#solde += montant; }
  debiter(montant) { this.#solde -= montant; }
  peutRetirer(montant) { return montant <= this.disponible; }

  toJSON() {
    return { id: this.id, type: this.type, clientId: this.clientId, titulaires: this.titulaires, solde: this.solde, disponible: this.disponible };
  }
}
