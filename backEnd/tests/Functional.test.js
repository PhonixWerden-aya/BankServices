import { filtrerParType, filtrerParDate, totalParType, calculerFrais, statistiquesParType, apports } from '../Functional/statistiques.functional.js';

const ops = Object.freeze([
  Object.freeze({ type: 'depot', montant: 1000, date: '2026-11-01T10:00:00Z', membreId: 1 }),
  Object.freeze({ type: 'depot', montant: 500, date: '2026-11-05T10:00:00Z', membreId: 2 }),
  Object.freeze({ type: 'retrait', montant: 300, date: '2026-11-10T10:00:00Z', membreId: 1 }),
]);

describe('fonctions pures (statistiques)', () => {
  test('totalParType avec filter/map/reduce', () => {
    expect(totalParType(ops, 'depot')).toBe(1500);
    expect(totalParType(ops, 'retrait')).toBe(300);
    expect(totalParType(ops, 'virement_in')).toBe(0);
  });
  test('filtrerParType et filtrerParDate', () => {
    expect(filtrerParType(ops, 'depot')).toHaveLength(2);
    expect(filtrerParType(ops, 'all')).toHaveLength(3);
    expect(filtrerParDate(ops, '2026-11-02', '2026-11-30')).toHaveLength(2);
    expect(filtrerParDate(ops, '', '')).toHaveLength(3);
  });
  test('calculerFrais : 0,5 %', () => {
    expect(calculerFrais(200000)).toBe(1000);
    expect(calculerFrais(0)).toBe(0);
  });
  test('statistiquesParType', () => {
    const s = statistiquesParType(ops);
    expect(s.find(x => x.type === 'depot')).toEqual({ type: 'depot', nombre: 2, total: 1500 });
  });
  test('apports par membre', () => {
    expect(apports([1, 2], ops)).toEqual([
      { clientId: 1, depots: 1000, sorties: 300, net: 700 },
      { clientId: 2, depots: 500, sorties: 0, net: 500 },
    ]);
  });
  test('pureté : les données d\'entrée (gelées) ne sont jamais modifiées', () => {
    expect(() => { statistiquesParType(ops); apports([1], ops); filtrerParDate(ops, '2026-11-01', ''); }).not.toThrow();
    expect(ops).toHaveLength(3);
  });
});
