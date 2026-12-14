import { Router } from 'express';
import * as campaignsController from '../controllers/campaigns.controller';
import * as ideasController from '../controllers/ideas.controller';
import * as membersController from '../controllers/members.controller';
import * as statsController from '../controllers/stats.controller';
import {
  loadMembership,
  requireActiveCampaign,
  requireRole,
} from '../middlewares/load-membership';
import { requireAuth } from '../middlewares/require-auth';
import { entitiesRouter } from './entities.routes';
import { sessionsRouter } from './sessions.routes';
import { encountersRouter } from './encounters.routes';

export const campaignsRouter = Router();
campaignsRouter.use(requireAuth);

campaignsRouter.get('/', campaignsController.listMine);
campaignsRouter.post('/', campaignsController.create);
campaignsRouter.post('/join', campaignsController.join);

const campaignRouter = Router({ mergeParams: true });
campaignsRouter.use('/:cid', loadMembership, campaignRouter);

const masterOnly = [requireRole('master'), requireActiveCampaign];

campaignRouter.get('/', campaignsController.getDetail);
campaignRouter.patch('/', ...masterOnly, campaignsController.update);
campaignRouter.post('/invite-code', ...masterOnly, campaignsController.regenerateInviteCode);
campaignRouter.post('/archive', ...masterOnly, campaignsController.archive);
campaignRouter.post('/unarchive', requireRole('master'), campaignsController.unarchive);
campaignRouter.get('/members', membersController.list);
campaignRouter.delete('/members/:userId', membersController.remove);
campaignRouter.get('/stats', statsController.get);
campaignRouter.post('/ideas', ...masterOnly, ideasController.generate);
campaignRouter.use('/entities', entitiesRouter);
campaignRouter.use('/sessions', sessionsRouter);
campaignRouter.use('/encounters', encountersRouter);