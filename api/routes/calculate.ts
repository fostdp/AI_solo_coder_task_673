import { Router } from 'express';
import { CalculationController } from '../controllers/CalculationController.js';

export function createCalculationRoutes(controller: CalculationController): Router {
  const router = Router();

  router.post('/deqi', controller.calculateDeqi.bind(controller));
  router.post('/efficacy', controller.calculateEfficacy.bind(controller));
  router.post('/risk', controller.assessRisk.bind(controller));
  router.post('/assess', controller.fullAssessment.bind(controller));

  return router;
}
