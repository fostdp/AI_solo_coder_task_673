import { Request, Response } from 'express';
import { DeqiCalculationService } from '../services/DeqiCalculationService.js';
import { EfficacyCalculationService } from '../services/EfficacyCalculationService.js';
import { RiskAssessmentService } from '../services/RiskAssessmentService.js';
import { AcupunctureFramework } from '../services/AcupunctureFramework.js';
import { NeedlingParams } from '../../shared/types.js';

export class CalculationController {
  private deqiService: DeqiCalculationService;
  private efficacyService: EfficacyCalculationService;
  private riskService: RiskAssessmentService;
  private framework: AcupunctureFramework;

  constructor(
    deqiService: DeqiCalculationService,
    efficacyService: EfficacyCalculationService,
    riskService: RiskAssessmentService,
    framework: AcupunctureFramework
  ) {
    this.deqiService = deqiService;
    this.efficacyService = efficacyService;
    this.riskService = riskService;
    this.framework = framework;
  }

  async calculateDeqi(req: Request, res: Response): Promise<void> {
    try {
      const params = req.body as NeedlingParams;
      if (!params.pointId || params.depth === undefined || params.angle === undefined) {
        res.status(400).json({ error: 'Missing required parameters: pointId, depth, angle' });
        return;
      }
      const result = this.deqiService.calculateDeqi(params);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }

  async calculateEfficacy(req: Request, res: Response): Promise<void> {
    try {
      const params = req.body as NeedlingParams;
      if (!params.pointId || params.depth === undefined || params.angle === undefined) {
        res.status(400).json({ error: 'Missing required parameters: pointId, depth, angle' });
        return;
      }
      const result = this.efficacyService.calculateEfficacy(params);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }

  async assessRisk(req: Request, res: Response): Promise<void> {
    try {
      const params = req.body as NeedlingParams;
      if (!params.pointId || params.depth === undefined || params.angle === undefined) {
        res.status(400).json({ error: 'Missing required parameters: pointId, depth, angle' });
        return;
      }
      const result = this.riskService.assessRisk(params);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }

  async fullAssessment(req: Request, res: Response): Promise<void> {
    try {
      const params = req.body as NeedlingParams;
      if (!params.pointId || params.depth === undefined || params.angle === undefined) {
        res.status(400).json({ error: 'Missing required parameters: pointId, depth, angle' });
        return;
      }
      const result = this.framework.assess(params);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }
}
