import { useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import Clients from './pages/admin/Clients.jsx';
import Comptes from './pages/admin/Comptes.jsx';
import Operations from './pages/admin/Operations.jsx';
import Demandes from './pages/admin/Demandes.jsx';
import Historique from './pages/admin/Historique.jsx';
import Stats from './pages/admin/Stats.jsx';
import Securite from './pages/admin/Securite.jsx';
import Accueil from './pages/client/Accueil.jsx';
import Virement from './pages/client/Virement.jsx';
import MesVirements from './pages/client/MesVirements.jsx';
import HistoriqueClient from './pages/client/HistoriqueClient.jsx';
import Notifications from './pages/client/Notifications.jsx';
import Procurations from './pages/client/Procurations.jsx';

// [clé, icône, libellé, composant, compteur]
const ADMIN = [
  ['dashboard', '📊', 'Tableau de bord', Dashboard], ['clients', '👥', 'Clients', Clients], ['comptes', '🏦', 'Comptes', Comptes],
  ['operations', '💸', 'Opérations', Operations], ['demandes', '✅', 'Virements à valider', Demandes, 'demandes'],
  ['historique', '🧾', 'Historique', Historique], ['stats', '📈', 'Statistiques', Stats], ['securite', '🛡️', 'Sécurité & alertes', Securite, 'notifs'],
];
const CLIENT = [
  ['accueil', '🏠', 'Accueil', Accueil], ['virement', '⇄', 'Faire un virement', Virement], ['mesdemandes', '⏳', 'Mes virements', MesVirements],
  ['historique', '🧾', 'Historique', HistoriqueClient], ['notifs', '🔔', 'Notifications', Notifications, 'notifs'], ['procurations', '📜', 'Procurations', Procurations],
];

export default function App() {
  const { user, logout, badges, refreshBadges } = useAuth();
  const [vue, setVue] = useState(null);
  const menu = user?.role === 'admin' ? ADMIN : CLIENT;
  const courant = menu.find(m => m[0] === vue) ?? menu[0];
  useEffect(() => { refreshBadges(); }, [courant[0]]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setVue(null); }, [user?.email]); // nouvel utilisateur : on repart de la première page

  if (!user) return <Login />;
  const Page = courant[3];
  return (
    <>
      <aside>
        <div className="logo">Bank<span>Services</span><small>{user.role === 'admin' ? 'Espace Employé (Admin)' : 'Espace Client'}</small></div>
        <nav>
          {menu.map(([cle, icone, libelle, , badge]) => (
            <button key={cle} className={courant[0] === cle ? 'active' : ''} onClick={() => setVue(cle)}>
              <span>{icone}</span>{libelle}{badge && badges[badge] > 0 && <span className="cnt">{badges[badge]}</span>}
            </button>
          ))}
        </nav>
        <div id="who"><b>{user.nom}</b>{user.email}<br /><button className="btn sm sec" style={{ marginTop: 8 }} onClick={logout}>Déconnexion</button></div>
      </aside>
      <main><Page key={courant[0]} go={setVue} /></main>
    </>
  );
}
