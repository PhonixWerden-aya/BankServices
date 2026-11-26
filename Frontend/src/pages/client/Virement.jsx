import { useEffect, useState } from 'react';
import { api } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { fmt, libCompte } from '../../utils/format.js';

export default function Virement({ go }) {
  const toast = useToast();
  const { refreshBadges } = useAuth();
  const [srcId, setSrcId] = useState('');
  const [dst, setDst] = useState('');
  const [montant, setMontant] = useState('');
  const [dest, setDest] = useState(null); // titulaire du compte destinataire
  const comptes = useFetch(() => api.get('/comptes?action=virement'));
  const src = (comptes.data ?? []).find(c => String(c.id) === String(srcId));

  // le client voit le NOM du titulaire du compte saisi (jamais son solde)
  useEffect(() => {
    if (!/^\d+$/.test(dst)) { setDest(null); return; }
    let actif = true;
    const t = setTimeout(() => api.get(`/comptes/destinataire/${dst}`).then(d => actif && setDest(d)).catch(() => actif && setDest({ erreur: true })), 300);
    return () => { actif = false; clearTimeout(t); };
  }, [dst]);

  const envoyer = async e => {
    e.preventDefault();
    try {
      const r = await api.post('/demandes', { srcId: Number(srcId), dstId: Number(dst), montant });
      toast(r.message); setMontant(''); setDst(''); comptes.reload(); refreshBadges(); go('mesdemandes');
    } catch (err) { toast(err.message, false); }
  };

  return (
    <>
      <h1>Demande de virement</h1><p className="sub">Votre demande sera enregistrée « en attente » puis validée par la banque. Plus besoin de chèque ni de file d'attente.</p>
      <div className="card" style={{ maxWidth: 560 }}>
        <form onSubmit={envoyer}>
          <label>Compte à débiter</label>
          <select value={srcId} onChange={e => setSrcId(e.target.value)}><option value="">— Choisir —</option>
            {(comptes.data ?? []).map(c => <option key={c.id} value={c.id}>{libCompte(c)}{c.viaMandat ? ' (procuration)' : ''}</option>)}</select>
          <div className="info">{src ? <>Solde : <b>{fmt(src.solde)}</b> · Disponible : <b>{fmt(src.disponible)}</b></> : 'Sélectionnez un compte pour voir son solde.'}</div>
          <label>N° du compte destinataire</label>
          <input value={dst} onChange={e => setDst(e.target.value.trim())} inputMode="numeric" placeholder="Ex. 1004" autoComplete="off" />
          <div className="note">{dest?.erreur ? 'Compte introuvable.' : dest ? <>Titulaire : <b>{dest.titulaire}</b></> : ''}</div>
          <label>Montant (DA)</label>
          <input value={montant} onChange={e => setMontant(e.target.value)} inputMode="decimal" placeholder="Ex. 5000,00" autoComplete="off" />
          <button className="btn full">Envoyer la demande</button>
        </form>
      </div>
    </>
  );
}
