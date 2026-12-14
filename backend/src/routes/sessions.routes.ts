import * as sessionsController from '../controllers/sessions.controller';
import { requireActiveCampaign } from '../middlewares/load-membership';
import { makeCrudRouter } from './make-crud-router';
import * as encountersController from '../controllers/encounters.controller';

export const sessionsRouter = makeCrudRouter(sessionsController.sessionsController);

sessionsRouter.post('/:id/cancel', requireActiveCampaign, sessionsController.cancel);

sessionsRouter.patch('/:id/encounters/order', requireActiveCampaign, encountersController.reorder);