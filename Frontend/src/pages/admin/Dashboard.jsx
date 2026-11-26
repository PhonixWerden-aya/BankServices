import { api } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { Async, NotifList, OpsTable } from '../../components/ui.jsx';
import { fmt } from '../../utils/format.js';

export default function Dashboard({ go }) {
  const q = useFetch(async () => {
    const [clients, comptes, attente, notifs, ops] = await Promise.all([
      api.get('/clients'), api.get('/comptes'), api.get('/demandes?statut=attente'), api.get('/notifications'), api.get('/operations'),
    ]);
    return { clients, comptes, attente, notifs, ops };
  });
  return (
    <>
      <h1>Tableau de bord</h1><p className="sub">Vue d'ensemble de l'activité bancaire (données fictives).</p>
      <Async q={q}>{({ clients, comptes, attente, notifs, ops }) => (
        <>
          <div className="grid4">
            <div className="stat"><div className="l">Clients</div><div className="v">{clients.length}</div></div>
            <div className="stat"><div className="l">Comptes</div><div className="v">{comptes.length}</div></div>
            <div className="stat"><div className="l">Total des soldes</div><div className="v" style={{ fontSize: 19 }}>{fmt(comptes.reduce((a, c) => a + c.solde, 0))}</div></div>
            <div className={`stat ${attente.length ? 'warn' : ''}`}><div className="l">Virements à valider</div><div className="v">{attente.length}</div></div>
            <div className={`stat ${notifs.nonLues ? 'warn' : ''}`}><div className="l">Alertes non lues</div><div className="v">{notifs.nonLues}</div></div>
          </div>
          <div className="two" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <div className="card"><h3>Alertes récentes</h3><NotifList liste={notifs.notifications.slice(0, 4)} />
              <button className="btn sec sm" onClick={() => go('securite')}>Voir la sécurité</button></div>
            <div className="card"><h3>Demandes en attente</h3>
              {attente.length ? <table><tbody>{attente.slice(0, 4).map(d => <tr key={d.id}><td>#{d.id}<small>{d.parNom}{d.parMandataire ? ' (mandataire)' : ''}</small></td><td className="num">{fmt(d.montant)}</td></tr>)}</tbody></table> : <p className="empty">Aucune demande en attente.</p>}
              <button className="btn sm" onClick={() => go('demandes')}>Traiter</button></div>
          </div>
          <div className="card"><h3>Dernières opérations</h3><OpsTable ops={ops.slice(0, 6)} /></div>
        </>
      )}</Async>
    </>
  );
}
