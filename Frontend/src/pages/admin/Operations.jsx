import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { fmt, libCompte, parseMontant } from '../../utils/format.js';

const TABS = { depot: '⬇ Dépôt', retrait: '⬆ Retrait', virement: '⇄ Virement' };
const BOUTON = { depot: 'Déposer', retrait: 'Retirer', virement: 'Virer' };

export default function Operations() {
  const toast = useToast();
  const { refreshBadges } = useAuth();
  const [onglet, setOnglet] = useState('depot');
  const [compteId, setCompteId] = useState('');
  const [dstId, setDstId] = useState('');
  const [par, setPar] = useState('');
  const [membre, setMembre] = useState('');
  const [montant, setMontant] = useState('');
  const comptes = useFetch(() => api.get('/comptes'));
  const detail = useFetch(() => (compteId ? api.get(`/comptes/${compteId}`) : Promise.resolve(null)), [compteId]);
  useEffect(() => { setPar(''); setMembre(''); }, [compteId]);

  const compte = (comptes.data ?? []).find(c => String(c.id) === String(compteId));
  const mandats = detail.data?.mandats ?? [];
  const changerOnglet = t => { setOnglet(t); setCompteId(''); setDstId(''); setMontant(''); };

  const verifier = () => {
    const m = parseMontant(montant);
    if (!compte) return toast('Choisissez un compte.', false);
    if (!m || m <= 0) return toast('Saisissez un montant valide.', false);
    m <= compte.disponible ? toast("Solde suffisant : l'opération est possible.") : toast(`Solde insuffisant (disponible : ${fmt(compte.disponible)}).`, false);
  };
  const envoyer = async e => {
    e.preventDefault();
    const commun = { montant, parId: par || null, membreId: membre || null };
    try {
      const r = await api.post(`/operations/${onglet}`, onglet === 'virement' ? { srcId: Number(compteId), dstId: Number(dstId), ...commun } : { compteId: Number(compteId), ...commun });
      toast(r.message); setMontant(''); comptes.reload(); detail.reload(); refreshBadges();
    } catch (err) { toast(err.message, false); }
  };

  const options = (comptes.data ?? []).map(c => <option key={c.id} value={c.id}>{libCompte(c)} · {fmt(c.solde)}</option>);
  return (
    <>
      <h1>Opérations au guichet</h1><p className="sub">Dépôt, retrait et virement directs. Chaque opération validée est enregistrée dans l'historique et notifiée aux titulaires.</p>
      <div className="card" style={{ maxWidth: 640 }}>
        <div className="tabs">{Object.entries(TABS).map(([k, l]) => <button key={k} className={onglet === k ? 'active' : ''} onClick={() => changerOnglet(k)}>{l}</button>)}</div>
        <form onSubmit={envoyer}>
          <label>{onglet === 'virement' ? 'Compte source' : 'Compte'}</label>
          <select value={compteId} onChange={e => setCompteId(e.target.value)}><option value="">— Choisir un compte —</option>{options}</select>
          <div className="info">{compte ? <>Solde : <b>{fmt(compte.solde)}</b> · Disponible : <b>{fmt(compte.disponible)}</b>{compte.type === 'courant' ? ` (découvert ${fmt(compte.decouvert)})` : ' (sans découvert)'}</> : 'Sélectionnez un compte pour voir son solde.'}</div>
          {compte && <>
            <label>Opération effectuée par</label>
            <select value={par} onChange={e => setPar(e.target.value)}><option value="">Titulaire / guichet</option>{mandats.map(m => <option key={m.id} value={m.mandataireId}>Mandataire : {m.mandataireNom} (plafond {fmt(m.plafond)})</option>)}</select>
            {compte.type === 'collectif' && <><label>Membre concerné (apport)</label>
              <select value={membre} onChange={e => setMembre(e.target.value)}><option value="">— Aucun —</option>{compte.titulaires.map((t, i) => <option key={t} value={t}>{compte.titulairesNoms[i]}</option>)}</select></>}
          </>}
          {onglet === 'virement' && <><label>Compte destination</label><select value={dstId} onChange={e => setDstId(e.target.value)}><option value="">— Choisir un compte —</option>{options}</select></>}
          <label>Montant (DA)</label><input value={montant} onChange={e => setMontant(e.target.value)} placeholder="Ex. 12000,00" inputMode="decimal" autoComplete="off" />
          <div className="actions" style={{ justifyContent: 'space-between' }}>
            {onglet !== 'depot' ? <button type="button" className="btn sec" onClick={verifier}>Vérifier la disponibilité</button> : <span />}
            <button className="btn">{BOUTON[onglet]}</button>
          </div>
        </form>
      </div>
    </>
  );
}
