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

/**
 * /api/campaigns: només connecta cada ruta amb els seus middlewares i el controlador.
 * Ordre de cada cadena (CRUD §3.2): qui ets (requireAuth) → ets membre (loadMembership)
 * → què pots fer (requireRole, requireActiveCampaign) → dades vàlides (controlador).
 */
export const campaignsRouter = Router();
campaignsRouter.use(requireAuth);

campaignsRouter.get('/', campaignsController.listMine);
campaignsRouter.post('/', campaignsController.create);
// Les rutes amb un nom fix han d'anar ABANS de /:cid; si no, loadMembership
// les interpretaria com un :cid i respondria 403.
campaignsRouter.post('/join', campaignsController.join);

// Rutes d'una campanya concreta: /api/campaigns/:cid/...
const campaignRouter = Router({ mergeParams: true });
campaignsRouter.use('/:cid', loadMembership, campaignRouter);

const masterOnly = [requireRole('master'), requireActiveCampaign];

campaignRouter.get('/', campaignsController.getDetail);
campaignRouter.patch('/', ...masterOnly, campaignsController.update);
campaignRouter.post('/invite-code', ...masterOnly, campaignsController.regenerateInviteCode);
// Arxivar (HU-17): només una campanya activa (409 si ja ho està). Desarxivar: només el rol,
// perquè una campanya arxivada no passaria requireActiveCampaign.
campaignRouter.post('/archive', ...masterOnly, campaignsController.archive);
campaignRouter.post('/unarchive', requireRole('master'), campaignsController.unarchive);
campaignRouter.get('/members', membersController.list);
campaignRouter.delete('/members/:userId', membersController.remove);
// Estadístiques (F8): només lectura, també en una campanya arxivada.
campaignRouter.get('/stats', statsController.get);
// Idees de la IA per a la propera sessió (F7): només el màster d'una campanya activa.
campaignRouter.post('/ideas', ...masterOnly, ideasController.generate);
// Recursos de la campanya.
campaignRouter.use('/entities', entitiesRouter);
campaignRouter.use('/sessions', sessionsRouter);
campaignRouter.use('/encounters', encountersRouter);