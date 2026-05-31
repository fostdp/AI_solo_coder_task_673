import { NeedlingSnapshot, NeedlingParams, AnimationFrame, AnimationSummary, DeqiResult, EfficacyResult, RiskResult, DepthRecord } from '../../shared/types.js';
import { SnapshotRepository } from '../repositories/SnapshotRepository.js';
import { PointRepository } from '../repositories/PointRepository.js';
import { AcupunctureFramework } from './AcupunctureFramework.js';

export class SnapshotService {
  private repository: SnapshotRepository;
  private pointRepository: PointRepository;
  private framework: AcupunctureFramework;

  constructor(
    repository: SnapshotRepository,
    pointRepository: PointRepository,
    framework: AcupunctureFramework
  ) {
    this.repository = repository;
    this.pointRepository = pointRepository;
    this.framework = framework;
  }

  getSnapshots(limit?: number, offset?: number): NeedlingSnapshot[] {
    return this.repository.findAll(limit, offset);
  }

  getSnapshotById(id: string): NeedlingSnapshot | null {
    return this.repository.findById(id);
  }

  createSnapshot(
    params: NeedlingParams,
    animationData: AnimationFrame[],
    animationSummary?: AnimationSummary,
    existingResults?: { deqiResult: DeqiResult; efficacyResult: EfficacyResult; riskResult: RiskResult }
  ): NeedlingSnapshot {
    const point = this.pointRepository.findById(params.pointId);
    if (!point) {
      throw new Error(`Point not found: ${params.pointId}`);
    }

    const summary: AnimationSummary = animationSummary || {
      maxDepthReached: Math.max(...animationData.map((f) => f.needleDepth)),
      averageDepth: animationData.reduce((s, f) => s + f.needleDepth, 0) / animationData.length,
      maxDeqiIntensity: Math.max(...animationData.map((f) => f.deqiIntensity)),
      totalRetentionTime: params.manipulation?.retentionTime || 0,
      deqiAchievedFrame: animationData.findIndex((f) => f.deqiIntensity > 0.3),
      totalFrames: animationData.length,
    };

    const deqiResult = existingResults?.deqiResult || this.framework.assessDeqi(params);
    const efficacyResult = existingResults?.efficacyResult || this.framework.assessEfficacy(params);
    const riskResult = existingResults?.riskResult || this.framework.assessRisk(params);
    const depthRecord = this.framework.buildDepthRecord(params, summary);

    const snapshot: NeedlingSnapshot = {
      id: `snap-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      pointId: params.pointId,
      pointName: point.name,
      depth: params.depth,
      angle: params.angle,
      timestamp: Date.now(),
      deqiResult,
      efficacyResult,
      riskResult,
      animationData,
      needlingParams: params,
      animationSummary: summary,
      depthRecord,
    };

    this.repository.create(snapshot);
    return snapshot;
  }

  deleteSnapshot(id: string): boolean {
    return this.repository.delete(id);
  }
}
