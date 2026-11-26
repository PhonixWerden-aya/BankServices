import { api } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Async, Badge } from '../../components/ui.jsx';
import { dt, fmt } from '../../utils/format.js';

export default function MesVirements() {
  const toast = useToast();
  const { user, refreshBadges } = useAuth();
  const q = useFetch(() => api.get('/demandes'));
  const annuler = async id => {
    try { toast((await api.post(`/demandes/${id}/annuler`)).message); q.reload(); refreshBadges(); } catch (err) { toast(err.message, false); }
  };
  return (
    <>
      <h1>Mes virements</h1><p className="sub">Suivi de vos demandes : en attente, validé, rejeté ou annulé.</p>
      <div className="card"><Async q={q}>{liste => liste.length ? (
        <table><thead><tr><th>N°</th><th>Date</th><th>Source → Destination</th><th className="num">Montant</th><th>Statut</th><th></th></tr></thead>
          <tbody>{liste.map(d => (
            <tr key={d.id}><td>#{d.id}</td><td>{dt(d.date)}</td><td>#{d.srcId} → #{d.dstId}{d.parClientId !== user.clientId && <small>par {d.parNom}</small>}</td><td className="num">{fmt(d.montant)}</td>
              <td><Badge t={d.statut} />{d.motif && <small>{d.motif}</small>}</td>
              <td className="act">{d.statut === 'attente' && d.parClientId === user.clientId && <button className="btn sm sec" onClick={() => annuler(d.id)}>Annuler</button>}</td></tr>))}</tbody></table>
      ) : <p className="empty">Aucune demande.</p>}</Async></div>
    </>
  );
}
