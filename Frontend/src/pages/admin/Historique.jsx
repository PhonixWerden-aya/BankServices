import { useState } from 'react';
import { api, qs } from '../../api/client.js';
import { useFetch } from '../../hooks/useFetch.js';
import { Async, OpsTable } from '../../components/ui.jsx';
import { TYPES, fmt, libCompte, totalParType } from '../../utils/format.js';

const INIT = { compteId: 'all', type: 'all', d1: '', d2: '' };

export default function Historique() {
  const [h, setH] = useState(INIT);
  const comptes = useFetch(() => api.get('/comptes'));
  const q = useFetch(() => api.get('/operations' + qs(h)), [h.compteId, h.type, h.d1, h.d2]);
  const maj = k => e => setH({ ...h, [k]: e.target.value });
  return (
    <>
      <h1>Historique des opérations</h1><p className="sub">Consulter et filtrer les opérations par compte, type et date.</p>
      <div className="toolbar">
        <select value={h.compteId} onChange={maj('compteId')}><option value="all">Tous les comptes</option>{(comptes.data ?? []).map(c => <option key={c.id} value={c.id}>{libCompte(c)}</option>)}</select>
        <select value={h.type} onChange={maj('type')}><option value="all">Tous les types</option>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <input type="date" value={h.d1} onChange={maj('d1')} /><input type="date" value={h.d2} onChange={maj('d2')} />
        <button className="btn sec" onClick={() => setH(INIT)}>Réinitialiser</button>
      </div>
      <div className="card"><Async q={q}>{ops => (
        <><OpsTable ops={ops} /><p className="note"><b>{ops.length}</b> opération(s) · Dépôts : <b className="pos">{fmt(totalParType(ops, 'depot'))}</b> · Retraits : <b className="neg">{fmt(totalParType(ops, 'retrait'))}</b></p></>
      )}</Async></div>
    </>
  );
}
