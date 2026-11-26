import { api } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Async, Badge, NotifList } from '../../components/ui.jsx';
import { fmt } from '../../utils/format.js';

export default function Accueil({ go }) {
  const { user } = useAuth();
  const q = useFetch(async () => {
    const [comptes, demandes, notifs] = await Promise.all([api.get('/comptes'), api.get('/demandes?statut=attente'), api.get('/notifications')]);
    return { comptes, demandes, notifs };
  });
  return (
    <>
      <h1>Bonjour {user.nom.split(' ')[0]} 👋</h1><p className="sub">Vos comptes et les comptes sur lesquels vous avez une procuration.</p>
      <Async q={q}>{({ comptes, demandes, notifs }) => (
        <>
          <div className="acc-grid">{comptes.length ? comptes.map(c => (
            <div key={c.id} className={`acc ${c.type}`}>
              <div><Badge t={c.type} /> <small>#{c.id}{c.type === 'collectif' ? ` · ${c.nom}` : ''}</small></div>
              <div className="big">{fmt(c.solde)}</div><div className="note">Disponible : {fmt(c.disponible)}</div>
              {c.type === 'collectif' && <div className="note">Titulaires : {c.titulairesNoms.join(', ')}</div>}
              {c.viaMandat && <div className="via">Via procuration de {c.titulaireNom}</div>}
            </div>)) : <p className="empty">Aucun compte.</p>}</div>
          {demandes.length > 0 && <div className="info">⏳ {demandes.length} virement(s) en attente de validation par la banque.</div>}
          <div className="card" style={{ marginTop: 18 }}><h3>Dernières notifications</h3><NotifList liste={notifs.notifications.slice(0, 4)} /></div>
          <button className="btn" onClick={() => go('virement')}>Faire un virement</button>
        </>
      )}</Async>
    </>
  );
}
