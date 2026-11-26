import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [liste, setListe] = useState([]);
  const toast = useCallback((message, ok = true) => {
    const id = Math.random();
    setListe(l => [...l, { id, message, ok }]);
    setTimeout(() => setListe(l => l.filter(t => t.id !== id)), 4200);
  }, []);
  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div id="toasts">{liste.map(t => <div key={t.id} className={`toast${t.ok ? '' : ' err'}`}>{t.ok ? '✔' : '✖'} {t.message}</div>)}</div>
    </ToastContext.Provider>
  );
}
export const useToast = () => useContext(ToastContext);
