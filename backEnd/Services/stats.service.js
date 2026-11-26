import * as operationsService from './operations.service.js';
import { filtrerParDate, statistiquesParType, totalParType, calculerFrais } from '../Functional/statistiques.functional.js';

// Les chiffres viennent des fonctions PURES du module Functional.
export async function statistiques(utilisateur, { compteId = null, d1 = null, d2 = null } = {}) {
  const ops = filtrerParDate(await operationsService.lister(utilisateur, { compteId: compteId || null }), d1, d2);
  return { parType: statistiquesParType(ops), fraisSimules: calculerFrais(totalParType(ops, 'retrait')), nbOperations: ops.length };
}
