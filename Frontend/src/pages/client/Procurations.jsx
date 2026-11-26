import { api } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Async, Badge } from '../../components/ui.jsx';
import { fmt } from '../../utils/format.js';

const DROITS = { depot: 'Dépôt', retrait: 'Retrait', virement: 'Virement' };

export default function Procurations() {
  const toast = useToast();
  const { user } = useAuth();
  const q = useFetch(() => api.get('/mandats'));
  const revoquer = async id => {
    try { toast((await api.del(`/mandats/${id}`)).message); q.reload(); } catch (err) { toast(err.message, false); }
  };
  const tableau = (liste, donnees) => (
    liste.length ? (
      <table><thead><tr><th>Compte</th><th>{donnees ? 'Mandataire' : 'Mandant'}</th><th>Opérations</th><th className="num">Plafond</th><th>Fin / réf.</th><th>État</th><th></th></tr></thead>
        <tbody>{liste.map(m => (
          <tr key={m.id}><td>#{m.compteId}</td><td>{donnees ? m.mandataireNom : m.mandantNom}</td>
            <td>{Object.keys(DROITS).filter(k => m.droits[k]).map(k => DROITS[k]).join(', ') || 'Consultation'}</td><td className="num">{fmt(m.plafond)}</td>
            <td>{m.dateFin || '—'}<small>{m.reference}</small></td><td>{m.actif ? <Badge t="valide" /> : <Badge t="annule" />}</td>
            <td className="act">{donnees && m.actif && <button className="btn sm red" onClick={() => revoquer(m.id)}>Révoquer</button>}</td></tr>))}</tbody></table>
    ) : <p className="empty">Aucune.</p>
  );
  return (
    <>
      <h1>Procurations</h1><p className="sub">Les procurations sont créées par la banque (sur présentation d'un document). Vous pouvez révoquer celles que vous avez données.</p>
      <Async q={q}>{liste => (
        <>
          <div className="card"><h3>Procurations que j'ai données</h3>{tableau(liste.filter(m => m.mandataireId !== user.clientId), true)}</div>
          <div className="card"><h3>Procurations que j'ai reçues</h3>{tableau(liste.filter(m => m.mandataireId === user.clientId), false)}</div>
        </>
      )}</Async>
    </>
  );
}
