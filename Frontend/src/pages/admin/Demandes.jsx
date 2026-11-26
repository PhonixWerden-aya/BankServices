import { useState } from 'react';
import { api, qs } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { Async, Badge, Modal } from '../../components/ui.jsx';
import { dt, fmt } from '../../utils/format.js';

export default function Demandes() {
  const toast = useToast();
  const { refreshBadges } = useAuth();
  const [statut, setStatut] = useState('attente');
  const [rejet, setRejet] = useState(null);
  const [motif, setMotif] = useState('');
  const q = useFetch(() => api.get('/demandes' + qs({ statut })), [statut]);

  const agir = async (fn) => {
    try { const r = await fn(); toast(r.message); setRejet(null); setMotif(''); q.reload(); refreshBadges(); } catch (err) { toast(err.message, false); }
  };

  return (
    <>
      <h1>Virements à valider</h1><p className="sub">Demandes envoyées depuis l'Espace Client. À la validation, toutes les règles sont revérifiées (solde, procuration, plafond).</p>
      <div className="toolbar"><select value={statut} onChange={e => setStatut(e.target.value)}>
        {[['attente', 'En attente'], ['valide', 'Validés'], ['rejete', 'Rejetés'], ['annule', 'Annulés'], ['all', 'Toutes']].map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      <div className="card"><Async q={q}>{liste => liste.length ? (
        <table><thead><tr><th>N°</th><th>Date</th><th>Demandeur</th><th>Source → Destination</th><th className="num">Montant</th><th>Statut</th><th></th></tr></thead>
          <tbody>{liste.map(d => (
            <tr key={d.id}><td>#{d.id}</td><td>{dt(d.date)}</td><td>{d.parNom}{d.parMandataire && <small>mandataire</small>}</td>
              <td>#{d.srcId} → #{d.dstId}<small>Disponible source : {fmt(d.disponibleSource)}</small></td><td className="num">{fmt(d.montant)}</td>
              <td><Badge t={d.statut} />{d.motif && <small>{d.motif}</small>}</td>
              <td className="act">{d.statut === 'attente' && <><button className="btn sm" onClick={() => agir(() => api.post(`/demandes/${d.id}/valider`))}>Valider</button><button className="btn sm red" onClick={() => setRejet(d.id)}>Rejeter</button></>}</td></tr>))}</tbody></table>
      ) : <p className="empty">Aucune demande.</p>}</Async></div>
      {rejet && (
        <Modal title={`Rejeter la demande #${rejet}`} onClose={() => setRejet(null)}>
          <form onSubmit={e => { e.preventDefault(); agir(() => api.post(`/demandes/${rejet}/rejeter`, { motif })); }}>
            <label>Motif du rejet (communiqué au client)</label><input value={motif} onChange={e => setMotif(e.target.value)} placeholder="Ex. Justificatif manquant" />
            <div className="actions"><button type="button" className="btn sec" onClick={() => setRejet(null)}>Annuler</button><button className="btn red">Rejeter</button></div>
          </form>
        </Modal>
      )}
    </>
  );
}
