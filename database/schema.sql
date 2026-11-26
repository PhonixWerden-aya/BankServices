-- =====================================================================
--  BankServices — schema.sql (PostgreSQL 14+)
--  Montants : BIGINT en CENTIMES (12 000,50 DA = 1200050). Pas de FLOAT.
--  Les règles métier sont aussi protégées par des contraintes SQL (dernier filet).
-- =====================================================================
DROP TABLE IF EXISTS journal_audit, notifications, demandes_virement, operations,
                     mandats, compte_titulaires, comptes, utilisateurs, clients CASCADE;

CREATE TABLE clients (
  id         SERIAL PRIMARY KEY,
  nom        VARCHAR(60)  NOT NULL,
  prenom     VARCHAR(60)  NOT NULL,
  email      VARCHAR(120) NOT NULL UNIQUE CHECK (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  telephone  VARCHAR(30),
  adresse    VARCHAR(200),
  created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Comptes de connexion (admin = employé, client = zéro ou un compte par client)
CREATE TABLE utilisateurs (
  id            SERIAL PRIMARY KEY,
  email         VARCHAR(120) NOT NULL UNIQUE,
  mot_de_passe  VARCHAR(100) NOT NULL,                       -- hash bcrypt, jamais en clair
  role          VARCHAR(10)  NOT NULL CHECK (role IN ('admin', 'client')),
  client_id     INT UNIQUE REFERENCES clients(id) ON DELETE CASCADE,
  CHECK ((role = 'client' AND client_id IS NOT NULL) OR (role = 'admin' AND client_id IS NULL))
);

-- Règle 2 : identifiant unique (SERIAL démarre à 1001)
CREATE SEQUENCE comptes_id_seq START 1001;
CREATE TABLE comptes (
  id         INT PRIMARY KEY DEFAULT nextval('comptes_id_seq'),
  type       VARCHAR(10) NOT NULL CHECK (type IN ('courant', 'epargne', 'collectif')),
  client_id  INT NOT NULL REFERENCES clients(id),            -- titulaire principal
  solde      BIGINT  NOT NULL DEFAULT 0,
  decouvert  BIGINT  NOT NULL DEFAULT 0 CHECK (decouvert >= 0),
  taux       NUMERIC(5,2) CHECK (taux >= 0),
  nom        VARCHAR(80),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- Règle 4 : jamais sous le découvert autorisé (0 pour épargne et collectif)
  CHECK (solde >= -decouvert),
  CHECK (type = 'courant' OR decouvert = 0),
  CHECK (type <> 'epargne'   OR taux IS NOT NULL),
  CHECK (type <> 'collectif' OR (nom IS NOT NULL AND length(trim(nom)) > 0))
);
ALTER SEQUENCE comptes_id_seq OWNED BY comptes.id;

-- Règle 1 : un client a plusieurs comptes ; un compte collectif a plusieurs titulaires
CREATE TABLE compte_titulaires (
  compte_id INT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
  client_id INT NOT NULL REFERENCES clients(id),
  PRIMARY KEY (compte_id, client_id)
);

CREATE TABLE mandats (
  id            SERIAL PRIMARY KEY,
  compte_id     INT NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
  mandataire_id INT NOT NULL REFERENCES clients(id),
  droit_depot    BOOLEAN NOT NULL DEFAULT FALSE,
  droit_retrait  BOOLEAN NOT NULL DEFAULT FALSE,
  droit_virement BOOLEAN NOT NULL DEFAULT FALSE,
  plafond       BIGINT NOT NULL DEFAULT 0 CHECK (plafond >= 0),
  date_fin      DATE,
  reference     VARCHAR(100) NOT NULL,
  actif         BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (NOT (droit_depot OR droit_retrait OR droit_virement) OR plafond > 0)
);
-- un seul mandat actif par (compte, mandataire)
CREATE UNIQUE INDEX uq_mandat_actif ON mandats(compte_id, mandataire_id) WHERE actif;

-- Règle 7 : chaque opération validée est enregistrée
CREATE TABLE operations (
  id          SERIAL PRIMARY KEY,
  compte_id   INT NOT NULL REFERENCES comptes(id),
  type        VARCHAR(15) NOT NULL CHECK (type IN ('depot', 'retrait', 'virement_out', 'virement_in')),
  montant     BIGINT NOT NULL CHECK (montant > 0),             -- règle 3
  solde_apres BIGINT NOT NULL,
  libelle     VARCHAR(150) NOT NULL,
  ref         VARCHAR(30),                                     -- relie les 2 lignes d'un virement
  par_client_id INT REFERENCES clients(id),                    -- NULL = guichet
  membre_id   INT REFERENCES clients(id),                      -- apport (compte collectif)
  via_mandat  BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_op_compte_date ON operations(compte_id, created_at DESC);

CREATE TABLE demandes_virement (
  id          SERIAL PRIMARY KEY,
  src_id      INT NOT NULL REFERENCES comptes(id),
  dst_id      INT NOT NULL REFERENCES comptes(id),
  montant     BIGINT NOT NULL CHECK (montant > 0),
  par_client_id INT NOT NULL REFERENCES clients(id),
  statut      VARCHAR(10) NOT NULL DEFAULT 'attente' CHECK (statut IN ('attente', 'valide', 'rejete', 'annule')),
  motif       VARCHAR(200),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  traitee_at  TIMESTAMPTZ,
  CHECK (src_id <> dst_id),                                    -- règle 5
  CHECK (statut <> 'rejete' OR motif IS NOT NULL)
);

CREATE TABLE notifications (
  id        SERIAL PRIMARY KEY,
  client_id INT REFERENCES clients(id) ON DELETE CASCADE,      -- NULL = destinée à l'admin
  niveau    VARCHAR(10) NOT NULL CHECK (niveau IN ('info', 'alerte')),
  titre     VARCHAR(100) NOT NULL,
  detail    VARCHAR(300) NOT NULL,
  lu        BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE journal_audit (
  id        SERIAL PRIMARY KEY,
  niveau    VARCHAR(10) NOT NULL CHECK (niveau IN ('info', 'alerte')),
  acteur    VARCHAR(100) NOT NULL,
  action    VARCHAR(100) NOT NULL,
  detail    VARCHAR(300),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
