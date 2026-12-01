import * as sessionsController from '../controllers/sessions.controller';
import { requireActiveCampaign } from '../middlewares/load-membership';
import { makeCrudRouter } from './make-crud-router';
import * as encountersController from '../controllers/encounters.controller';

/** /api/campaigns/:cid/sessions: les sessions del diari (F2) i del calendari (F5). */
export const sessionsRouter = makeCrudRouter(sessionsController.sessionsController);

// Accions que no són CRUD pur: subruta amb un verb (CRUD §3.1).
sessionsRouter.post('/:id/cancel', requireActiveCampaign, sessionsController.cancel);

// Reordenar els encontres de la sessió (HU-22). Va aquí perquè el recurs és la sessió.
sessionsRouter.patch('/:id/encounters/order', requireActiveCampaign, encountersController.reorder);