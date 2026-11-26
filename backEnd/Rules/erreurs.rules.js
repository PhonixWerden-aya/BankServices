// Erreur "métier" : message destiné à l'utilisateur (affiché tel quel dans l'interface).
export class ErreurMetier extends Error {
  constructor(message, statut = 400) {
    super(message);
    this.name = 'ErreurMetier';
    this.statut = statut;
  }
}
