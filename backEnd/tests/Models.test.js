import { CompteBancaire } from '../Models/CompteBancaire.model.js';
import { CompteCourant } from '../Models/CompteCourant.model.js';
import { CompteEpargne } from '../Models/CompteEpargne.model.js';
import { CompteCollectif } from '../Models/CompteCollectif.model.js';
import { Mandat } from '../Models/Mandat.model.js';
import { Banque } from '../Models/Banque.model.js';

describe('POO : comptes', () => {
  test('CompteBancaire est abstrait', () => {
    expect(() => new CompteBancaire({ id: 1, clientId: 1 })).toThrow();
  });
  test('héritage : courant et épargne sont des CompteBancaire', () => {
    expect(new CompteCourant({ id: 1, clientId: 1 })).toBeInstanceOf(CompteBancaire);
    expect(new CompteEpargne({ id: 2, clientId: 1 })).toBeInstanceOf(CompteBancaire);
  });
  test('encapsulation : le solde ne se modifie pas directement', () => {
    const c = new CompteCourant({ id: 1, clientId: 1, solde: 1000 });
    expect(() => { c.solde = 999999; }).toThrow();
    expect(c.solde).toBe(1000);
  });
  test('polymorphisme : le courant autorise le découvert, pas l\'épargne ni le collectif', () => {
    const courant = new CompteCourant({ id: 1, clientId: 1, solde: 1000, decouvert: 500 });
    const epargne = new CompteEpargne({ id: 2, clientId: 1, solde: 1000, taux: 2 });
    const collectif = new CompteCollectif({ id: 3, clientId: 1, solde: 1000, nom: 'Sortie', titulaires: [1, 2] });
    expect(courant.peutRetirer(1500)).toBe(true);
    expect(courant.peutRetirer(1501)).toBe(false);
    expect(epargne.peutRetirer(1001)).toBe(false);
    expect(collectif.peutRetirer(1001)).toBe(false);
    expect(collectif.titulaires).toEqual([1, 2]);
  });
  test('fabrique Banque.construireCompte', () => {
    const c = Banque.construireCompte({ id: 5, type: 'epargne', client_id: 2, solde: 100, taux: 3 });
    expect(c).toBeInstanceOf(CompteEpargne);
    expect(c.titulaires).toEqual([2]);
    expect(() => Banque.construireCompte({ type: 'x' })).toThrow();
  });
});

describe('Mandat', () => {
  const m = (o = {}) => new Mandat({ id: 1, compteId: 1, mandataireId: 2, droits: { retrait: true }, plafond: 100, ...o });
  test('valide par défaut, expiré si date dépassée, inactif si révoqué', () => {
    expect(m().estValide()).toBe(true);
    expect(m({ dateFin: '2000-01-01' }).estValide()).toBe(false);
    expect(m({ actif: false }).estValide()).toBe(false);
  });
  test('autorise seulement les droits accordés', () => {
    expect(m().autorise('retrait')).toBe(true);
    expect(m().autorise('virement')).toBe(false);
  });
});
