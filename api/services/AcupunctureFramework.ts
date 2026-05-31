import {
  AcupuncturePoint,
  NeedlingParams,
  DepthStatus,
  DeqiResult,
  EfficacyResult,
  RiskResult,
  NeedlingAssessment,
  DepthRecord,
  AnimationSummary,
  MANIPULATION_MODELS,
  TCM_ANATOMY_MAPPING,
  DEPTH_ZONES,
  ManipulationMethod,
  computeDepthStatus,
} from '../../shared/types.js';
import { PointRepository } from '../repositories/PointRepository.js';

export class AcupunctureFramework {
  private pointRepo: PointRepository;

  constructor(pointRepo: PointRepository) {
    this.pointRepo = pointRepo;
  }

  assess(params: NeedlingParams): NeedlingAssessment {
    const point = this.resolvePoint(params.pointId);
    const depthStatus = computeDepthStatus(params.depth, point);

    return {
      depthStatus,
      deqi: this.computeDeqi(params, point, depthStatus),
      efficacy: this.computeEfficacy(params, point, depthStatus),
      risk: this.computeRisk(params, point, depthStatus),
    };
  }

  assessDeqi(params: NeedlingParams): DeqiResult {
    const point = this.resolvePoint(params.pointId);
    const ds = computeDepthStatus(params.depth, point);
    return this.computeDeqi(params, point, ds);
  }

  assessEfficacy(params: NeedlingParams): EfficacyResult {
    const point = this.resolvePoint(params.pointId);
    const ds = computeDepthStatus(params.depth, point);
    return this.computeEfficacy(params, point, ds);
  }

  assessRisk(params: NeedlingParams): RiskResult {
    const point = this.resolvePoint(params.pointId);
    const ds = computeDepthStatus(params.depth, point);
    return this.computeRisk(params, point, ds);
  }

  buildDepthRecord(
    params: NeedlingParams,
    summary: AnimationSummary
  ): DepthRecord {
    const point = this.resolvePoint(params.pointId);
    const targetDs = computeDepthStatus(params.depth, point);
    const maxDs = computeDepthStatus(summary.maxDepthReached, point);

    return {
      targetDepth: params.depth,
      safeDepth: point.depth.safe,
      maxDepthReached: summary.maxDepthReached,
      averageDepth: summary.averageDepth,
      depthZone: targetDs.depthZone,
      depthRatioAtTarget: targetDs.depthRatio,
      depthRatioAtMax: maxDs.depthRatio,
      penetratedLayersAtTarget: targetDs.penetratedLayers,
      penetratedLayersAtMax: maxDs.penetratedLayers,
      manipulationMethod: params.manipulation?.method || null,
      manipulationAmplitude: params.manipulation?.amplitude || null,
      retentionTime: params.manipulation?.retentionTime || 0,
    };
  }

  private resolvePoint(pointId: string): AcupuncturePoint {
    const point = this.pointRepo.findById(pointId);
    if (!point) throw new Error(`Point not found: ${pointId}`);
    return point;
  }

