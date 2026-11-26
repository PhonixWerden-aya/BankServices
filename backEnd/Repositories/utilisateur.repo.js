import { pool } from '../db/connectDb.js';

export async function trouverParEmail(email, db = pool) {
  const { rows } = await db.query(`SELECT id, email, mot_de_passe, role, client_id FROM utilisateurs WHERE email = $1`, [email]);
  return rows[0] ?? null;
}
export async function creerClient(email, hash, clientId, db = pool) {
  await db.query(`INSERT INTO utilisateurs (email, mot_de_passe, role, client_id) VALUES ($1,$2,'client',$3)`, [email, hash, clientId]);
}
export async function changerEmail(clientId, email, db = pool) {
  await db.query(`UPDATE utilisateurs SET email = $2 WHERE client_id = $1`, [clientId, email]);
}
