import { pool } from '../db/connectDb.js';

// clientId = null  ->  notification destinée à l'administration
export async function notifier(clientId, niveau, titre, detail, db = pool) {
  await db.query(`INSERT INTO notifications (client_id, niveau, titre, detail) VALUES ($1,$2,$3,$4)`, [clientId, niveau, titre, detail]);
}
export async function lister(clientId, db = pool) {
  const { rows } = await db.query(
    `SELECT id, niveau, titre, detail, lu, created_at AS date FROM notifications
     WHERE client_id IS NOT DISTINCT FROM $1 ORDER BY id DESC LIMIT 100`, [clientId]);
  return rows;
}
export async function compterNonLues(clientId, db = pool) {
  const { rows } = await db.query(`SELECT count(*)::int AS n FROM notifications WHERE client_id IS NOT DISTINCT FROM $1 AND NOT lu`, [clientId]);
  return rows[0].n;
}
export async function marquerLu(id, clientId, db = pool) {
  await db.query(`UPDATE notifications SET lu = TRUE WHERE id = $1 AND client_id IS NOT DISTINCT FROM $2`, [id, clientId]);
}
export async function toutMarquerLu(clientId, db = pool) {
  await db.query(`UPDATE notifications SET lu = TRUE WHERE client_id IS NOT DISTINCT FROM $1`, [clientId]);
}
