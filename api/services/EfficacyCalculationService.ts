import { EfficacyResult, NeedlingParams } from '../../shared/types.js';
import { AcupunctureFramework } from './AcupunctureFramework.js';

export class EfficacyCalculationService {
  private framework: AcupunctureFramework;

  constructor(framework: AcupunctureFramework) {
    this.framework = framework;
  }

  calculateEfficacy(params: NeedlingParams): EfficacyResult {
    return this.framework.assessEfficacy(params);
  }
}
