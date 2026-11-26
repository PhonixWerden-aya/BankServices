import { CompteCourant } from './CompteCourant.model.js';
import { CompteEpargne } from './CompteEpargne.model.js';
import { CompteCollectif } from './CompteCollectif.model.js';

// Fabrique : transforme une ligne SQL en objet du bon type (polymorphisme).
export class Banque {
  static construireCompte(ligne) {
    const base = { id: ligne.id, clientId: ligne.client_id, solde: ligne.solde, titulaires: ligne.titulaires ?? undefined };
    switch (ligne.type) {
      case 'courant':   return new CompteCourant({ ...base, decouvert: ligne.decouvert });
      case 'epargne':   return new CompteEpargne({ ...base, taux: ligne.taux });
      case 'collectif': return new CompteCollectif({ ...base, nom: ligne.nom });
      default: throw new Error(`Type de compte inconnu : ${ligne.type}`);
    }
  }
}
