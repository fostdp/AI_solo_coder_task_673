import { Router } from 'express';
import { MeridianController } from '../controllers/MeridianController.js';

export function createMeridianRoutes(controller: MeridianController): Router {
  const router = Router();

  router.get('/', controller.getAllMeridians.bind(controller));
  router.get('/:id', controller.getMeridianById.bind(controller));

  return router;
}
