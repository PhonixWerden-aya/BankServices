import { useState } from 'react';
import { api, qs } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { Async, OpsTable } from '../../components/ui.jsx';
import { TYPES, libCompte } from '../../utils/format.js';

export default function HistoriqueClient() {
  const [h, setH] = useState({ compteId: 'all', type: 'all' });
  const comptes = useFetch(() => api.get('/comptes'));
  const q = useFetch(() => api.get('/operations' + qs(h)), [h.compteId, h.type]);
  return (
    <>
      <h1>Historique de mes comptes</h1><p className="sub">Toutes les opérations enregistrées, avec l'auteur lorsqu'il s'agit d'un mandataire.</p>
      <div className="toolbar">
        <select value={h.compteId} onChange={e => setH({ ...h, compteId: e.target.value })}><option value="all">Tous mes comptes</option>{(comptes.data ?? []).map(c => <option key={c.id} value={c.id}>{libCompte(c)}</option>)}</select>
        <select value={h.type} onChange={e => setH({ ...h, type: e.target.value })}><option value="all">Tous les types</option>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </div>
      <div className="card"><Async q={q}>{ops => <OpsTable ops={ops} />}</Async></div>
    </>
  );
}
