import { create } from 'zustand';
import {
  AcupuncturePoint,
  Meridian,
  DeqiResult,
  EfficacyResult,
  RiskResult,
  NeedlingSnapshot,
  NeedlingParams,
  AnimationFrame,
  AnimationState,
  PreviewRisk,
  AnimationSummary,
  ManipulationInfo,
  DepthStatus,
  computeDepthStatus,
  DEPTH_ZONES,
  MANIPULATION_MODELS,
} from '../../shared/types.js';
import { api } from '../utils/api.js';

interface AppState {
  meridians: Meridian[];
  points: AcupuncturePoint[];
  selectedMeridianId: string | null;
  selectedPoint: AcupuncturePoint | null;
  searchQuery: string;
  searchResults: AcupuncturePoint[];

  needlingParams: NeedlingParams;
  depthStatus: DepthStatus | null;
  animationState: AnimationState;
  animationFrames: AnimationFrame[];

  deqiResult: DeqiResult | null;
  efficacyResult: EfficacyResult | null;
  riskResult: RiskResult | null;
  previewRisk: PreviewRisk | null;

  snapshots: NeedlingSnapshot[];
  isLoading: boolean;
  error: string | null;

  showMeridians: boolean;
  showPoints: boolean;
  showLabels: boolean;
  zoom: number;
  panOffset: { x: number; y: number };

  setSelectedMeridianId: (id: string | null) => void;
  setSelectedPoint: (point: AcupuncturePoint | null) => void;
  setSearchQuery: (query: string) => void;
  searchPoints: (query: string) => Promise<void>;

  setNeedlingDepth: (depth: number) => void;
  setNeedlingAngle: (angle: number) => void;
  setNeedlingParams: (params: Partial<NeedlingParams>) => void;
  setManipulation: (manipulation: ManipulationInfo) => void;
  updatePreviewRisk: () => void;

  startAnimation: () => void;
  pauseAnimation: () => void;
  resetAnimation: () => void;
  setAnimationState: (state: Partial<AnimationState>) => void;
  finishAnimation: () => void;

  calculateResults: () => Promise<void>;
  saveSnapshot: () => Promise<void>;

  loadData: () => Promise<void>;
  loadSnapshots: () => Promise<void>;
  deleteSnapshot: (id: string) => Promise<void>;

  setZoom: (zoom: number) => void;
  setPanOffset: (offset: { x: number; y: number }) => void;
  toggleMeridians: () => void;
  togglePoints: () => void;
  toggleLabels: () => void;
}

const defaultNeedlingParams: NeedlingParams = {
  pointId: '',
  depth: 0.5,
  angle: 90,
  duration: 5,
};

const defaultAnimationState: AnimationState = {
  isPlaying: false,
  isPaused: false,
  currentTime: 0,
  currentDepth: 0,
  needleAngle: 90,
  deqiIntensity: 0,
  sensoryLevel: 0,
  activePoints: [],
  propagationProgress: 0,
  startTime: 0,
  pauseTime: 0,
};

