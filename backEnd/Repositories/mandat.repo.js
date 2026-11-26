import { pool } from '../db/connectDb.js';
import { Mandat } from '../Models/Mandat.model.js';

const SELECT = `SELECT m.*, c.client_id AS mandant_id,
  (SELECT cl.prenom || ' ' || cl.nom FROM clients cl WHERE cl.id = m.mandataire_id) AS mandataire_nom,
  (SELECT cl.prenom || ' ' || cl.nom FROM clients cl WHERE cl.id = c.client_id) AS mandant_nom
  FROM mandats m JOIN comptes c ON c.id = m.compte_id`;
const VALIDE = `m.actif AND (m.date_fin IS NULL OR m.date_fin >= CURRENT_DATE)`;

export const versModel = r => r && new Mandat({
  id: r.id, compteId: r.compte_id, mandataireId: r.mandataire_id, plafond: r.plafond, dateFin: r.date_fin, reference: r.reference, actif: r.actif,
  droits: { depot: r.droit_depot, retrait: r.droit_retrait, virement: r.droit_virement },
});
export const versJson = r => ({ ...versModel(r), mandantId: r.mandant_id, mandantNom: r.mandant_nom, mandataireNom: r.mandataire_nom });

export async function trouver(id, db = pool) {
  const { rows } = await db.query(`${SELECT} WHERE m.id = $1`, [id]);
  return rows[0] ?? null;
}
export async function trouverValide(compteId, mandataireId, db = pool) {
  const { rows } = await db.query(`${SELECT} WHERE m.compte_id = $1 AND m.mandataire_id = $2 AND ${VALIDE}`, [compteId, mandataireId]);
  return versModel(rows[0]) ?? null;
}
export async function listerParCompte(compteId, db = pool) {
  const { rows } = await db.query(`${SELECT} WHERE m.compte_id = $1 AND ${VALIDE} ORDER BY m.id`, [compteId]);
  return rows;
}
// Admin : tous ; sinon donnés (titulaire) et reçus (mandataire) par un client
export async function lister({ clientId = null } = {}, db = pool) {
  const { rows } = await db.query(
    `${SELECT} WHERE ($1::int IS NULL OR m.mandataire_id = $1
        OR EXISTS (SELECT 1 FROM compte_titulaires t WHERE t.compte_id = m.compte_id AND t.client_id = $1))
     ORDER BY m.id DESC`, [clientId]);
  return rows;
}
export async function creer(d, db = pool) {
  const { rows } = await db.query(
    `INSERT INTO mandats (compte_id, mandataire_id, droit_depot, droit_retrait, droit_virement, plafond, date_fin, reference)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [d.compteId, d.mandataireId, d.droits.depot, d.droits.retrait, d.droits.virement, d.plafond, d.dateFin || null, d.reference]);
  return rows[0].id;
}
export async function revoquer(id, db = pool) {
  await db.query(`UPDATE mandats SET actif = FALSE WHERE id = $1`, [id]);
}
