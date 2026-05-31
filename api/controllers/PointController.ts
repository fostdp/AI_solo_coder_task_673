import { Request, Response } from 'express';
import { PointService } from '../services/PointService.js';

export class PointController {
  private service: PointService;

  constructor(service: PointService) {
    this.service = service;
  }

  async getAllPoints(req: Request, res: Response): Promise<void> {
    try {
      const { meridianId } = req.query;
      const points = this.service.getAllPoints(meridianId as string | undefined);
      res.json(points);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }

  async getPointById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const point = this.service.getPointById(id);
      if (!point) {
        res.status(404).json({ error: 'Point not found' });
        return;
      }
      res.json(point);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }

  async searchPoints(req: Request, res: Response): Promise<void> {
    try {
      const { q } = req.query;
      const points = this.service.searchPoints(q as string);
      res.json(points);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }
}
