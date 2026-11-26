import 'dotenv/config';
import pg from 'pg';

// BIGINT (montants en centimes) -> nombre JS ; NUMERIC (taux) -> nombre ; DATE -> "YYYY-MM-DD"
pg.types.setTypeParser(20, v => parseInt(v, 10));
pg.types.setTypeParser(1700, v => parseFloat(v));
pg.types.setTypeParser(1082, v => v);

// En ligne (Supabase, Neon, Render...) la connexion exige SSL ; en local (localhost) non.
const url = process.env.DATABASE_URL ?? '';
const distant = url && !/localhost|127\.0\.0\.1/.test(url);
export const pool = new pg.Pool({ connectionString: url, ssl: distant ? { rejectUnauthorized: false } : false });

// Exécute fn(client) dans une transaction : COMMIT si tout réussit, ROLLBACK au premier échec.
// C'est ce qui rend les virements ATOMIQUES (règle 6).
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const resultat = await fn(client);
    await client.query('COMMIT');
    return resultat;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
