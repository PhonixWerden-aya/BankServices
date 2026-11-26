# BankServices

Application web de gestion bancaire réalisée dans le cadre du TP « Paradigmes de programmation ».
Elle sert de fil conducteur pour illustrer **six paradigmes** (impératif, procédural, orienté objet, fonctionnel, déclaratif, événementiel) dans un même projet cohérent.

> > **Démo en ligne :** https://bankservices-vmap.onrender.com
> _(le serveur gratuit peut mettre ~50 secondes à démarrer au premier accès)_

## Comptes de démonstration

| Rôle | E-mail | Mot de passe |
|------|--------|--------------|
| Administrateur (employé) | `admin@bankservices.dz` | `admin` |
| Client (Karim Benali) | `karim@mail.dz` | `1234` |
| Client (Amina Merabet) | `amina@mail.dz` | `1234` |
| Client (Yacine Zerrouki) | `yacine@mail.dz` | `1234` |
| Client (Fatima Benali) | `fatima@mail.dz` | `1234` |

## Fonctionnalités

**Espace employé (admin)**
- Gestion des clients : ajout, modification, recherche, fiche détaillée.
- Gestion des comptes : courant (avec découvert), épargne (avec taux), collectif (plusieurs titulaires).
- Opérations : dépôt, retrait, virement (atomique), historique filtrable.
- Virements en attente : validation ou rejet motivé par l'employé.
- Procurations (mandataires) : droits (dépôt / retrait / virement), plafond par opération, date de fin, référence du document.
- Statistiques et tableau de bord.
- Sécurité : alertes (opérations ≥ 100 000 DA, opérations via mandataire, opérations refusées) et journal d'audit.

**Espace client**
- Consultation de ses comptes (y compris ceux accessibles par procuration), historique, notifications.
- Demande de virement soumise à validation, suivi de ses demandes.

## Technologies

| Couche | Outils |
|--------|--------|
| Backend | Node.js, Express (ES modules), JWT, bcrypt |
| Frontend | React 18, Vite |
| Base de données | PostgreSQL (hébergée sur Supabase pour la démo) |
| Tests | Jest |
| Versionnement | Git / GitHub |

Les montants sont stockés en **centimes** (entiers) pour éviter les erreurs d'arrondi.

## Installation et lancement en local

Prérequis : Node.js 18+, PostgreSQL, Git.

```bash
# 1. Récupérer le projet
git clone https://github.com/PhonixWerden-aya/BankServices.git
cd BankServices

# 2. Dépendances backend
npm install

# 3. Base de données
psql -U postgres -c "CREATE DATABASE bankservices;"
psql -U postgres -d bankservices -f database/schema.sql
psql -U postgres -d bankservices -f database/seed.sql

# 4. Configuration : copier .env.example en .env puis adapter les valeurs
#    PORT, DATABASE_URL, JWT_SECRET

# 5. Lancer l'API (http://localhost:3000)
npm run dev
```

Dans un second terminal :

```bash
cd Frontend
npm install
npm run dev        # http://localhost:5173
```

### Déploiement (un seul service)

```bash
npm run build      # compile le frontend dans Frontend/dist
npm start          # Express sert l'API et le frontend
```

## Tests unitaires

```bash
npm test
```

Les tests couvrent le modèle objet (`Models.test.js`), les règles métier (`Rules.test.js`) et les statistiques fonctionnelles (`Functional.test.js`).

## Les six paradigmes dans le projet

| Paradigme | Où le trouver | Illustration |
|-----------|---------------|--------------|
| **Impératif** | `backEnd/Rules/montants.rules.js` (`calculerSolde`), `backEnd/Rules/operations.rules.js` (`calculerTotalOperations`) | Boucles et accumulateurs : l'état est modifié pas à pas. |
| **Procédural** | `backEnd/Rules/*.rules.js` | Fonctions réutilisables (`effectuerDepot`, `effectuerRetrait`, `effectuerVirement`, `verifierMontant`) qui retournent `{ ok, msg }`. |
| **Orienté objet** | `backEnd/Models/` | Classe abstraite `CompteBancaire` (solde privé `#solde`, encapsulation), héritage `CompteCourant` / `CompteEpargne` / `CompteCollectif`, polymorphisme (`disponible`, `peutRetirer`). |
| **Fonctionnel** | `backEnd/Functional/statistiques.functional.js` | Fonctions pures `filter` / `map` / `reduce`, sans effet de bord. |
| **Déclaratif** | `backEnd/Repositories/`, `database/schema.sql`, `Frontend/src/pages/` | Requêtes SQL (on décrit le résultat voulu) et rendu React piloté par l'état. |
| **Événementiel** | `backEnd/Middleware/`, `backEnd/server.js`, `Frontend/src/pages/` | Chaîne de middlewares Express réagissant aux requêtes ; gestionnaires `onClick` / `onSubmit` côté React. |

## Règles de gestion (contraintes)

Les règles sont appliquées à trois niveaux : validation des entrées (middlewares), règles métier (`Rules/`) et contraintes PostgreSQL en dernier rempart.
Exemples : montant strictement positif, retrait limité au solde plus découvert autorisé, épargne sans découvert, virement atomique par transaction (`BEGIN` / `COMMIT` / `ROLLBACK`) avec verrouillage des lignes, mandataire distinct du titulaire, une seule procuration active par couple compte / mandataire.

## Structure du projet

```
BankServices/
├── backEnd/
│   ├── Controllers/    reçoivent les requêtes HTTP
│   ├── Services/       logique applicative (transactions, journal, notifications)
│   ├── Rules/          règles métier (procédural)
│   ├── Models/         classes (orienté objet)
│   ├── Functional/     statistiques pures (fonctionnel)
│   ├── Repositories/   accès SQL (déclaratif)
│   ├── Routers/        routes Express
│   ├── Middleware/     authentification, validation, erreurs
│   ├── db/             connexion PostgreSQL
│   ├── tests/          tests Jest
│   └── server.js
├── Frontend/           application React (Vite)
├── database/           schema.sql, seed.sql
├── tests.http          requêtes de test de l'API
└── package.json
```

## Équipe

Projet réalisé dans le cadre du TP « Paradigmes de programmation » par :

- Aya Kiaida
- Mebarka Yahiaoui
- Ahmed Yassir Cherif