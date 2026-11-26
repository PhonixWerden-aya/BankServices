import { pool } from '../db/connectDb.js';

export async function inserer(op, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO operations (compte_id, type, montant, solde_apres, libelle, ref, par_client_id, membre_id, via_mandat)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
    [op.compteId, op.type, op.montant, op.soldeApres, op.libelle, op.ref ?? null, op.parClientId ?? null, op.membreId ?? null, op.viaMandat ?? false]);
  return rows[0].id;
}

// compteIds : liste d'identifiants autorisés (null = tous, pour l'administrateur)
export async function lister({ compteIds = null, compteId = null, type = null, d1 = null, d2 = null, limite = 500 } = {}, db = pool) {
  const ids = compteIds === null ? null : compteIds.map(Number).filter(Number.isInteger);
  if (ids && ids.length === 0) return [];
  const { rows } = await db.query(
    `SELECT o.id, o.compte_id, o.type, o.montant, o.solde_apres, o.libelle, o.ref, o.par_client_id, o.membre_id, o.via_mandat,
            o.created_at AS date,
            (SELECT cl.prenom || ' ' || cl.nom FROM clients cl WHERE cl.id = o.par_client_id) AS par_nom
     FROM operations o
     WHERE ($1::int IS NULL OR o.compte_id = $1)
       AND ($2::text IS NULL OR o.type = $2)
       AND ($3::date IS NULL OR o.created_at::date >= $3)
       AND ($4::date IS NULL OR o.created_at::date <= $4)
       ${ids ? `AND o.compte_id IN (${ids.join(',')})` : ''}
     ORDER BY o.created_at DESC, o.id DESC LIMIT ${Number(limite) || 500}`,
    [compteId, type, d1 || null, d2 || null]);
  return rows.map(r => ({
    id: r.id, compteId: r.compte_id, type: r.type, montant: r.montant, soldeApres: r.solde_apres, libelle: r.libelle, ref: r.ref,
    parClientId: r.par_client_id, parNom: r.par_nom, membreId: r.membre_id, viaMandat: r.via_mandat, date: r.date,
  }));
}
