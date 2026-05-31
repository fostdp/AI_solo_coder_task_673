import { Request, Response } from 'express';
import { MeridianService } from '../services/MeridianService.js';

export class MeridianController {
  private service: MeridianService;

  constructor(service: MeridianService) {
    this.service = service;
  }

  async getAllMeridians(req: Request, res: Response): Promise<void> {
    try {
      const meridians = this.service.getAllMeridians();
      res.json(meridians);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }

  async getMeridianById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const meridian = this.service.getMeridianById(id);
      if (!meridian) {
        res.status(404).json({ error: 'Meridian not found' });
        return;
      }
      res.json(meridian);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }
}
