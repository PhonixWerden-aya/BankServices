// PARADIGME : déclaratif. On DÉCRIT le résultat voulu en SQL ; PostgreSQL choisit comment l'obtenir.
import { pool } from '../db/connectDb.js';

const SELECT = `SELECT c.id, c.nom, c.prenom, c.email, c.telephone, c.adresse,
  (SELECT count(*)::int FROM compte_titulaires t WHERE t.client_id = c.id) AS nb_comptes
  FROM clients c`;

export async function lister(q = '', db = pool) {
  const motif = `%${q.trim()}%`;
  const { rows } = await db.query(
    `${SELECT} WHERE $1 = '%%' OR concat_ws(' ', c.id, c.nom, c.prenom, c.email, c.telephone) ILIKE $1 ORDER BY c.id`, [motif]);
  return rows;
}
export async function trouver(id, db = pool) {
  const { rows } = await db.query(`${SELECT} WHERE c.id = $1`, [id]);
  return rows[0] ?? null;
}
export async function creer({ nom, prenom, email, telephone, adresse }, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO clients (nom, prenom, email, telephone, adresse) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
    [nom, prenom, email, telephone, adresse]);
  return rows[0].id;
}
export async function modifier(id, { nom, prenom, email, telephone, adresse }, db = pool) {
  await db.query(`UPDATE clients SET nom=$2, prenom=$3, email=$4, telephone=$5, adresse=$6 WHERE id=$1`,
    [id, nom, prenom, email, telephone, adresse]);
}
