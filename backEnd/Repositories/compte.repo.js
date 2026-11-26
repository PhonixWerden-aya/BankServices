import { pool } from '../db/connectDb.js';

const COLONNES = `c.id, c.type, c.client_id, c.solde, c.decouvert, c.taux, c.nom,
  (SELECT json_agg(t.client_id ORDER BY t.client_id) FROM compte_titulaires t WHERE t.compte_id = c.id) AS titulaires,
  (SELECT json_agg(cl.prenom || ' ' || cl.nom ORDER BY cl.id) FROM compte_titulaires t
     JOIN clients cl ON cl.id = t.client_id WHERE t.compte_id = c.id) AS titulaires_noms`;
const DROIT = { depot: 'droit_depot', retrait: 'droit_retrait', virement: 'droit_virement' };

// verrou = true -> SELECT ... FOR UPDATE : personne d'autre ne modifie ce compte avant la fin de la transaction.
export async function trouver(id, db = pool, verrou = false) {
  const { rows } = await db.query(`SELECT ${COLONNES} FROM comptes c WHERE c.id = $1 ${verrou ? 'FOR UPDATE OF c' : ''}`, [id]);
  return rows[0] ?? null;
}
export async function lister(filtreType = null, db = pool) {
  const { rows } = await db.query(
    `SELECT ${COLONNES}, false AS via_mandat FROM comptes c WHERE ($1::text IS NULL OR c.type = $1) ORDER BY c.id`, [filtreType]);
  return rows;
}
// Comptes dont le client est titulaire OU mandataire (avec le droit demandé, s'il y en a un).
export async function accessibles(clientId, action = null, db = pool) {
  const droit = DROIT[action];
  const { rows } = await db.query(
    `SELECT ${COLONNES},
       NOT EXISTS (SELECT 1 FROM compte_titulaires t WHERE t.compte_id = c.id AND t.client_id = $1) AS via_mandat
     FROM comptes c
     WHERE EXISTS (SELECT 1 FROM compte_titulaires t WHERE t.compte_id = c.id AND t.client_id = $1)
        OR EXISTS (SELECT 1 FROM mandats m WHERE m.compte_id = c.id AND m.mandataire_id = $1 AND m.actif
                   AND (m.date_fin IS NULL OR m.date_fin >= CURRENT_DATE) ${droit ? `AND m.${droit}` : ''})
     ORDER BY c.id`, [clientId]);
  return rows;
}
export async function creer({ type, clientId, decouvert = 0, taux = null, nom = null }, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO comptes (type, client_id, solde, decouvert, taux, nom) VALUES ($1,$2,0,$3,$4,$5) RETURNING id`,
    [type, clientId, decouvert, taux, nom]);
  return rows[0].id;
}
export async function ajouterTitulaire(compteId, clientId, db = pool) {
  await db.query(`INSERT INTO compte_titulaires (compte_id, client_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [compteId, clientId]);
}
export async function remplacerTitulaire(compteId, clientId, db = pool) {
  await db.query(`DELETE FROM compte_titulaires WHERE compte_id = $1`, [compteId]);
  await ajouterTitulaire(compteId, clientId, db);
  await db.query(`UPDATE comptes SET client_id = $2 WHERE id = $1`, [compteId, clientId]);
}
export async function majSolde(id, solde, db = pool) {
  await db.query(`UPDATE comptes SET solde = $2 WHERE id = $1`, [id, solde]);
}
