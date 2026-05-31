import { Request, Response } from 'express';
import { SnapshotService } from '../services/SnapshotService.js';
import { NeedlingParams, AnimationFrame, AnimationSummary, DeqiResult, EfficacyResult, RiskResult } from '../../shared/types.js';

interface CreateSnapshotBody {
  params: NeedlingParams;
  animationData: AnimationFrame[];
  animationSummary?: AnimationSummary;
  deqiResult?: DeqiResult;
  efficacyResult?: EfficacyResult;
  riskResult?: RiskResult;
}

export class SnapshotController {
  private service: SnapshotService;

  constructor(service: SnapshotService) {
    this.service = service;
  }

  async getSnapshots(req: Request, res: Response): Promise<void> {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
      const offset = req.query.offset ? parseInt(req.query.offset as string) : undefined;
      const snapshots = this.service.getSnapshots(limit, offset);
      res.json(snapshots);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }

  async getDepthRecords(req: Request, res: Response): Promise<void> {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const snapshots = this.service.getSnapshots(limit);
      const records = snapshots
        .filter((s) => s.depthRecord)
        .map((s) => ({
          id: s.id,
          pointName: s.pointName,
          timestamp: s.timestamp,
          depthRecord: s.depthRecord,
        }));
      res.json(records);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }

  async getSnapshotById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const snapshot = this.service.getSnapshotById(id);
      if (!snapshot) {
        res.status(404).json({ error: 'Snapshot not found' });
        return;
      }
      res.json(snapshot);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }

  async createSnapshot(req: Request, res: Response): Promise<void> {
    try {
      const { params, animationData, animationSummary, deqiResult, efficacyResult, riskResult } = req.body as CreateSnapshotBody;
      if (!params || !animationData) {
        res.status(400).json({ error: 'Missing required parameters: params, animationData' });
        return;
      }
      const existingResults = (deqiResult && efficacyResult && riskResult)
        ? { deqiResult, efficacyResult, riskResult }
        : undefined;
      const snapshot = this.service.createSnapshot(params, animationData, animationSummary, existingResults);
      res.status(201).json({ id: snapshot.id, snapshot });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }

  async deleteSnapshot(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const success = this.service.deleteSnapshot(id);
      if (!success) {
        res.status(404).json({ error: 'Snapshot not found' });
        return;
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }
}
