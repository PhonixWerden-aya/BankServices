// Toutes les requêtes vers le backend passent par ici (jeton JWT ajouté automatiquement).
const BASE = '/api';
let token = null;
let surNonAutorise = () => {};

export const setToken = t => { token = t; };
export const setUnauthorizedHandler = f => { surNonAutorise = f; };

async function requete(methode, chemin, corps) {
  let res;
  try {
    res = await fetch(BASE + chemin, {
      method: methode,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: corps === undefined ? undefined : JSON.stringify(corps),
    });
  } catch {
    throw new Error("Impossible de joindre le serveur. Vérifiez que le backend est démarré (npm run dev à la racine).");
  }
  let data = null;
  try { data = await res.json(); } catch { /* réponse sans corps */ }
  if (!res.ok) {
    if (res.status === 401 && token) surNonAutorise(); // session expirée -> retour à la connexion
    throw new Error(data?.message || `Erreur ${res.status}`);
  }
  return data;
}

export const api = {
  get: chemin => requete('GET', chemin),
  post: (chemin, corps) => requete('POST', chemin, corps ?? {}),
  put: (chemin, corps) => requete('PUT', chemin, corps ?? {}),
  del: chemin => requete('DELETE', chemin),
};

// ?a=1&b=2 en ignorant les valeurs vides / "all"
export function qs(obj) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) if (v !== undefined && v !== null && v !== '' && v !== 'all') p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : '';
}
