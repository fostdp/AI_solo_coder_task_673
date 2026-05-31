import { DeqiResult, NeedlingParams } from '../../shared/types.js';
import { AcupunctureFramework } from './AcupunctureFramework.js';

export class DeqiCalculationService {
  private framework: AcupunctureFramework;

  constructor(framework: AcupunctureFramework) {
    this.framework = framework;
  }

  calculateDeqi(params: NeedlingParams): DeqiResult {
    return this.framework.assessDeqi(params);
  }
}