  private computeDeqi(params: NeedlingParams, point: AcupuncturePoint, ds: DepthStatus): DeqiResult {
    const { depth, duration = 10, manipulation } = params;
    const { depth: pointDepth } = point;

    const safeZoneFactor = ds.isWithinSafe ? 1.2 : 0.8;
    const angleDiff = Math.abs(params.angle - point.angle.vertical) / 90;
    const angleFactor = 1 - angleDiff * 0.5;

    const layerFactor = ds.currentLayer
      ? this.getLayerDeqiFactor(ds.currentLayer.name)
      : 0.7;

    let baseIntensity = ds.normalizedDepth * safeZoneFactor * angleFactor * layerFactor;
    let propagationMultiplier = 1;
    let sensationShift = { soreness: 0, numbness: 0, distension: 0, pain: 0 };
    let timingFactor = 1;

    if (manipulation) {
      const model = MANIPULATION_MODELS[manipulation.method];
      if (model) {
        const ampFactor = 0.5 + manipulation.amplitude * 0.5;
        const freqFactor = 0.5 + manipulation.frequency * 0.5;
        baseIntensity *= model.intensityMultiplier * (ampFactor * 0.6 + freqFactor * 0.4);
        propagationMultiplier = model.propagationMultiplier * (ampFactor * 0.5 + freqFactor * 0.5);
        sensationShift = model.sensationShift;
        timingFactor = model.timingFactor;
      }
    }

    const timing = this.computeDeqiTiming(depth, pointDepth.safe, duration) * timingFactor;
    const achieved = baseIntensity > 0.3;
    const intensity = achieved ? Math.min(1, baseIntensity * (1 + Math.random() * 0.3)) : 0;
    const clamp = (v: number) => Math.max(0, Math.min(1, Math.round(v * 100) / 100));

    return {
      achieved,
      intensity: Math.round(intensity * 100) / 100,
      timing: Math.round(timing * 10) / 10,
      sensations: {
        soreness: achieved ? clamp(intensity * (0.6 + Math.random() * 0.3) + sensationShift.soreness) : 0,
        numbness: achieved ? clamp(intensity * (0.4 + Math.random() * 0.3) + sensationShift.numbness) : 0,
        distension: achieved ? clamp(intensity * (0.5 + Math.random() * 0.3) + sensationShift.distension) : 0,
        pain: clamp(Math.max(0, (ds.normalizedDepth - 0.8) * 2) + sensationShift.pain),
      },
      propagation: {
        distance: achieved ? Math.round(intensity * 15 * propagationMultiplier * (1 + Math.random())) / 10 : 0,
        direction: this.getPropagationDirection(point),
        speed: achieved ? Math.round((1 + Math.random() * 2) * propagationMultiplier * 10) / 10 : 0,
      },
    };
  }

  private computeEfficacy(params: NeedlingParams, point: AcupuncturePoint, ds: DepthStatus): EfficacyResult {
    const { angle, syndrome, manipulation } = params;

    const depthScore = ds.depthRatio >= 0.7 && ds.depthRatio <= 1.2
      ? 1
      : Math.max(0, 1 - Math.abs(ds.depthRatio - 1));

    const angleDiff = Math.abs(angle - point.angle.vertical) / 90;
    const angleScore = 1 - angleDiff * 0.4;

    let baseScore = depthScore * 0.5 + angleScore * 0.3 + 0.2;

    if (manipulation) {
      const model = MANIPULATION_MODELS[manipulation.method];
      if (model) {
        baseScore += model.efficacyBonus;
        baseScore += manipulation.amplitude * 0.03 + manipulation.frequency * 0.02;
      }
    }

    let syndromeMatch = 0.5;
    if (syndrome) {
      const matched = point.indications.filter(
        (ind) => syndrome.includes(ind) || ind.includes(syndrome)
      );
      syndromeMatch = Math.min(1, 0.3 + (matched.length / Math.max(1, point.indications.length)) * 0.7);
    }

    const finalScore = baseScore * syndromeMatch;
    const score100 = Math.round(finalScore * 100);
    const level = this.getEfficacyLevel(finalScore);
    const suggestions = this.generateSuggestions(ds, angle, point.angle.vertical, level);

    return {
      score: score100,
      level,
      syndromeMatch: Math.round(syndromeMatch * 100) / 100,
      indications: point.indications.slice(0, 5),
      suggestions,
    };
  }

  private computeRisk(params: NeedlingParams, point: AcupuncturePoint, ds: DepthStatus): RiskResult {
    const { depth } = params;
    const { riskLevel, riskOrgans, anatomyLayers, contraindications } = point;

    let riskScore = 0;
    if (ds.depthRatio < 0.5) riskScore += 0.1;
    else if (ds.depthRatio <= 1.0) riskScore += 0.3;
    else if (ds.depthRatio <= 1.5) riskScore += 0.6;
    else riskScore += 0.9;

    const angleDiff = Math.abs(params.angle - point.angle.vertical) / 90;
    riskScore += angleDiff * 0.3;

    if (riskLevel === 'medium') riskScore += 0.2;
    else if (riskLevel === 'high') riskScore += 0.4;

    if (ds.depthZone === 'dangerous') riskScore += 0.2;

    const risks = this.identifyRisks(depth, point.depth.safe, riskLevel, riskOrgans, anatomyLayers, ds);
    const overallLevel = this.getRiskLevel(riskScore);
    const nearOrgans = ds.depthRatio > 0.8 ? riskOrgans : [];
    const safetyTips = this.generateSafetyTips(overallLevel, contraindications, ds);

    return {
      level: overallLevel,
      risks,
      penetratedLayers: ds.penetratedLayers,
      nearOrgans,
      safetyTips,
    };
  }

