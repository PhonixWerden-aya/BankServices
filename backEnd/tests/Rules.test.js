import { verifierMontant, parseMontant, calculerSolde } from '../Rules/montants.rules.js';
import { effectuerDepot, effectuerRetrait, effectuerVirement, calculerTotalOperations } from '../Rules/operations.rules.js';
import { autoriser } from '../Rules/autorisations.rules.js';
import { CompteCourant } from '../Models/CompteCourant.model.js';
import { CompteEpargne } from '../Models/CompteEpargne.model.js';
import { Mandat } from '../Models/Mandat.model.js';

const courant = (solde, decouvert = 0, id = 1) => new CompteCourant({ id, clientId: 1, solde, decouvert });

describe('montants', () => {
  test('verifierMontant', () => {
    expect(verifierMontant(1)).toBe(true);
    expect(verifierMontant(0)).toBe(false);
    expect(verifierMontant(-5)).toBe(false);
    expect(verifierMontant(1.5)).toBe(false);
    expect(verifierMontant('10')).toBe(false);
  });
  test('parseMontant : 2 décimales maximum, pas de négatif', () => {
    expect(parseMontant('12000')).toBe(1200000);
    expect(parseMontant('10,5')).toBe(1050);
    expect(parseMontant('0.29')).toBe(29);
    expect(parseMontant('12.345')).toBeNull();
    expect(parseMontant('-5')).toBeNull();
    expect(parseMontant('abc')).toBeNull();
  });
  test('calculerSolde parcourt les opérations', () => {
    const ops = [{ type: 'depot', montant: 500 }, { type: 'retrait', montant: 200 }, { type: 'virement_in', montant: 50 }];
    expect(calculerSolde(1000, ops)).toBe(1350);
  });
});

describe('effectuerRetrait / effectuerDepot', () => {
  test('exemple du sujet : solde 50 000 DA, retrait 12 000 DA -> 38 000 DA', () => {
    const c = courant(5000000);
    const r = effectuerRetrait(c, 1200000);
    expect(r.ok).toBe(true);
    expect(c.solde).toBe(3800000);
  });
  test('retrait refusé au-delà du disponible, solde inchangé', () => {
    const c = courant(1000);
    const r = effectuerRetrait(c, 1001);
    expect(r.ok).toBe(false);
    expect(r.msg).toContain('insuffisant');
    expect(c.solde).toBe(1000);
  });
  test('découvert autorisé sur le compte courant seulement', () => {
    expect(effectuerRetrait(courant(1000, 500), 1500).ok).toBe(true);
    expect(effectuerRetrait(new CompteEpargne({ id: 2, clientId: 1, solde: 1000, taux: 1 }), 1500).ok).toBe(false);
  });
  test('montant nul ou négatif refusé', () => {
    const c = courant(1000);
    expect(effectuerDepot(c, 0).ok).toBe(false);
    expect(effectuerDepot(c, -10).ok).toBe(false);
    expect(effectuerRetrait(c, 0).ok).toBe(false);
    expect(c.solde).toBe(1000);
  });
  test('dépôt valide', () => {
    const c = courant(1000);
    expect(effectuerDepot(c, 250).ok).toBe(true);
    expect(c.solde).toBe(1250);
  });
});

describe('effectuerVirement (atomique)', () => {
  test('succès : débit et crédit ensemble', () => {
    const a = courant(1000, 0, 1), b = courant(0, 0, 2);
    expect(effectuerVirement(a, b, 400).ok).toBe(true);
    expect([a.solde, b.solde]).toEqual([600, 400]);
  });
  test('échec : AUCUN des deux comptes n\'est modifié', () => {
    const a = courant(1000, 0, 1), b = courant(0, 0, 2);
    expect(effectuerVirement(a, b, 5000).ok).toBe(false);
    expect([a.solde, b.solde]).toEqual([1000, 0]);
  });
  test('comptes distincts obligatoires', () => {
    const a = courant(1000, 0, 1);
    expect(effectuerVirement(a, a, 100).ok).toBe(false);
  });
});

describe('calculerTotalOperations', () => {
  test('somme par type', () => {
    const ops = [{ type: 'depot', montant: 100 }, { type: 'depot', montant: 50 }, { type: 'retrait', montant: 30 }];
    expect(calculerTotalOperations(ops, 'depot')).toBe(150);
    expect(calculerTotalOperations(ops, 'retrait')).toBe(30);
    expect(calculerTotalOperations([], 'depot')).toBe(0);
  });
});

describe('autorisations (procuration)', () => {
  const compte = courant(1000);
  const mandat = new Mandat({ id: 1, compteId: 1, mandataireId: 2, droits: { retrait: true }, plafond: 500 });
  test('titulaire et guichet : toujours autorisés', () => {
    expect(autoriser(1, compte, null, 'retrait', 99999)).toBeNull();
    expect(autoriser(null, compte, null, 'retrait', 99999)).toBeNull();
  });
  test('mandataire : sans mandat, mauvais droit, au-dessus du plafond, ok', () => {
    expect(autoriser(2, compte, null, 'retrait', 100)).toContain('Aucune procuration');
    expect(autoriser(2, compte, mandat, 'virement', 100)).toContain("n'autorise pas");
    expect(autoriser(2, compte, mandat, 'retrait', 501)).toContain('plafond');
    expect(autoriser(2, compte, mandat, 'retrait', 500)).toBeNull();
  });
});
