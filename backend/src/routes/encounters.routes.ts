import * as encountersController from '../controllers/encounters.controller';
import { makeCrudRouter } from './make-crud-router';

/** /api/campaigns/:cid/encounters: els encontres del diari (F2). */
export const encountersRouter = makeCrudRouter(encountersController.encountersController);