import * as encountersController from '../controllers/encounters.controller';
import { makeCrudRouter } from './make-crud-router';

export const encountersRouter = makeCrudRouter(encountersController.encountersController);