  private getLayerDeqiFactor(layerName: string): number {
    for (const [key, val] of Object.entries(TCM_ANATOMY_MAPPING)) {
      if (layerName.includes(key)) return val.deqiFactor;
    }
    return 0.7;
  }

  private computeDeqiTiming(depth: number, safeDepth: number, duration: number): number {
    const ratio = depth / safeDepth;
    if (ratio < 0.3) return duration * 0.8;
    if (ratio < 0.7) return duration * 0.5;
    if (ratio <= 1.0) return duration * 0.3;
    return duration * 0.2;
  }

  private getPropagationDirection(point: AcupuncturePoint): string {
    const meridianPoints: Record<string, string> = {
      'mer-lu': '向拇指方向传导',
      'mer-li': '向食指方向传导',
      'mer-st': '向下肢方向传导',
      'mer-sp': '向上腹部传导',
      'mer-ht': '向小指方向传导',
      'mer-si': '向小指方向传导',
      'mer-bl': '向头项或下肢传导',
      'mer-ki': '向上腹部传导',
      'mer-pc': '向中指方向传导',
      'mer-sj': '向无名指方向传导',
      'mer-gb': '向下肢或头颞部传导',
      'mer-lr': '向上腹部传导',
      'mer-du': '向头顶传导',
      'mer-ren': '向会阴部传导',
    };
    return meridianPoints[point.meridianId] || '沿经络上下传导';
  }

  private identifyRisks(
    depth: number,
    safeDepth: number,
    riskLevel: string,
    riskOrgans: string[],
    anatomyLayers: any[],
    ds: DepthStatus
  ): RiskResult['risks'] {
    const risks: RiskResult['risks'] = [];

    if (ds.depthRatio > 1.2) {
      risks.push({
        type: '深度过深',
        probability: Math.min(0.9, (ds.depthRatio - 1) * 2),
        severity: riskLevel === 'high' ? '严重' : '中等',
        description: `针刺深度已入${DEPTH_ZONES[ds.depthZone]?.tcmName || '危险区域'}，可能损伤深层组织`,
      });
    }

    if (ds.depthRatio > 0.8 && riskOrgans.length > 0) {
      riskOrgans.forEach((organ) => {
        let probability = 0.1;
        let severity = '轻微';
        if (organ.includes('心') || organ.includes('延髓') || organ.includes('主动脉')) {
          probability = ds.depthRatio > 1 ? 0.8 : 0.4;
          severity = '严重';
        } else if (organ.includes('肺') || organ.includes('气管')) {
          probability = ds.depthRatio > 1 ? 0.6 : 0.3;
          severity = '严重';
        } else if (organ.includes('膀胱') || organ.includes('肠')) {
          probability = ds.depthRatio > 1.2 ? 0.5 : 0.2;
          severity = '中等';
        } else if (organ.includes('血管') || organ.includes('动脉')) {
          probability = ds.depthRatio > 1 ? 0.5 : 0.25;
          severity = '中等';
        }
        risks.push({
          type: `刺伤${organ}风险`,
          probability: Math.round(probability * 100) / 100,
          severity,
          description: `深度过深可能刺伤${organ}，需特别注意`,
        });
      });
    }

    anatomyLayers.forEach((layer: any) => {
      if (depth >= layer.depthFrom) {
        const mapping = this.getLayerTcmMapping(layer.name);
        if (mapping?.riskKeywords.length) {
          mapping.riskKeywords.forEach((kw) => {
            if (kw === '神经') {
              risks.push({
                type: '经筋(神经)损伤风险',
                probability: 0.25,
                severity: '中等',
                description: `针至${mapping.tcmName}层，可能出现电击样感或经筋损伤`,
              });
            }
            if (kw === '血管' || kw === '出血') {
              risks.push({
                type: '血脉(出血)风险',
                probability: 0.3,
                severity: '轻微',
                description: `针至${mapping.tcmName}层，可能出现皮下出血或血肿`,
              });
            }
          });
        }
      }
    });

    return risks.sort((a, b) => b.probability - a.probability);
  }

