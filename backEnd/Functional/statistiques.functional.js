// PARADIGME : fonctionnel. Fonctions PURES : même entrée -> même sortie, aucune modification
// des données reçues (pas d'effet de bord). On utilise filter / map / reduce.
const TYPES = ['depot', 'retrait', 'virement_in', 'virement_out'];
const jour = d => new Date(d).toISOString().slice(0, 10);

export const filtrerParType = (ops, type) => (!type || type === 'all' ? ops : ops.filter(o => o.type === type));

export const filtrerParDate = (ops, d1, d2) =>
  ops.filter(o => (!d1 || jour(o.date) >= d1) && (!d2 || jour(o.date) <= d2));

export const totalParType = (ops, type) =>
  ops.filter(o => o.type === type).map(o => o.montant).reduce((a, b) => a + b, 0);

export const calculerFrais = totalRetraits => Math.round(totalRetraits * 0.005); // 0,5 % simulé

export const statistiquesParType = ops =>
  TYPES.map(type => ({ type, nombre: ops.filter(o => o.type === type).length, total: totalParType(ops, type) }));

// Apport net de chaque titulaire d'un compte collectif.
export const apports = (titulaires, ops) =>
  titulaires.map(id => {
    const siens = ops.filter(o => o.membreId === id);
    const depots = totalParType(siens, 'depot');
    const sorties = totalParType(siens, 'retrait') + totalParType(siens, 'virement_out');
    return { clientId: id, depots, sorties, net: depots - sorties };
  });
