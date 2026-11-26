import { useState } from 'react';
import { api, qs } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { Async, Badge } from '../../components/ui.jsx';
import { TYPES, fmt, libCompte } from '../../utils/format.js';

const COULEUR = { depot: 'var(--green)', virement_in: '#6cc79a', retrait: 'var(--red)', virement_out: '#e8908f' };

export default function Stats() {
  const [compteId, setCompteId] = useState('all');
  const comptes = useFetch(() => api.get('/comptes'));
  const q = useFetch(() => api.get('/stats' + qs({ compteId })), [compteId]);
  return (
    <>
      <h1>Statistiques</h1><p className="sub">Montants cumulés des dépôts et des retraits, sous forme de tableau et de graphique.</p>
      <div className="toolbar"><select value={compteId} onChange={e => setCompteId(e.target.value)}><option value="all">Tous les comptes</option>{(comptes.data ?? []).map(c => <option key={c.id} value={c.id}>{libCompte(c)}</option>)}</select></div>
      <Async q={q}>{({ parType, fraisSimules }) => {
        const max = Math.max(1, ...parType.map(r => r.total));
        return (
          <>
            <div className="card"><h3>Totaux par type d'opération</h3>
              <table><thead><tr><th>Type</th><th className="num">Nombre</th><th className="num">Montant total</th></tr></thead>
                <tbody>{parType.map(r => <tr key={r.type}><td><Badge t={r.type} /></td><td className="num">{r.nombre}</td><td className="num">{fmt(r.total)}</td></tr>)}</tbody></table>
              <p className="note">Frais bancaires simulés (0,5 % des retraits) : <b>{fmt(fraisSimules)}</b></p></div>
            <div className="card"><h3>Graphique</h3>
              {parType.map(r => <div key={r.type} className="bar-row"><span>{TYPES[r.type]}</span><div className="bar"><i style={{ width: `${(r.total / max) * 100}%`, background: COULEUR[r.type] }} /></div><span className="num" style={{ textAlign: 'right' }}>{fmt(r.total)}</span></div>)}</div>
          </>
        );
      }}</Async>
    </>
  );
}
