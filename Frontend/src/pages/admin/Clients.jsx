import { useEffect, useState } from 'react';
import { api, qs } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Async, Badge, Modal } from '../../components/ui.jsx';
import { fmt } from '../../utils/format.js';

const DROITS = { depot: 'Dépôt', retrait: 'Retrait', virement: 'Virement' };
const listeDroits = m => Object.keys(DROITS).filter(k => m.droits[k]).map(k => DROITS[k]).join(', ') || 'Consultation seule';

function ClientForm({ client, onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState({ nom: client?.nom ?? '', prenom: client?.prenom ?? '', email: client?.email ?? '', telephone: client?.telephone ?? '', adresse: client?.adresse ?? '' });
  const maj = k => e => setF({ ...f, [k]: e.target.value });
  const envoyer = async e => {
    e.preventDefault();
    try {
      const r = client ? await api.put(`/clients/${client.id}`, f) : await api.post('/clients', f);
      toast(r.message); onSaved();
    } catch (err) { toast(err.message, false); }
  };
  return (
    <Modal title={client ? 'Modifier le client' : 'Nouveau client'} onClose={onClose}>
      <form onSubmit={envoyer}>
        <div className="row2"><div><label>Nom</label><input value={f.nom} onChange={maj('nom')} /></div><div><label>Prénom</label><input value={f.prenom} onChange={maj('prenom')} /></div></div>
        <label>E-mail</label><input value={f.email} onChange={maj('email')} />
        <label>Téléphone</label><input value={f.telephone} onChange={maj('telephone')} />
        <label>Adresse</label><input value={f.adresse} onChange={maj('adresse')} />
        <div className="actions"><button type="button" className="btn sec" onClick={onClose}>Annuler</button><button className="btn">Enregistrer</button></div>
      </form>
    </Modal>
  );
}

function MandatForm({ fiche, onClose, onSaved }) {
  const toast = useToast();
  const autres = useFetch(() => api.get('/clients'));
  const [f, setF] = useState({ compteId: fiche.comptes[0]?.id ?? '', mandataireId: '', depot: false, retrait: false, virement: false, plafond: '20000', dateFin: '', reference: '' });
  const envoyer = async e => {
    e.preventDefault();
    try {
      const r = await api.post('/mandats', { compteId: f.compteId, mandataireId: f.mandataireId, droits: { depot: f.depot, retrait: f.retrait, virement: f.virement }, plafond: f.plafond, dateFin: f.dateFin, reference: f.reference });
      toast(r.message); onSaved();
    } catch (err) { toast(err.message, false); }
  };
  return (
    <Modal title="Nouvelle procuration" onClose={onClose}>
      <p className="note">Le mandataire agit au nom du titulaire, dans les limites ci-dessous. Chaque opération est tracée et notifiée.</p>
      <form onSubmit={envoyer}>
        <label>Compte concerné</label>
        <select value={f.compteId} onChange={e => setF({ ...f, compteId: e.target.value })}>{fiche.comptes.map(c => <option key={c.id} value={c.id}>#{c.id} · {c.type} · {fmt(c.solde)}</option>)}</select>
        <label>Mandataire</label>
        <select value={f.mandataireId} onChange={e => setF({ ...f, mandataireId: e.target.value })}>
          <option value="">— Choisir un client —</option>
          {(autres.data ?? []).filter(c => c.id !== fiche.id).map(c => <option key={c.id} value={c.id}>{c.nomComplet}</option>)}
        </select>
        <label>Opérations autorisées (la consultation est toujours incluse)</label>
        {Object.entries(DROITS).map(([k, l]) => <label key={k} className="chk"><input type="checkbox" checked={f[k]} onChange={e => setF({ ...f, [k]: e.target.checked })} />{l}</label>)}
        <div className="row2"><div><label>Plafond par opération (DA)</label><input value={f.plafond} onChange={e => setF({ ...f, plafond: e.target.value })} /></div>
          <div><label>Date de fin (facultatif)</label><input type="date" value={f.dateFin} onChange={e => setF({ ...f, dateFin: e.target.value })} /></div></div>
        <label>Référence du document</label><input value={f.reference} onChange={e => setF({ ...f, reference: e.target.value })} placeholder="Ex. Procuration n°2026/118" />
        <div className="actions"><button type="button" className="btn sec" onClick={onClose}>Annuler</button><button className="btn">Enregistrer</button></div>
      </form>
    </Modal>
  );
}

function Fiche({ id, onClose, onMandat }) {
  const toast = useToast();
  const q = useFetch(() => api.get(`/clients/${id}`), [id]);
  const revoquer = async mid => {
    try { toast((await api.del(`/mandats/${mid}`)).message); q.reload(); } catch (err) { toast(err.message, false); }
  };
  return (
    <Modal title={`Fiche client #${id}`} onClose={onClose}>
      <Async q={q}>{c => (
        <>
          <dl className="kv"><dt>Nom complet</dt><dd>{c.nomComplet}</dd><dt>E-mail</dt><dd>{c.email}</dd><dt>Téléphone</dt><dd>{c.telephone}</dd><dt>Adresse</dt><dd>{c.adresse}</dd></dl>
          <h4>Comptes ({c.comptes.length})</h4>
          {c.comptes.length ? <table><tbody>{c.comptes.map(x => <tr key={x.id}><td>#{x.id}</td><td><Badge t={x.type} /></td><td className="num">{fmt(x.solde)}</td></tr>)}</tbody></table> : <p className="note">Aucun compte.</p>}
          <h4>Mandataires sur ses comptes ({c.mandatsDonnes.length})</h4>
          {c.mandatsDonnes.length ? <table><tbody>{c.mandatsDonnes.map(m => (
            <tr key={m.id}><td>#{m.compteId}</td><td><b>{m.mandataireNom}</b><small>{m.reference}{m.dateFin ? ` · jusqu'au ${m.dateFin}` : ''}</small></td>
              <td>{listeDroits(m)}<small>plafond {fmt(m.plafond)}</small></td><td className="act"><button className="btn sm red" onClick={() => revoquer(m.id)}>Révoquer</button></td></tr>))}</tbody></table> : <p className="note">Aucune procuration.</p>}
          {c.mandatsRecus.length > 0 && <p className="note">Mandataire sur : {c.mandatsRecus.map(m => `#${m.compteId} (${m.mandantNom})`).join(', ')}</p>}
          <div className="actions"><button className="btn sec" disabled={!c.comptes.length} onClick={() => onMandat(c)}>+ Ajouter un mandataire</button><button className="btn" onClick={onClose}>Fermer</button></div>
        </>
      )}</Async>
    </Modal>
  );
}

export default function Clients() {
  const [saisie, setSaisie] = useState('');
  const [recherche, setRecherche] = useState('');
  const [modal, setModal] = useState(null); // {type:'form'|'fiche'|'mandat', ...}
  useEffect(() => { const t = setTimeout(() => setRecherche(saisie), 250); return () => clearTimeout(t); }, [saisie]);
  const q = useFetch(() => api.get('/clients' + qs({ q: recherche })), [recherche]);
  const fermer = () => setModal(null);

  return (
    <>
      <h1>Gestion des clients</h1><p className="sub">Ajouter, modifier, consulter, rechercher ; gérer les procurations depuis la fiche.</p>
      <div className="toolbar"><input className="grow" placeholder="🔍 Rechercher (nom, prénom, e-mail, téléphone, n°)" value={saisie} onChange={e => setSaisie(e.target.value)} />
        <button className="btn" onClick={() => setModal({ type: 'form' })}>+ Ajouter un client</button></div>
      <div className="card">
        <Async q={q}>{liste => (
          <table><thead><tr><th>N°</th><th>Nom complet</th><th>E-mail</th><th>Téléphone</th><th>Comptes</th><th></th></tr></thead>
            <tbody>{liste.length ? liste.map(c => (
              <tr key={c.id}><td>{c.id}</td><td><b>{c.nomComplet}</b></td><td>{c.email}</td><td>{c.telephone}</td><td>{c.nbComptes}</td>
                <td className="act"><button className="btn sm sec" onClick={() => setModal({ type: 'fiche', id: c.id })}>Fiche</button><button className="btn sm" onClick={() => setModal({ type: 'form', client: c })}>Modifier</button></td></tr>
            )) : <tr><td colSpan="6" className="empty">Aucun client ne correspond à la recherche.</td></tr>}</tbody></table>
        )}</Async>
      </div>
      {modal?.type === 'form' && <ClientForm client={modal.client} onClose={fermer} onSaved={() => { fermer(); q.reload(); }} />}
      {modal?.type === 'fiche' && <Fiche id={modal.id} onClose={fermer} onMandat={fiche => setModal({ type: 'mandat', fiche })} />}
      {modal?.type === 'mandat' && <MandatForm fiche={modal.fiche} onClose={() => setModal({ type: 'fiche', id: modal.fiche.id })} onSaved={() => setModal({ type: 'fiche', id: modal.fiche.id })} />}
    </>
  );
}