  private getLayerTcmMapping(layerName: string): { tcmName: string; deqiFactor: number; riskKeywords: string[] } | null {
    for (const [key, val] of Object.entries(TCM_ANATOMY_MAPPING)) {
      if (layerName.includes(key)) return val;
    }
    return null;
  }

  private getRiskLevel(score: number): 'safe' | 'caution' | 'danger' {
    if (score < 0.4) return 'safe';
    if (score < 0.7) return 'caution';
    return 'danger';
  }

  private getEfficacyLevel(score: number): 'excellent' | 'good' | 'fair' | 'poor' {
    if (score >= 0.85) return 'excellent';
    if (score >= 0.7) return 'good';
    if (score >= 0.5) return 'fair';
    return 'poor';
  }

  private generateSuggestions(
    ds: DepthStatus,
    angle: number,
    optimalAngle: number,
    level: string
  ): string[] {
    const suggestions: string[] = [];

    if (ds.depthZone === 'shallow') {
      suggestions.push(`当前浅刺候气，建议增加至得气深度(${DEPTH_ZONES.optimal.tcmName})`);
    } else if (ds.depthZone === 'optimal') {
      suggestions.push(`深度控制良好，处于${DEPTH_ZONES.optimal.tcmName}之位`);
    } else if (ds.depthZone === 'deep') {
      suggestions.push(`已入${DEPTH_ZONES.deep.tcmName}之域，注意安全风险`);
    } else {
      suggestions.push(`⚠️ 已入${DEPTH_ZONES.dangerous.tcmName}，请立即减浅`);
    }

    const angleDiff = Math.abs(angle - optimalAngle);
    if (angleDiff > 30) {
      suggestions.push(`针刺角度偏差较大，建议调整至约${optimalAngle}°`);
    } else if (angleDiff > 15) {
      suggestions.push('针刺角度略有偏差，可适当调整');
    } else {
      suggestions.push('针刺角度控制良好');
    }

    if (level === 'excellent') {
      suggestions.push('参数设置优秀，预期疗效显著');
    } else if (level === 'good') {
      suggestions.push('参数设置良好，可获得较好疗效');
    } else if (level === 'fair') {
      suggestions.push('参数设置一般，建议根据提示调整');
    } else {
      suggestions.push('参数设置需要优化，请参考上述建议调整');
    }

    suggestions.push('得气后可施行补泻手法以增强疗效');
    suggestions.push('留针期间注意观察患者反应');

    return suggestions;
  }

  private generateSafetyTips(
    level: string,
    contraindications: string[],
    ds: DepthStatus
  ): string[] {
    const tips: string[] = [];
    tips.push('针刺前严格消毒，防止感染');
    tips.push('进针时缓慢刺入，注意患者反应');

    if (contraindications.length > 0) {
      contraindications.forEach((c) => tips.push(`禁忌症：${c}`));
    }

    if (level === 'safe') {
      tips.push(`该穴位相对安全，${DEPTH_ZONES[ds.depthZone].tcmName}之位`);
    } else if (level === 'caution') {
      tips.push(`该穴位存在一定风险，${DEPTH_ZONES[ds.depthZone].tcmName}需谨慎`);
      if (ds.isOverSafe) {
        tips.push('当前深度已超安全线，建议减小深度');
      }
    } else {
      tips.push(`⚠️ 警告：${DEPTH_ZONES[ds.depthZone].tcmName}，必须由专业医师操作`);
      tips.push('⚠️ 深刺可能造成严重伤害，切勿盲目尝试');
      if (ds.isOverSafe) {
        tips.push('⚠️ 当前深度已超过安全范围，请立即减小深度');
      }
    }

    tips.push('如出现剧烈疼痛、心慌、头晕等不适，立即停针');
    tips.push('出针后按压针孔，防止出血');

    return tips;
  }
}
