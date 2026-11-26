import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setToken, setUnauthorizedHandler } from '../api/client.js';

const AuthContext = createContext(null);
const CLE = 'bankservices.session';
const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; } };
const ecrire = v => { try { v ? localStorage.setItem(CLE, JSON.stringify(v)) : localStorage.removeItem(CLE); } catch { /* stockage indisponible */ } };

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => { const s = lire(); if (s) setToken(s.token); return s; });
  const [badges, setBadges] = useState({ demandes: 0, notifs: 0 });

  const logout = useCallback(() => { setToken(null); ecrire(null); setSession(null); setBadges({ demandes: 0, notifs: 0 }); }, []);
  useEffect(() => { setUnauthorizedHandler(logout); }, [logout]);

  const login = async (email, code) => {
    const r = await api.post('/auth/login', { email, code });
    setToken(r.token); ecrire(r); setSession(r);
  };

  // compteurs affichés dans le menu (demandes en attente, notifications non lues)
  const refreshBadges = useCallback(async () => {
    if (!session) return;
    try {
      const n = await api.get('/notifications');
      const demandes = session.utilisateur.role === 'admin' ? (await api.get('/demandes?statut=attente')).length : 0;
      setBadges({ demandes, notifs: n.nonLues });
    } catch { /* ignoré */ }
  }, [session]);
  useEffect(() => { refreshBadges(); }, [refreshBadges]);

  return <AuthContext.Provider value={{ user: session?.utilisateur ?? null, login, logout, badges, refreshBadges }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
