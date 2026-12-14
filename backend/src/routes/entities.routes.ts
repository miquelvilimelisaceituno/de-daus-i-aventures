import { requireActiveCampaign } from '../middlewares/load-membership';
import * as entitiesController from '../controllers/entities.controller';
import { makeCrudRouter } from './make-crud-router';

export const entitiesRouter = makeCrudRouter(entitiesController.entitiesController);

entitiesRouter.post('/:id/reveal', requireActiveCampaign, entitiesController.reveal);
entitiesRouter.post('/:id/archive', requireActiveCampaign, entitiesController.archive);
entitiesRouter.post('/:id/unarchive', requireActiveCampaign, entitiesController.unarchive);

entitiesRouter.get('/:id/appearances', entitiesController.appearances);