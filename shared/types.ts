export interface AnatomyLayer {
  id: string;
  pointId: string;
  name: string;
  depthFrom: number;
  depthTo: number;
  color: string;
  description: string;
  sensation: string;
}

export interface AcupuncturePoint {
  id: string;
  name: string;
  pinyin: string;
  code: string;
  meridianId: string;
  position: { x: number; y: number; z: number };
  depth: { min: number; max: number; safe: number; unit: string };
  angle: { vertical: number; horizontal: number };
  indications: string[];
  contraindications: string[];
  anatomyLayers: AnatomyLayer[];
  riskLevel: 'low' | 'medium' | 'high';
  riskOrgans: string[];
}

export interface Meridian {
  id: string;
  name: string;
  pinyin: string;
  code: string;
  color: string;
  points: string[];
  path: { x: number; y: number }[];
  description: string;
}

export type ManipulationMethod = 'tiCha' | 'nianZhuan' | 'bu' | 'xie';

export interface ManipulationInfo {
  method: ManipulationMethod;
  amplitude: number;
  frequency: number;
  retentionTime: number;
}

export interface NeedlingParams {
  pointId: string;
  depth: number;
  angle: number;
  duration?: number;
  syndrome?: string;
  manipulation?: ManipulationInfo;
}

export interface DepthStatus {
  normalizedDepth: number;
  depthRatio: number;
  currentLayer: AnatomyLayer | null;
  penetratedLayers: string[];
  isWithinSafe: boolean;
  isOverSafe: boolean;
  isOverMax: boolean;
  depthZone: 'shallow' | 'optimal' | 'deep' | 'dangerous';
}

export interface DeqiSensations {
  soreness: number;
  numbness: number;
  distension: number;
  pain: number;
}

export interface DeqiResult {
  achieved: boolean;
  intensity: number;
  timing: number;
  sensations: DeqiSensations;
  propagation: {
    distance: number;
    direction: string;
    speed: number;
  };
}

export interface EfficacyResult {
  score: number;
  level: 'excellent' | 'good' | 'fair' | 'poor';
  syndromeMatch: number;
  indications: string[];
  suggestions: string[];
}

export interface RiskResult {
  level: 'safe' | 'caution' | 'danger';
  risks: {
    type: string;
    probability: number;
    severity: string;
    description: string;
  }[];
  penetratedLayers: string[];
  nearOrgans: string[];
  safetyTips: string[];
}

export interface NeedlingAssessment {
  depthStatus: DepthStatus;
  deqi: DeqiResult;
  efficacy: EfficacyResult;
  risk: RiskResult;
}

export interface AnimationFrame {
  time: number;
  needleDepth: number;
  deqiIntensity: number;
  sensoryLevel: number;
  activePoints: string[];
}

export interface AnimationState {
  isPlaying: boolean;
  isPaused: boolean;
  currentTime: number;
  currentDepth: number;
  needleAngle: number;
  deqiIntensity: number;
  sensoryLevel: number;
  activePoints: string[];
  propagationProgress: number;
  startTime: number;
  pauseTime: number;
}

export interface AnimationSummary {
  maxDepthReached: number;
  averageDepth: number;
  maxDeqiIntensity: number;
  totalRetentionTime: number;
  deqiAchievedFrame: number;
  totalFrames: number;
}

export interface NeedlingSnapshot {
  id: string;
  pointId: string;
  pointName: string;
  depth: number;
  angle: number;
  timestamp: number;
  deqiResult: DeqiResult;
  efficacyResult: EfficacyResult;
  riskResult: RiskResult;
  animationData: AnimationFrame[];
  needlingParams: NeedlingParams;
  animationSummary: AnimationSummary;
  depthRecord: DepthRecord;
}

export interface DepthRecord {
  targetDepth: number;
  safeDepth: number;
  maxDepthReached: number;
  averageDepth: number;
  depthZone: string;
  depthRatioAtTarget: number;
  depthRatioAtMax: number;
  penetratedLayersAtTarget: string[];
  penetratedLayersAtMax: string[];
  manipulationMethod: string | null;
  manipulationAmplitude: number | null;
  retentionTime: number;
}

export interface PreviewRisk {
  level: 'safe' | 'caution' | 'danger';
  depthRatio: number;
  depthZone: string;
  penetratedLayers: string[];
  dangerLayers: string[];
  organWarnings: string[];
  warningMessage: string;
}

