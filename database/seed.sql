-- =====================================================================
--  BankServices — seed.sql : données FICTIVES (exécuter après schema.sql)
--  Mots de passe hachés avec bcrypt via pgcrypto (compatible bcrypt/bcryptjs de Node).
--  Admin : admin@bankservices.dz / admin     Clients : <email> / 1234
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO clients (nom, prenom, email, telephone, adresse) VALUES
 ('Benali',   'Karim',  'karim@mail.dz',  '0555 12 34 56', 'Tiaret'),
 ('Merabet',  'Amina',  'amina@mail.dz',  '0661 98 76 54', 'Oran'),
 ('Zerrouki', 'Yacine', 'yacine@mail.dz', '0770 11 22 33', 'Alger'),
 ('Benali',   'Fatima', 'fatima@mail.dz', '0550 44 55 66', 'Tiaret');

INSERT INTO utilisateurs (email, mot_de_passe, role, client_id)
SELECT 'admin@bankservices.dz', crypt('admin', gen_salt('bf', 10)), 'admin', NULL;
INSERT INTO utilisateurs (email, mot_de_passe, role, client_id)
SELECT email, crypt('1234', gen_salt('bf', 10)), 'client', id FROM clients;

-- Comptes (soldes en centimes). Les soldes ci-dessous sont les soldes FINAUX ;
-- l'historique est inséré en cohérence juste après.
INSERT INTO comptes (id, type, client_id, solde, decouvert, taux, nom) VALUES
 (1001, 'courant',   1, 3300000, 2000000, NULL, NULL),      -- 5 000 000 - 1 200 000 - 500 000
 (1002, 'epargne',   1, 12000000, 0, 2.50, NULL),
 (1003, 'courant',   2, 9900000, 1000000, NULL, NULL),      -- 8 400 000 + 1 500 000
 (1004, 'epargne',   3, 3500000, 0, 3.00, NULL),            -- 3 000 000 + 500 000 (virement reçu)
 (1005, 'courant',   4, 3000000, 0, NULL, NULL),
 (1006, 'collectif', 2, 6500000, 0, NULL, 'Sortie Tipaza');
SELECT setval('comptes_id_seq', 1006);

INSERT INTO compte_titulaires (compte_id, client_id) VALUES
 (1001,1),(1002,1),(1003,2),(1004,3),(1005,4),(1006,2),(1006,1),(1006,3);

-- Procuration : Karim (fils) agit pour Fatima, plafond 20 000 DA / opération
INSERT INTO mandats (compte_id, mandataire_id, droit_depot, droit_retrait, droit_virement, plafond, reference)
VALUES (1005, 1, TRUE, TRUE, TRUE, 2000000, 'Procuration n°2026/118');

-- Historique cohérent avec les soldes ci-dessus
INSERT INTO operations (compte_id, type, montant, solde_apres, libelle, ref, par_client_id, membre_id, created_at) VALUES
 (1001,'depot',        5000000, 5000000, 'Dépôt initial',           NULL,     NULL, 1, now() - interval '10 days'),
 (1002,'depot',       12000000,12000000, 'Dépôt initial',           NULL,     NULL, 1, now() - interval '10 days'),
 (1003,'depot',        8400000, 8400000, 'Dépôt initial',           NULL,     NULL, 2, now() - interval '10 days'),
 (1004,'depot',        3000000, 3000000, 'Dépôt initial',           NULL,     NULL, 3, now() - interval '10 days'),
 (1005,'depot',        3000000, 3000000, 'Dépôt initial',           NULL,     NULL, 4, now() - interval '10 days'),
 (1006,'depot',        3000000, 3000000, 'Dépôt',                   NULL,     NULL, 2, now() - interval '9 days'),
 (1006,'depot',        2000000, 5000000, 'Dépôt',                   NULL,     NULL, 1, now() - interval '9 days'),
 (1006,'depot',        1500000, 6500000, 'Dépôt',                   NULL,     NULL, 3, now() - interval '8 days'),
 (1001,'retrait',      1200000, 3800000, 'Retrait',                 NULL,     NULL, 1, now() - interval '5 days'),
 (1003,'depot',        1500000, 9900000, 'Dépôt',                   NULL,     NULL, 2, now() - interval '5 days'),
 (1001,'virement_out',  500000, 3300000, 'Virement vers #1004',     'VIR-1',  NULL, 1, now() - interval '3 days'),
 (1004,'virement_in',   500000, 3500000, 'Virement depuis #1001',   'VIR-1',  NULL, NULL, now() - interval '3 days');

-- Demandes en attente (client -> validation admin)
INSERT INTO demandes_virement (src_id, dst_id, montant, par_client_id) VALUES
 (1003, 1004,  800000, 2),
 (1005, 1001,  500000, 1);

INSERT INTO notifications (client_id, niveau, titre, detail) VALUES
 (NULL, 'info', 'Virement à valider', 'Demande #1 : 8 000,00 DA de #1003 vers #1004 (Amina Merabet).'),
 (NULL, 'info', 'Virement à valider', 'Demande #2 : 5 000,00 DA de #1005 vers #1001 (Karim Benali, mandataire).'),
 (2,    'info', 'Demande enregistrée', 'Votre virement de 8 000,00 DA vers #1004 est en attente de validation.'),
 (1,    'info', 'Demande enregistrée', 'Votre virement de 5 000,00 DA vers #1001 est en attente de validation.');

INSERT INTO journal_audit (niveau, acteur, action, detail) VALUES
 ('info', 'Admin', 'Création de compte', '#1005 (courant) · Fatima Benali'),
 ('info', 'Admin', 'Procuration créée',  'compte #1005 → Karim Benali · Procuration n°2026/118'),
 ('info', 'Amina Merabet', 'Demande de virement', '#1 · 8 000,00 DA · #1003 → #1004');
