import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { verifierToken, exigerRole } from './Middleware/auth.middleware.js';
import { erreurHandler, introuvable } from './Middleware/error.middleware.js';
import authRoutes from './Routers/Auth.routes.js';
import clientRoutes from './Routers/Client.routes.js';
import compteRoutes from './Routers/Compte.routes.js';
import operationRoutes from './Routers/Operation.routes.js';
import demandeRoutes from './Routers/Demande.routes.js';
import mandatRoutes from './Routers/Mandat.routes.js';
import notificationRoutes from './Routers/Notification.routes.js';
import statsRoutes from './Routers/Stats.routes.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/sante', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/clients', verifierToken, exigerRole('admin'), clientRoutes);
app.use('/api/comptes', verifierToken, compteRoutes);
app.use('/api/operations', verifierToken, operationRoutes);
app.use('/api/demandes', verifierToken, demandeRoutes);
app.use('/api/mandats', verifierToken, mandatRoutes);
app.use('/api/notifications', verifierToken, notificationRoutes);
app.use('/api/stats', verifierToken, exigerRole('admin'), statsRoutes);
// Déploiement : si le frontend est compilé (Frontend/dist), Express le sert -> un seul lien pour tout.
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../Frontend/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api\/).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use(introuvable);
app.use(erreurHandler);

if (process.env.NODE_ENV !== 'test') {
  for (const v of ['DATABASE_URL', 'JWT_SECRET']) {
    if (!process.env[v]) { console.error(`Variable manquante dans .env : ${v}`); process.exit(1); }
  }
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`API BankServices : http://localhost:${port}/api/sante`));
}

export default app;
