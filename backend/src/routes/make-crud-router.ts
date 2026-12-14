import { type RequestHandler, Router } from 'express';
import { requireActiveCampaign } from '../middlewares/load-membership';

interface CrudHandlers {
  list: RequestHandler;
  get: RequestHandler;
  create: RequestHandler;
  update: RequestHandler;
  remove: RequestHandler;
}

export function makeCrudRouter(controller: CrudHandlers) {
  const router = Router({ mergeParams: true });
  router.get('/', controller.list);
  router.get('/:id', controller.get);
  router.post('/', requireActiveCampaign, controller.create);
  router.patch('/:id', requireActiveCampaign, controller.update);
  router.delete('/:id', requireActiveCampaign, controller.remove);
  return router;
}