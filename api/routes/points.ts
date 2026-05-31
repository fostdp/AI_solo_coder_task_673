import { Router } from 'express';
import { PointController } from '../controllers/PointController.js';

export function createPointRoutes(controller: PointController): Router {
  const router = Router();

  router.get('/', controller.getAllPoints.bind(controller));
  router.get('/search', controller.searchPoints.bind(controller));
  router.get('/:id', controller.getPointById.bind(controller));

  return router;
}
