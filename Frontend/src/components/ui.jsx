import { useEffect } from 'react';
import { LBL, dt, estEntrante, fmt } from '../utils/format.js';

export const Badge = ({ t }) => <span className={`badge b-${t}`}>{LBL[t] ?? t}</span>;

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const f = e => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="modal"><h2>{title}</h2>{children}</div>
    </div>
  );
}

export const Chargement = () => <p className="empty">Chargement…</p>;
export const Erreur = ({ message, onRetry }) => (
  <div className="info err">⚠ {message} {onRetry && <button className="btn sm sec" onClick={onRetry}>Réessayer</button>}</div>
);
// <Async q={useFetch(...)}>{data => ...}</Async>
export function Async({ q, children }) {
  if (!q.data) return q.error ? <Erreur message={q.error} onRetry={q.reload} /> : <Chargement />;
  return children(q.data);
}

export function OpsTable({ ops }) {
  return (
    <table>
      <thead><tr><th>Date</th><th>Compte</th><th>Type</th><th>Libellé</th><th className="num">Montant</th><th className="num">Solde après</th></tr></thead>
      <tbody>
        {ops.length ? ops.map(o => (
          <tr key={o.id}>
            <td>{dt(o.date)}</td><td>#{o.compteId}</td><td><Badge t={o.type} /></td>
            <td>{o.libelle}{o.parNom && <small>par {o.parNom}{o.viaMandat ? ' (mandataire)' : ''}</small>}</td>
            <td className="num">{estEntrante(o.type) ? <span className="pos">+ {fmt(o.montant)}</span> : <span className="neg">− {fmt(o.montant)}</span>}</td>
            <td className="num">{fmt(o.soldeApres)}</td>
          </tr>
        )) : <tr><td colSpan="6" className="empty">Aucune opération.</td></tr>}
      </tbody>
    </table>
  );
}

export function NotifList({ liste, onLu }) {
  if (!liste.length) return <p className="empty">Aucune notification.</p>;
  return liste.map(n => (
    <div key={n.id} className={`notif ${n.niveau} ${n.lu ? '' : 'new'}`}>
      <div><Badge t={n.niveau} /> {n.titre}<small>{n.detail} · {dt(n.date)}</small></div>
      {!n.lu && onLu && <button className="btn sm sec" onClick={() => onLu(n.id)}>Lu</button>}
    </div>
  ));
}