export const useAppStore = create<AppState>((set, get) => ({
  meridians: [],
  points: [],
  selectedMeridianId: null,
  selectedPoint: null,
  searchQuery: '',
  searchResults: [],

  needlingParams: defaultNeedlingParams,
  depthStatus: null,
  animationState: defaultAnimationState,
  animationFrames: [],

  deqiResult: null,
  efficacyResult: null,
  riskResult: null,
  previewRisk: null,

  snapshots: [],
  isLoading: false,
  error: null,

  showMeridians: true,
  showPoints: true,
  showLabels: true,
  zoom: 1,
  panOffset: { x: 0, y: 0 },

  setSelectedMeridianId: (id) => {
    set({ selectedMeridianId: id });
    if (id) {
      api.points.getAll(id).then((points) => set({ points }));
    } else {
      api.points.getAll().then((points) => set({ points }));
    }
  },

  setSelectedPoint: (point) => {
    if (point) {
      const ds = computeDepthStatus(point.depth.safe, point);
      set({
        selectedPoint: point,
        needlingParams: {
          ...get().needlingParams,
          pointId: point.id,
          depth: point.depth.safe,
          angle: point.angle.vertical,
        },
        depthStatus: ds,
        animationState: {
          ...defaultAnimationState,
          needleAngle: point.angle.vertical,
        },
        deqiResult: null,
        efficacyResult: null,
        riskResult: null,
        previewRisk: null,
        animationFrames: [],
      });
      setTimeout(() => get().updatePreviewRisk(), 0);
    } else {
      set({
        selectedPoint: null,
        needlingParams: defaultNeedlingParams,
        depthStatus: null,
        animationState: defaultAnimationState,
        deqiResult: null,
        efficacyResult: null,
        riskResult: null,
        previewRisk: null,
        animationFrames: [],
      });
    }
  },

  setSearchQuery: (query) => set({ searchQuery: query }),

  searchPoints: async (query) => {
    if (!query.trim()) {
      set({ searchResults: [] });
      return;
    }
    try {
      const results = await api.points.search(query);
      set({ searchResults: results });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  setNeedlingDepth: (depth) => {
    const point = get().selectedPoint;
    const ds = point ? computeDepthStatus(depth, point) : null;
    set((state) => ({
      needlingParams: { ...state.needlingParams, depth },
      depthStatus: ds,
    }));
    get().updatePreviewRisk();
  },

  setNeedlingAngle: (angle) => {
    const point = get().selectedPoint;
    const ds = point ? computeDepthStatus(get().needlingParams.depth, point) : null;
    set((state) => ({
      needlingParams: { ...state.needlingParams, angle },
      animationState: { ...state.animationState, needleAngle: angle },
      depthStatus: ds,
    }));
    get().updatePreviewRisk();
  },

  setNeedlingParams: (params) => {
    set((state) => ({
      needlingParams: { ...state.needlingParams, ...params },
    }));
    const point = get().selectedPoint;
    if (point) {
      const ds = computeDepthStatus(get().needlingParams.depth, point);
      set({ depthStatus: ds });
    }
    get().updatePreviewRisk();
  },

  setManipulation: (manipulation) => {
    set((state) => ({
      needlingParams: { ...state.needlingParams, manipulation },
    }));
    get().updatePreviewRisk();
  },

  updatePreviewRisk: () => {
    const state = get();
    const point = state.selectedPoint;
    const params = state.needlingParams;
    if (!point) {
      set({ previewRisk: null });
      return;
    }

    const { depth, angle } = params;
    const ds = computeDepthStatus(depth, point);

    const dangerLayers: string[] = [];
    const organWarnings: string[] = [];

    point.anatomyLayers.forEach((layer) => {
      if (depth >= layer.depthFrom) {
        const desc = layer.description || '';
        if (desc.includes('延髓') || desc.includes('心脏') || desc.includes('主动脉') || desc.includes('肺')) {
          dangerLayers.push(layer.name);
        }
        if (desc.includes('血管') || desc.includes('静脉') || desc.includes('动脉')) {
          dangerLayers.push(layer.name);
        }
        if (desc.includes('神经')) {
          dangerLayers.push(layer.name);
        }
      }
    });

    if (ds.depthRatio > 0.8) {
      point.riskOrgans.forEach((organ) => {
        if (organ.includes('心') || organ.includes('延髓') || organ.includes('主动脉')) {
          organWarnings.push(`${organ}：深刺可致严重损伤，甚至危及生命`);
        } else if (organ.includes('肺') || organ.includes('气管')) {
          organWarnings.push(`${organ}：深刺可致气胸或大出血`);
        } else {
          organWarnings.push(`${organ}：深刺可能造成损伤`);
        }
      });
    }

    point.contraindications.forEach((c) => {
      organWarnings.push(`禁忌：${c}`);
    });

    let level: 'safe' | 'caution' | 'danger' = 'safe';
    let warningMessage = '';

    if (ds.depthRatio > 1.0 && (point.riskLevel === 'high' || point.riskOrgans.length > 0)) {
      level = 'danger';
      const zoneName = DEPTH_ZONES[ds.depthZone]?.tcmName || '刺深伤脏';
      warningMessage = `⚠️ 危险！${zoneName}！深度已超过安全线 ${(depth * 10).toFixed(1)}mm，可能损伤${point.riskOrgans.join('、') || '深层组织'}`;
    } else if (ds.depthRatio > 0.8 && (point.riskLevel !== 'low' || point.riskOrgans.length > 0)) {
      level = 'caution';
      warningMessage = `⚡ 谨慎：深度接近安全极限，邻近${point.riskOrgans.join('、') || '重要结构'}`;
    } else if (ds.depthRatio > 1.0) {
      level = 'caution';
      warningMessage = `深度超过安全范围(${DEPTH_ZONES[ds.depthZone]?.tcmName})，请注意控制`;
    } else if (dangerLayers.length > 0) {
      level = 'caution';
      warningMessage = `已进入危险层次：${dangerLayers.join('、')}`;
    }

    const angleDiff = Math.abs(angle - point.angle.vertical) / 90;
    if (angleDiff > 0.3 && level === 'safe') {
      level = 'caution';
      warningMessage = '进针角度偏差较大，可能降低疗效并增加风险';
    }

    set({
      previewRisk: {
        level,
        depthRatio: ds.depthRatio,
        depthZone: ds.depthZone,
        penetratedLayers: ds.penetratedLayers,
        dangerLayers,
        organWarnings,
        warningMessage,
      },
    });
  },

  startAnimation: () => {
    const state = get();
    const params = state.needlingParams;
    const point = state.selectedPoint;
    if (!point) return;

    const duration = params.duration || 5;
    const manipulation = params.manipulation;
    const frameCount = 120;
    const frames: AnimationFrame[] = [];
    const targetDepth = params.depth;
    const deqiStartDepth = point.depth.min;
    const optimalDepth = point.depth.safe;

    const mFactor = manipulation ? MANIPULATION_MODELS[manipulation.method] : null;

    for (let i = 0; i < frameCount; i++) {
      const progress = i / frameCount;

      let depth: number;
      if (progress < 0.6) {
        depth = (progress / 0.6) * targetDepth;
      } else if (progress < 0.85) {
        depth = targetDepth;
        if (manipulation && manipulation.method === 'tiCha') {
          depth = targetDepth + Math.sin(i * manipulation.frequency * 0.5) * manipulation.amplitude * 0.02;
        }
      } else {
        depth = targetDepth * (1 - (progress - 0.85) / 0.15);
      }

      const deqiProgress = depth >= deqiStartDepth ? (depth - deqiStartDepth) / (optimalDepth - deqiStartDepth + 0.1) : 0;
      let deqiIntensity = Math.min(1, deqiProgress * (1 + Math.sin(progress * Math.PI * 3) * 0.2));

      if (mFactor) {
        const boost = mFactor.intensityMultiplier > 1 ? (mFactor.intensityMultiplier - 1) * 0.5 : 0;
        deqiIntensity = Math.min(1, deqiIntensity + boost * deqiIntensity);
      }

      const sensoryLevel = depth >= deqiStartDepth ? Math.min(1, deqiProgress * 1.2) : 0;

      const activePoints: string[] = [point.id];
      const activeMeridian = state.meridians.find((m) => m.id === point.meridianId);
      const propBoost = mFactor ? mFactor.propagationMultiplier - 1 : 0;
      const effectiveRange = Math.floor(deqiIntensity * 3 * (1 + propBoost));
      if (activeMeridian && deqiIntensity > 0.3) {
        const pointIndex = activeMeridian.points.indexOf(point.id);
        if (pointIndex >= 0) {
          for (let j = 1; j <= effectiveRange; j++) {
            if (pointIndex + j < activeMeridian.points.length) {
              activePoints.push(activeMeridian.points[pointIndex + j]);
            }
            if (pointIndex - j >= 0) {
              activePoints.push(activeMeridian.points[pointIndex - j]);
            }
          }
        }
      }

      frames.push({
        time: progress * duration,
        needleDepth: depth,
        deqiIntensity,
        sensoryLevel,
        activePoints,
      });
    }

    const now = Date.now();
    set({
      animationFrames: frames,
      animationState: {
        ...defaultAnimationState,
        isPlaying: true,
        isPaused: false,
        needleAngle: params.angle,
        startTime: now,
        pauseTime: 0,
        currentTime: 0,
      },
      deqiResult: null,
      efficacyResult: null,
      riskResult: null,
    });

    setTimeout(() => {
      const current = get();
      if (current.animationState.isPlaying) {
        set((s) => ({
          animationState: { ...s.animationState, isPlaying: false, currentTime: duration },
        }));
        get().calculateResults();
      }
    }, duration * 1000);
  },

  pauseAnimation: () => {
    const state = get();
    set({
      animationState: {
        ...state.animationState,
        isPlaying: false,
        isPaused: true,
        pauseTime: Date.now(),
      },
    });
  },

  resetAnimation: () => {
    set((state) => ({
      animationState: {
        ...defaultAnimationState,
        needleAngle: state.selectedPoint?.angle.vertical || 90,
      },
      animationFrames: [],
      deqiResult: null,
      efficacyResult: null,
      riskResult: null,
    }));
  },

  setAnimationState: (partial) => {
    set((state) => ({
      animationState: { ...state.animationState, ...partial },
    }));
  },

  finishAnimation: () => {
    set((state) => ({
      animationState: { ...state.animationState, isPlaying: false },
    }));
    get().calculateResults();
  },

  calculateResults: async () => {
    const state = get();
    const params = state.needlingParams;
    if (!params.pointId) return;

    set({ isLoading: true, error: null });
    try {
      const [deqi, efficacy, risk] = await Promise.all([
        api.calculate.deqi(params),
        api.calculate.efficacy(params),
        api.calculate.risk(params),
      ]);
      set({ deqiResult: deqi, efficacyResult: efficacy, riskResult: risk });
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      set({ isLoading: false });
    }
  },

  saveSnapshot: async () => {
    const state = get();
    const params = state.needlingParams;
    const frames = state.animationFrames;
    if (!params.pointId || frames.length === 0) return;

    set({ isLoading: true, error: null });
    try {
      const maxDepthReached = Math.max(...frames.map((f) => f.needleDepth));
      const averageDepth = frames.reduce((s, f) => s + f.needleDepth, 0) / frames.length;
      const maxDeqiIntensity = Math.max(...frames.map((f) => f.deqiIntensity));
      const deqiFrame = frames.findIndex((f) => f.deqiIntensity > 0.3);
      const animationSummary: AnimationSummary = {
        maxDepthReached: Math.round(maxDepthReached * 1000) / 1000,
        averageDepth: Math.round(averageDepth * 1000) / 1000,
        maxDeqiIntensity: Math.round(maxDeqiIntensity * 100) / 100,
        totalRetentionTime: params.manipulation?.retentionTime || 0,
        deqiAchievedFrame: deqiFrame,
        totalFrames: frames.length,
      };

      await api.snapshots.create(params, frames, animationSummary, {
        deqiResult: state.deqiResult!,
        efficacyResult: state.efficacyResult!,
        riskResult: state.riskResult!,
      });
      await get().loadSnapshots();
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      set({ isLoading: false });
    }
  },

  loadData: async () => {
    set({ isLoading: true, error: null });
    try {
      const [meridians, points] = await Promise.all([
        api.meridians.getAll(),
        api.points.getAll(),
      ]);

      const pointsByMeridian: Record<string, string[]> = {};
      points.forEach((p) => {
        if (!pointsByMeridian[p.meridianId]) {
          pointsByMeridian[p.meridianId] = [];
        }
        pointsByMeridian[p.meridianId].push(p.id);
      });

      const meridiansWithPoints = meridians.map((m) => ({
        ...m,
        points: pointsByMeridian[m.id] || [],
      }));

      set({ meridians: meridiansWithPoints, points });
    } catch (error) {
      set({ error: (error as Error).message });
    } finally {
      set({ isLoading: false });
    }
  },

  loadSnapshots: async () => {
    try {
      const snapshots = await api.snapshots.getAll();
      set({ snapshots });
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  deleteSnapshot: async (id) => {
    try {
      await api.snapshots.delete(id);
      await get().loadSnapshots();
    } catch (error) {
      set({ error: (error as Error).message });
    }
  },

  setZoom: (zoom) => set({ zoom: Math.max(0.5, Math.min(2, zoom)) }),

  setPanOffset: (offset) => set({ panOffset: offset }),

  toggleMeridians: () => set((s) => ({ showMeridians: !s.showMeridians })),
  togglePoints: () => set((s) => ({ showPoints: !s.showPoints })),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
}));
