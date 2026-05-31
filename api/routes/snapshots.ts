import { Router } from 'express';
import { SnapshotController } from '../controllers/SnapshotController.js';

export function createSnapshotRoutes(controller: SnapshotController): Router {
  const router = Router();

  router.get('/', controller.getSnapshots.bind(controller));
  router.get('/depth-records', controller.getDepthRecords.bind(controller));
  router.get('/:id', controller.getSnapshotById.bind(controller));
  router.post('/', controller.createSnapshot.bind(controller));
  router.delete('/:id', controller.deleteSnapshot.bind(controller));

  return router;
}
