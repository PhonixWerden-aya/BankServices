import * as notifRepo from '../Repositories/notification.repo.js';
import * as auditRepo from '../Repositories/audit.repo.js';

const dest = u => (u.role === 'admin' ? null : u.clientId);

export const lister = async u => ({ notifications: await notifRepo.lister(dest(u)), nonLues: await notifRepo.compterNonLues(dest(u)) });
export const marquerLu = (id, u) => notifRepo.marquerLu(id, dest(u));
export const toutMarquerLu = u => notifRepo.toutMarquerLu(dest(u));
export const journal = niveau => auditRepo.lister(niveau && niveau !== 'all' ? niveau : null);
