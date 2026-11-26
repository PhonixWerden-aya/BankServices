import { pool } from '../db/connectDb.js';

const SELECT = `SELECT d.id, d.src_id, d.dst_id, d.montant, d.par_client_id, d.statut, d.motif, d.created_at, d.traitee_at,
  (SELECT cl.prenom || ' ' || cl.nom FROM clients cl WHERE cl.id = d.par_client_id) AS par_nom,
  (SELECT c.solde + c.decouvert FROM comptes c WHERE c.id = d.src_id) AS disponible_source,
  NOT EXISTS (SELECT 1 FROM compte_titulaires t WHERE t.compte_id = d.src_id AND t.client_id = d.par_client_id) AS par_mandataire
  FROM demandes_virement d`;

export const versJson = r => ({
  id: r.id, srcId: r.src_id, dstId: r.dst_id, montant: r.montant, parClientId: r.par_client_id, parNom: r.par_nom,
  parMandataire: r.par_mandataire, statut: r.statut, motif: r.motif, date: r.created_at, traiteeLe: r.traitee_at, disponibleSource: r.disponible_source,
});

export async function trouver(id, db = pool, verrou = false) {
  const { rows } = await db.query(`SELECT * FROM demandes_virement WHERE id = $1 ${verrou ? 'FOR UPDATE' : ''}`, [id]);
  return rows[0] ?? null;
}
// statut : null = toutes ; clientId : demandes envoyées par lui OU portant sur des comptes qu'il peut voir (compteIds)
export async function lister({ statut = null, clientId = null, compteIds = [] } = {}, db = pool) {
  const ids = compteIds.map(Number).filter(Number.isInteger);
  const { rows } = await db.query(
    `${SELECT} WHERE ($1::text IS NULL OR d.statut = $1)
       AND ($2::int IS NULL OR d.par_client_id = $2 ${ids.length ? `OR d.src_id IN (${ids.join(',')})` : ''})
     ORDER BY d.id DESC`, [statut, clientId]);
  return rows.map(versJson);
}
export async function creer({ srcId, dstId, montant, parClientId }, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO demandes_virement (src_id, dst_id, montant, par_client_id) VALUES ($1,$2,$3,$4) RETURNING id`,
    [srcId, dstId, montant, parClientId]);
  return rows[0].id;
}
export async function changerStatut(id, statut, motif = null, db = pool) {
  await db.query(`UPDATE demandes_virement SET statut = $2, motif = $3, traitee_at = now() WHERE id = $1`, [id, statut, motif]);
}
