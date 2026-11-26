import { useState } from 'react';
import { api, qs } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Async, Badge, Modal } from '../../components/ui.jsx';
import { fmt } from '../../utils/format.js';

const VIDE = { clientId: '', type: 'courant', soldeInitial: '0', decouvert: '0', taux: '2.5', nom: '', membres: [] };

function FicheCompte({ id, onClose }) {
  const q = useFetch(() => api.get(`/comptes/${id}`), [id]);
  return (
    <Modal title={`Compte n°${id}`} onClose={onClose}>
      <Async q={q}>{c => (
        <>
          <p><Badge t={c.type} /></p>
          <dl className="kv">
            {c.type === 'collectif' && <><dt>Nom du groupe</dt><dd>{c.nom}</dd></>}
            <dt>Titulaire{c.titulaires.length > 1 ? 's' : ''}</dt><dd>{c.titulairesNoms.join(', ')}</dd>
            <dt>Solde</dt><dd>{fmt(c.solde)}</dd>
            {c.type === 'courant' && <><dt>Découvert autorisé</dt><dd>{fmt(c.decouvert)}</dd></>}
            {c.type === 'epargne' && <><dt>Taux d'intérêt</dt><dd>{c.taux} %</dd></>}
            <dt>Solde disponible</dt><dd>{fmt(c.disponible)}</dd><dt>Opérations</dt><dd>{c.nbOperations}</dd>
          </dl>
          {c.apports && (<><h4>Apport de chaque membre</h4>
            <table><thead><tr><th>Membre</th><th className="num">Versé</th><th className="num">Retiré</th><th className="num">Net</th></tr></thead>
              <tbody>{c.apports.map(a => <tr key={a.clientId}><td>{c.titulairesNoms[c.titulaires.indexOf(a.clientId)]}</td><td className="num">{fmt(a.depots)}</td><td className="num">{fmt(a.sorties)}</td><td className="num"><b>{fmt(a.net)}</b></td></tr>)}</tbody></table></>)}
          {c.mandats.length > 0 && (<><h4>Procurations actives</h4>{c.mandats.map(m => <p key={m.id} className="note">{m.mandataireNom} · plafond {fmt(m.plafond)} · {m.reference}</p>)}</>)}
          <div className="actions"><button className="btn" onClick={onClose}>Fermer</button></div>
        </>
      )}</Async>
    </Modal>
  );
}

function Associer({ compte, clients, onClose, onSaved }) {
  const toast = useToast();
  const [clientId, setClientId] = useState(compte.clientId);
  const envoyer = async e => {
    e.preventDefault();
    try { toast((await api.put(`/comptes/${compte.id}/titulaire`, { clientId })).message); onSaved(); } catch (err) { toast(err.message, false); }
  };
  return (
    <Modal title={`Associer le compte #${compte.id}`} onClose={onClose}>
      <form onSubmit={envoyer}>
        <label>Nouveau titulaire principal</label>
        <select value={clientId} onChange={e => setClientId(e.target.value)}><option value="">— Choisir un client —</option>{clients.map(c => <option key={c.id} value={c.id}>{c.nomComplet}</option>)}</select>
        <div className="actions"><button type="button" className="btn sec" onClick={onClose}>Annuler</button><button className="btn">Associer</button></div>
      </form>
    </Modal>
  );
}

export default function Comptes() {
  const toast = useToast();
  const [f, setF] = useState(VIDE);
  const [filtre, setFiltre] = useState('all');
  const [modal, setModal] = useState(null);
  const clients = useFetch(() => api.get('/clients'));
  const comptes = useFetch(() => api.get('/comptes' + qs({ type: filtre })), [filtre]);
  const maj = k => e => setF({ ...f, [k]: e.target.value });
  const basculer = id => setF({ ...f, membres: f.membres.includes(id) ? f.membres.filter(m => m !== id) : [...f.membres, id] });

  const creer = async e => {
    e.preventDefault();
    try {
      const r = await api.post('/comptes', f);
      toast(r.message); setF(VIDE); comptes.reload(); clients.reload();
    } catch (err) { toast(err.message, false); }
  };

  return (
    <>
      <h1>Gestion des comptes bancaires</h1><p className="sub">Créer un compte (courant, épargne ou collectif), l'associer à un client, consulter solde et informations.</p>
      <div className="two">
        <div className="card"><h3>Créer un compte</h3>
          <form onSubmit={creer}>
            <label>Client (titulaire principal)</label>
            <select value={f.clientId} onChange={maj('clientId')}><option value="">— Choisir un client —</option>{(clients.data ?? []).map(c => <option key={c.id} value={c.id}>{c.nomComplet}</option>)}</select>
            <label>Type de compte</label>
            <select value={f.type} onChange={maj('type')}><option value="courant">Compte courant</option><option value="epargne">Compte épargne</option><option value="collectif">Compte collectif (groupe)</option></select>
            <label>Solde initial (DA)</label><input value={f.soldeInitial} onChange={maj('soldeInitial')} inputMode="decimal" />
            {f.type === 'courant' && <><label>Découvert autorisé (DA)</label><input value={f.decouvert} onChange={maj('decouvert')} inputMode="decimal" /></>}
            {f.type === 'epargne' && <><label>Taux d'intérêt annuel (%)</label><input value={f.taux} onChange={maj('taux')} inputMode="decimal" /></>}
            {f.type === 'collectif' && <>
              <label>Nom du groupe / projet</label><input value={f.nom} onChange={maj('nom')} placeholder="Ex. Sortie Tipaza" />
              <label>Autres titulaires</label>
              {(clients.data ?? []).filter(c => String(c.id) !== String(f.clientId)).map(c => <label key={c.id} className="chk"><input type="checkbox" checked={f.membres.includes(c.id)} onChange={() => basculer(c.id)} />{c.nomComplet}</label>)}
            </>}
            <button className="btn full">Créer le compte</button>
          </form></div>
        <div className="card"><h3>Liste des comptes</h3>
          <div className="toolbar"><select value={filtre} onChange={e => setFiltre(e.target.value)}><option value="all">Tous les types</option><option value="courant">Courants</option><option value="epargne">Épargne</option><option value="collectif">Collectifs</option></select></div>
          <Async q={comptes}>{liste => (
            <table><thead><tr><th>N°</th><th>Titulaire</th><th>Type</th><th className="num">Solde</th><th></th></tr></thead>
              <tbody>{liste.length ? liste.map(c => (
                <tr key={c.id}><td>#{c.id}</td><td>{c.type === 'collectif' ? <><b>{c.nom}</b><small>{c.titulaires.length} titulaires</small></> : c.titulaireNom}</td><td><Badge t={c.type} /></td><td className="num">{fmt(c.solde)}</td>
                  <td className="act"><button className="btn sm sec" onClick={() => setModal({ type: 'fiche', id: c.id })}>Consulter</button><button className="btn sm" onClick={() => setModal({ type: 'assoc', compte: c })}>Associer</button></td></tr>
              )) : <tr><td colSpan="5" className="empty">Aucun compte.</td></tr>}</tbody></table>
          )}</Async></div>
      </div>
      {modal?.type === 'fiche' && <FicheCompte id={modal.id} onClose={() => setModal(null)} />}
      {modal?.type === 'assoc' && <Associer compte={modal.compte} clients={clients.data ?? []} onClose={() => setModal(null)} onSaved={() => { setModal(null); comptes.reload(); }} />}
    </>
  );
}
