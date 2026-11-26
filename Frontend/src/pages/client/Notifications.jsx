import { api } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Async, NotifList } from '../../components/ui.jsx';

export default function Notifications() {
  const { refreshBadges } = useAuth();
  const q = useFetch(() => api.get('/notifications'));
  const apres = () => { q.reload(); refreshBadges(); };
  return (
    <>
      <h1>Notifications</h1><p className="sub">Chaque opération sur vos comptes génère une notification.</p>
      <div className="toolbar"><button className="btn sm sec" onClick={async () => { await api.post('/notifications/lire-tout'); apres(); }}>Tout marquer comme lu</button></div>
      <div className="card"><Async q={q}>{d => <NotifList liste={d.notifications} onLu={async id => { await api.post(`/notifications/${id}/lu`); apres(); }} />}</Async></div>
    </>
  );
}