export const DEPTH_ZONES = {
  shallow: { label: '浅刺', range: [0, 0.5], color: '#4A90A4', tcmName: '浅刺候气' },
  optimal: { label: '得气深度', range: [0.5, 1.0], color: '#27AE60', tcmName: '刺之得气' },
  deep: { label: '深刺', range: [1.0, 1.5], color: '#F39C12', tcmName: '深刺透穴' },
  dangerous: { label: '危险深度', range: [1.5, Infinity], color: '#E74C3C', tcmName: '刺深伤脏' },
} as const;

export const MANIPULATION_MODELS: Record<ManipulationMethod, {
  tcmName: string;
  tcmTheory: string;
  intensityMultiplier: number;
  propagationMultiplier: number;
  sensationShift: { soreness: number; numbness: number; distension: number; pain: number };
  timingFactor: number;
  efficacyBonus: number;
}> = {
  tiCha: {
    tcmName: '提插补泻',
    tcmTheory: '重插轻提为补，轻插重提为泻，重在酸胀',
    intensityMultiplier: 1.15,
    propagationMultiplier: 1.1,
    sensationShift: { soreness: 0.15, numbness: -0.05, distension: 0.05, pain: 0.05 },
    timingFactor: 0.85,
    efficacyBonus: 0.05,
  },
  nianZhuan: {
    tcmName: '捻转补泻',
    tcmTheory: '拇指向前为补，拇指向后为泻，重在麻感传导',
    intensityMultiplier: 1.25,
    propagationMultiplier: 1.2,
    sensationShift: { soreness: -0.1, numbness: 0.2, distension: 0.05, pain: -0.05 },
    timingFactor: 0.75,
    efficacyBonus: 0.08,
  },
  bu: {
    tcmName: '补法',
    tcmTheory: '顺经而刺，轻柔缓进，重在经气传导',
    intensityMultiplier: 1.1,
    propagationMultiplier: 1.35,
    sensationShift: { soreness: 0.1, numbness: 0.1, distension: 0.15, pain: -0.1 },
    timingFactor: 0.9,
    efficacyBonus: 0.06,
  },
  xie: {
    tcmName: '泻法',
    tcmTheory: '逆经而刺，强力快速，重在泻实祛邪',
    intensityMultiplier: 1.3,
    propagationMultiplier: 1.15,
    sensationShift: { soreness: -0.05, numbness: -0.1, distension: -0.05, pain: 0.15 },
    timingFactor: 0.7,
    efficacyBonus: 0.07,
  },
};

export const TCM_ANATOMY_MAPPING: Record<string, { tcmName: string; deqiFactor: number; riskKeywords: string[] }> = {
  '皮肤': { tcmName: '皮部', deqiFactor: 0.3, riskKeywords: [] },
  '皮下组织': { tcmName: '腠理', deqiFactor: 0.5, riskKeywords: [] },
  '脂肪': { tcmName: '膏脂', deqiFactor: 0.4, riskKeywords: [] },
  '肌肉': { tcmName: '分肉', deqiFactor: 0.9, riskKeywords: [] },
  '肌腱': { tcmName: '筋', deqiFactor: 0.7, riskKeywords: [] },
  '筋膜': { tcmName: '筋膜', deqiFactor: 0.8, riskKeywords: [] },
  '骨膜': { tcmName: '骨', deqiFactor: 1.0, riskKeywords: [] },
  '神经': { tcmName: '经筋', deqiFactor: 1.2, riskKeywords: ['神经'] },
  '血管': { tcmName: '血脉', deqiFactor: 0.6, riskKeywords: ['血管', '出血'] },
};

export function computeDepthStatus(depth: number, point: AcupuncturePoint): DepthStatus {
  const normalizedDepth = depth / point.depth.max;
  const depthRatio = depth / point.depth.safe;
  const isWithinSafe = depth >= point.depth.min && depth <= point.depth.safe;
  const isOverSafe = depth > point.depth.safe;
  const isOverMax = depth > point.depth.max;

  let currentLayer: AnatomyLayer | null = null;
  for (const layer of point.anatomyLayers) {
    if (depth >= layer.depthFrom && depth <= layer.depthTo) {
      currentLayer = layer;
      break;
    }
  }
  if (!currentLayer && point.anatomyLayers.length > 0) {
    currentLayer = point.anatomyLayers[point.anatomyLayers.length - 1];
  }

  const penetratedLayers = point.anatomyLayers
    .filter((l) => depth >= l.depthFrom)
    .map((l) => l.name);

  let depthZone: DepthStatus['depthZone'] = 'shallow';
  if (depthRatio > 1.5) depthZone = 'dangerous';
  else if (depthRatio > 1.0) depthZone = 'deep';
  else if (depthRatio >= 0.5) depthZone = 'optimal';

  return { normalizedDepth, depthRatio, currentLayer, penetratedLayers, isWithinSafe, isOverSafe, isOverMax, depthZone };
}
