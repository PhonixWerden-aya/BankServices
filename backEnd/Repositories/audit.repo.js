import { pool } from '../db/connectDb.js';

export async function journaliser(niveau, acteur, action, detail, db = pool) {
  await db.query(`INSERT INTO journal_audit (niveau, acteur, action, detail) VALUES ($1,$2,$3,$4)`, [niveau, acteur, action, detail]);
}
export async function lister(niveau = null, db = pool) {
  const { rows } = await db.query(
    `SELECT id, niveau, acteur, action, detail, created_at AS date FROM journal_audit
     WHERE ($1::text IS NULL OR niveau = $1) ORDER BY id DESC LIMIT 60`, [niveau]);
  return rows;
}
