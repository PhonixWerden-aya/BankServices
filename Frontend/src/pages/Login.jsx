import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const DEMOS = [
  ['Admin (employé)', 'admin@bankservices.dz', 'admin'], ['Karim Benali', 'karim@mail.dz', '1234'], ['Amina Merabet', 'amina@mail.dz', '1234'],
  ['Yacine Zerrouki', 'yacine@mail.dz', '1234'], ['Fatima Benali', 'fatima@mail.dz', '1234'],
];

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [occupe, setOccupe] = useState(false);

  const envoyer = async e => {
    e.preventDefault();
    setOccupe(true);
    try { await login(email.trim(), code); } catch (err) { toast(err.message, false); setOccupe(false); }
  };

  return (
    <div className="login-wrap">
      <div className="login-box">
        <div className="logo">Bank<span>Services</span><small>Simulateur bancaire pédagogique</small></div>
        <h1 style={{ fontSize: 20, marginTop: 18 }}>Connexion</h1>
        <form onSubmit={envoyer}>
          <label>Identifiant (e-mail)</label>
          <input value={email} onChange={e => setEmail(e.target.value)} autoComplete="off" />
          <label>Code d'accès</label>
          <input type="password" value={code} onChange={e => setCode(e.target.value)} autoComplete="off" />
          <button className="btn full" disabled={occupe}>{occupe ? 'Connexion…' : 'Se connecter'}</button>
        </form>
        <div className="demo">
          Comptes de démonstration (cliquer pour remplir) :<br />
          {DEMOS.map(([nom, e, c]) => <button key={e} type="button" className="btn sm sec" onClick={() => { setEmail(e); setCode(c); }}>{nom}</button>)}
          <br />Données fictives : projet pédagogique.
        </div>
      </div>
    </div>
  );
}
