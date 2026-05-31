import { RiskResult, NeedlingParams } from '../../shared/types.js';
import { AcupunctureFramework } from './AcupunctureFramework.js';

export class RiskAssessmentService {
  private framework: AcupunctureFramework;

  constructor(framework: AcupunctureFramework) {
    this.framework = framework;
  }

  assessRisk(params: NeedlingParams): RiskResult {
    return this.framework.assessRisk(params);
  }
}
