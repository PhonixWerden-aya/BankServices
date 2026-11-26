import { useState } from 'react';
import { api, qs } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Async, Badge, NotifList } from '../../components/ui.jsx';
import { dt } from '../../utils/format.js';

export default function Securite() {
  const { refreshBadges } = useAuth();
  const [niveau, setNiveau] = useState('all');
  const notifs = useFetch(() => api.get('/notifications'));
  const journal = useFetch(() => api.get('/notifications/journal' + qs({ niveau })), [niveau]);
  const apres = () => { notifs.reload(); refreshBadges(); };
  return (
    <>
      <h1>Sécurité & alertes</h1><p className="sub">Alertes pour les opérations sensibles (≥ 100 000,00 DA, via mandataire, ou refusées) et journal d'audit complet.</p>
      <div className="card"><h3>Alertes de l'administration</h3>
        <div className="toolbar"><button className="btn sm sec" onClick={async () => { await api.post('/notifications/lire-tout'); apres(); }}>Tout marquer comme lu</button></div>
        <Async q={notifs}>{d => <NotifList liste={d.notifications.slice(0, 12)} onLu={async id => { await api.post(`/notifications/${id}/lu`); apres(); }} />}</Async></div>
      <div className="card"><h3>Journal d'audit</h3>
        <div className="toolbar"><select value={niveau} onChange={e => setNiveau(e.target.value)}><option value="all">Tous les niveaux</option><option value="info">Info</option><option value="alerte">Alertes</option></select></div>
        <Async q={journal}>{l => l.length ? (
          <table><thead><tr><th>Date</th><th>Niveau</th><th>Acteur</th><th>Action</th><th>Détail</th></tr></thead>
            <tbody>{l.map(j => <tr key={j.id}><td>{dt(j.date)}</td><td><Badge t={j.niveau} /></td><td>{j.acteur}</td><td>{j.action}</td><td>{j.detail}</td></tr>)}</tbody></table>
        ) : <p className="empty">Journal vide.</p>}</Async></div>
    </>
  );
}
