import { useEffect, useState } from 'react';

// Charge des données au montage et quand deps change ; reload() relance la requête.
export function useFetch(fn, deps = []) {
  const [etat, setEtat] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let actif = true;
    setEtat(s => ({ ...s, loading: true, error: null }));
    fn().then(data => actif && setEtat({ data, loading: false, error: null }))
        .catch(e => actif && setEtat(s => ({ ...s, loading: false, error: e.message })));
    return () => { actif = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...etat, reload: () => setTick(t => t + 1) };
}
