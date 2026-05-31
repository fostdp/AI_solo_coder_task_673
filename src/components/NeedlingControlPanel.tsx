import { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Save, Info, AlertTriangle, Target, Gauge, Hand } from 'lucide-react';
import { useAppStore } from '../store/useAppStore.js';
import { ManipulationMethod, MANIPULATION_MODELS, DEPTH_ZONES } from '../../shared/types.js';

const MANIPULATION_LABELS: Record<ManipulationMethod, { name: string; desc: string }> = {
  tiCha: { name: MANIPULATION_MODELS.tiCha.tcmName, desc: MANIPULATION_MODELS.tiCha.tcmTheory },
  nianZhuan: { name: MANIPULATION_MODELS.nianZhuan.tcmName, desc: MANIPULATION_MODELS.nianZhuan.tcmTheory },
  bu: { name: MANIPULATION_MODELS.bu.tcmName, desc: MANIPULATION_MODELS.bu.tcmTheory },
  xie: { name: MANIPULATION_MODELS.xie.tcmName, desc: MANIPULATION_MODELS.xie.tcmTheory },
};

export function NeedlingControlPanel() {
  const {
    selectedPoint,
    needlingParams,
    depthStatus,
    animationState,
    deqiResult,
    efficacyResult,
    riskResult,
    previewRisk,
    isLoading,
    setNeedlingDepth,
    setNeedlingAngle,
    startAnimation,
    pauseAnimation,
    resetAnimation,
    saveSnapshot,
    setManipulation,
  } = useAppStore();

  const [showAnatomy, setShowAnatomy] = useState(false);
  const [manipMethod, setManipMethod] = useState<ManipulationMethod | null>(null);
  const [manipAmplitude, setManipAmplitude] = useState(0.5);
  const [manipFrequency, setManipFrequency] = useState(0.5);
  const [manipRetention, setManipRetention] = useState(15);

  const depthMm = needlingParams.depth * 10;
  const minDepthMm = selectedPoint ? selectedPoint.depth.min * 10 : 0;
  const maxDepthMm = selectedPoint ? selectedPoint.depth.max * 10 : 50;
  const safeDepthMm = selectedPoint ? selectedPoint.depth.safe * 10 : 20;

  const depthPercentage = selectedPoint
    ? ((needlingParams.depth - selectedPoint.depth.min) / (selectedPoint.depth.max - selectedPoint.depth.min)) * 100
    : 0;

  const isInSafeZone = selectedPoint &&
    needlingParams.depth >= selectedPoint.depth.min &&
    needlingParams.depth <= selectedPoint.depth.safe;

  const isOverSafe = selectedPoint && needlingParams.depth > selectedPoint.depth.safe;

  useEffect(() => {
    if (deqiResult && efficacyResult && riskResult) {
      saveSnapshot();
    }
  }, [deqiResult, efficacyResult, riskResult, saveSnapshot]);

  if (!selectedPoint) {
    return (
      <div className="h-full flex flex-col bg-[#1A120B] border-l-2 border-[#8B5A2B] p-4">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Target className="w-16 h-16 text-[#8B5A2B] mx-auto mb-4 opacity-50" />
            <p className="text-[#8B5A2B] text-sm">请从左侧列表或铜人上选择穴位</p>
          </div>
        </div>
      </div>
    );
  }

  const meridian = useAppStore.getState().meridians.find((m) => m.id === selectedPoint.meridianId);

  return (
    <div className="h-full flex flex-col bg-[#1A120B] border-l-2 border-[#8B5A2B] overflow-hidden">
      <div className="p-4 border-b border-[#8B5A2B]">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-bold text-[#D4AF37]" style={{ fontFamily: 'SimSun, serif' }}>
            针刺操作
          </h2>
          <div
            className={`px-2 py-1 rounded text-xs font-bold ${
              selectedPoint.riskLevel === 'high'
                ? 'bg-[#E74C3C]/20 text-[#E74C3C] border border-[#E74C3C]'
                : selectedPoint.riskLevel === 'medium'
                ? 'bg-[#F39C12]/20 text-[#F39C12] border border-[#F39C12]'
                : 'bg-[#27AE60]/20 text-[#27AE60] border border-[#27AE60]'
            }`}
          >
            {selectedPoint.riskLevel === 'high' ? '高危' : selectedPoint.riskLevel === 'medium' ? '中危' : '低危'}
          </div>
        </div>

        <div className="bg-[#2D1F14] rounded-lg p-3 border border-[#8B5A2B]">
          <div className="flex items-center gap-3 mb-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: meridian?.color }}
            />
            <div>
              <span className="text-[#D4AF37] font-bold text-lg" style={{ fontFamily: 'SimSun, serif' }}>
                {selectedPoint.name}
              </span>
              <span className="text-[#8B5A2B] text-sm ml-2">{selectedPoint.code}</span>
            </div>
          </div>
          <div className="text-[#8B5A2B] text-xs space-y-1">
            <p>所属经络：{meridian?.name}</p>
            <p>拼音：{selectedPoint.pinyin}</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {previewRisk && previewRisk.level !== 'safe' && previewRisk.warningMessage && (
          <div
            className={`rounded-lg p-3 border-2 animate-pulse ${
              previewRisk.level === 'danger'
                ? 'bg-[#E74C3C]/15 border-[#E74C3C]'
                : 'bg-[#F39C12]/15 border-[#F39C12]'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle
                className={`w-4 h-4 ${previewRisk.level === 'danger' ? 'text-[#E74C3C]' : 'text-[#F39C12]'}`}
              />
              <span
                className={`font-bold text-sm ${
                  previewRisk.level === 'danger' ? 'text-[#E74C3C]' : 'text-[#F39C12]'
                }`}
              >
                {previewRisk.level === 'danger' ? '危险警告' : '安全提示'}
              </span>
            </div>
            <p
              className={`text-xs mb-2 ${
                previewRisk.level === 'danger' ? 'text-[#E74C3C]' : 'text-[#F39C12]'
              }`}
            >
              {previewRisk.warningMessage}
            </p>
            {previewRisk.organWarnings.length > 0 && (
              <div className="space-y-1">
                {previewRisk.organWarnings.map((w, i) => (
                  <p key={i} className="text-[#E74C3C] text-[10px]">• {w}</p>
                ))}
              </div>
            )}
            {previewRisk.dangerLayers.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {previewRisk.dangerLayers.map((l, i) => (
                  <span key={i} className="px-1.5 py-0.5 bg-[#E74C3C]/20 text-[#E74C3C] rounded text-[10px]">
                    {l}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-2 flex items-center gap-2 text-[10px] text-[#8B5A2B]">
              <span>深度比：{(previewRisk.depthRatio * 100).toFixed(0)}%</span>
              <span>安全线：{safeDepthMm.toFixed(0)}mm</span>
              <span>当前：{depthMm.toFixed(1)}mm</span>
            </div>
          </div>
        )}

        <div className="bg-[#2D1F14] rounded-lg p-3 border border-[#8B5A2B]">
          <div className="flex items-center gap-2 mb-3">
            <Gauge className="w-4 h-4 text-[#D4AF37]" />
            <span className="text-[#D4AF37] font-medium text-sm">进针深度</span>
            {depthStatus && (
              <span
                className="ml-auto px-2 py-0.5 rounded text-[10px] font-bold border"
                style={{
                  color: DEPTH_ZONES[depthStatus.depthZone]?.color,
                  borderColor: DEPTH_ZONES[depthStatus.depthZone]?.color,
                  backgroundColor: `${DEPTH_ZONES[depthStatus.depthZone]?.color}15`,
                }}
              >
                {DEPTH_ZONES[depthStatus.depthZone]?.tcmName}
              </span>
            )}
          </div>

          <div className="relative h-32 mb-3">
            <div className="absolute left-0 top-0 bottom-0 w-8 bg-[#1A120B] rounded-l-lg border border-[#8B5A2B] flex flex-col justify-between py-2">
              <span className="text-[10px] text-[#8B5A2B] text-center">{maxDepthMm.toFixed(0)}mm</span>
              <span className="text-[10px] text-[#D4AF37] text-center">{safeDepthMm.toFixed(0)}mm</span>
              <span className="text-[10px] text-[#8B5A2B] text-center">{minDepthMm.toFixed(0)}mm</span>
            </div>

            <div className="ml-10 h-full bg-[#1A120B] rounded-r-lg border border-l-0 border-[#8B5A2B] relative overflow-hidden">
              <div
                className="absolute left-0 right-0 bg-[#27AE60]/30"
                style={{
                  bottom: `${((selectedPoint.depth.safe - selectedPoint.depth.min) / (selectedPoint.depth.max - selectedPoint.depth.min)) * 100}%`,
                  height: `${((selectedPoint.depth.safe - selectedPoint.depth.min) / (selectedPoint.depth.max - selectedPoint.depth.min)) * 100}%`,
                }}
              />
              <div
                className="absolute left-0 right-0 bg-[#E74C3C]/30"
                style={{
                  bottom: `${((selectedPoint.depth.max - selectedPoint.depth.safe) / (selectedPoint.depth.max - selectedPoint.depth.min)) * 100}%`,
                  height: `${((selectedPoint.depth.max - selectedPoint.depth.safe) / (selectedPoint.depth.max - selectedPoint.depth.min)) * 100}%`,
                }}
              />

              <div
                className="absolute left-0 right-0 h-1 bg-[#D4AF37] shadow-[0_0_10px_#D4AF37]"
                style={{ bottom: `${depthPercentage}%` }}
              />

              <div
                className="absolute left-1/2 -translate-x-1/2 w-1 bg-gradient-to-t from-[#8B5A2B] to-[#B87333] shadow-[0_0_8px_#B87333]"
                style={{
                  bottom: 0,
                  height: `${depthPercentage}%`,
                }}
              >
                <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-[#D4AF37] rounded-full shadow-[0_0_10px_#D4AF37]" />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#8B5A2B]">当前深度</span>
              <span className={`font-bold ${isOverSafe ? 'text-[#E74C3C]' : isInSafeZone ? 'text-[#27AE60]' : 'text-[#D4AF37]'}`}>
                {depthMm.toFixed(1)} mm
              </span>
            </div>
            <input
              type="range"
              min={selectedPoint.depth.min}
              max={selectedPoint.depth.max}
              step={0.01}
              value={needlingParams.depth}
              onChange={(e) => setNeedlingDepth(parseFloat(e.target.value))}
              disabled={animationState.isPlaying}
              className="w-full h-2 bg-[#1A120B] rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#D4AF37] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-[0_0_10px_#D4AF37]"
            />
            <div className="flex justify-between text-[10px] text-[#8B5A2B]">
              <span>{minDepthMm.toFixed(0)}mm</span>
              <span className="text-[#27AE60]">安全 {safeDepthMm.toFixed(0)}mm</span>
              <span>{maxDepthMm.toFixed(0)}mm</span>
            </div>
          </div>
        </div>

        <div className="bg-[#2D1F14] rounded-lg p-3 border border-[#8B5A2B]">
          <div className="flex items-center gap-2 mb-3">
            <RotateCcw className="w-4 h-4 text-[#D4AF37]" />
            <span className="text-[#D4AF37] font-medium text-sm">进针角度</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative w-20 h-20">
              <div className="absolute inset-0 border-2 border-[#8B5A2B] rounded-full" />
              <div
                className="absolute left-1/2 top-1/2 w-1 h-8 bg-[#D4AF37] origin-bottom rounded-full shadow-[0_0_10px_#D4AF37]"
                style={{ transform: `translate(-50%, -100%) rotate(${needlingParams.angle - 90}deg)` }}
              />
              <div className="absolute left-1/2 top-1/2 w-3 h-3 bg-[#B87333] rounded-full -translate-x-1/2 -translate-y-1/2" />
            </div>

            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#8B5A2B]">角度</span>
                <span className="text-[#D4AF37] font-bold">{needlingParams.angle.toFixed(0)}°</span>
              </div>
              <input
                type="range"
                min={15}
                max={180}
                step={1}
                value={needlingParams.angle}
                onChange={(e) => setNeedlingAngle(parseFloat(e.target.value))}
                disabled={animationState.isPlaying}
                className="w-full h-2 bg-[#1A120B] rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#D4AF37] [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:shadow-[0_0_10px_#D4AF37]"
              />
              <div className="flex justify-between text-[10px] text-[#8B5A2B]">
                <span>15°斜刺</span>
                <span>90°直刺</span>
                <span>180°</span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#2D1F14] rounded-lg p-3 border border-[#8B5A2B]">
          <div className="flex items-center gap-2 mb-3">
            <Hand className="w-4 h-4 text-[#D4AF37]" />
            <span className="text-[#D4AF37] font-medium text-sm">行针手法</span>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-3">
            {(Object.keys(MANIPULATION_LABELS) as ManipulationMethod[]).map((method) => (
              <button
                key={method}
                onClick={() => {
                  if (manipMethod === method) {
                    setManipMethod(null);
                    setManipulation({ method, amplitude: manipAmplitude, frequency: manipFrequency, retentionTime: manipRetention });
                  } else {
                    setManipMethod(method);
                    setManipulation({ method, amplitude: manipAmplitude, frequency: manipFrequency, retentionTime: manipRetention });
                  }
                }}
                disabled={animationState.isPlaying}
                className={`p-2 rounded-lg border text-left transition-all ${
                  manipMethod === method
                    ? 'bg-[#D4AF37]/20 border-[#D4AF37]'
                    : 'bg-[#1A120B] border-[#8B5A2B]/50 hover:border-[#8B5A2B]'
                } disabled:opacity-50`}
              >
                <div className={`text-xs font-bold ${manipMethod === method ? 'text-[#D4AF37]' : 'text-[#8B5A2B]'}`}>
                  {MANIPULATION_LABELS[method].name}
                </div>
                <div className="text-[10px] text-[#8B5A2B] mt-0.5">{MANIPULATION_LABELS[method].desc}</div>
              </button>
            ))}
          </div>

          {manipMethod && (
            <div className="space-y-3 pt-2 border-t border-[#8B5A2B]/50">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-[#8B5A2B]">幅度</span>
                  <span className="text-[#D4AF37] font-bold">{manipAmplitude.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1.0}
                  step={0.1}
                  value={manipAmplitude}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setManipAmplitude(v);
                    if (manipMethod) setManipulation({ method: manipMethod, amplitude: v, frequency: manipFrequency, retentionTime: manipRetention });
                  }}
                  className="w-full h-1.5 bg-[#1A120B] rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#D4AF37] [&::-webkit-slider-thumb]:cursor-pointer"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-[#8B5A2B]">频率</span>
                  <span className="text-[#D4AF37] font-bold">{manipFrequency.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1.0}
                  step={0.1}
                  value={manipFrequency}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    setManipFrequency(v);
                    if (manipMethod) setManipulation({ method: manipMethod, amplitude: manipAmplitude, frequency: v, retentionTime: manipRetention });
                  }}
                  className="w-full h-1.5 bg-[#1A120B] rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#D4AF37] [&::-webkit-slider-thumb]:cursor-pointer"
                />
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-[#8B5A2B]">留针时间</span>
                  <span className="text-[#D4AF37] font-bold">{manipRetention}分钟</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={30}
                  step={5}
                  value={manipRetention}
                  onChange={(e) => {
                    const v = parseInt(e.target.value);
                    setManipRetention(v);
                    if (manipMethod) setManipulation({ method: manipMethod, amplitude: manipAmplitude, frequency: manipFrequency, retentionTime: v });
                  }}
                  className="w-full h-1.5 bg-[#1A120B] rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#D4AF37] [&::-webkit-slider-thumb]:cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>

        <div className="bg-[#2D1F14] rounded-lg p-3 border border-[#8B5A2B]">
          <button
            onClick={() => setShowAnatomy(!showAnatomy)}
            className="w-full flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-[#4A90A4]" />
              <span className="text-[#4A90A4] font-medium text-sm">解剖层次</span>
            </div>
            <span className="text-[#8B5A2B] text-xs">{showAnatomy ? '收起' : '展开'}</span>
          </button>

          {showAnatomy && (
            <div className="mt-3 space-y-2">
              {selectedPoint.anatomyLayers.map((layer, index) => {
                const isPenetrated = needlingParams.depth >= layer.depthTo;
                const isCurrent = needlingParams.depth >= layer.depthFrom && needlingParams.depth < layer.depthTo;

                return (
                  <div
                    key={layer.id}
                    className={`p-2 rounded border text-xs ${
                      isCurrent
                        ? 'bg-[#4A90A4]/20 border-[#4A90A4]'
                        : isPenetrated
                        ? 'bg-[#D4AF37]/10 border-[#D4AF37]/50'
                        : 'bg-[#1A120B] border-[#8B5A2B]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={isCurrent ? 'text-[#4A90A4] font-bold' : 'text-[#D4AF37]'}>
                        {layer.name}
                      </span>
                      <span className="text-[#8B5A2B]">
                        {(layer.depthFrom * 10).toFixed(0)}-{(layer.depthTo * 10).toFixed(0)}mm
                      </span>
                    </div>
                    <p className="text-[#8B5A2B] text-[10px]">{layer.description}</p>
                    {layer.sensation && (
                      <p className="text-[#F39C12] text-[10px] mt-1">感：{layer.sensation}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {selectedPoint.riskOrgans.length > 0 && (
          <div className="bg-[#E74C3C]/10 rounded-lg p-3 border border-[#E74C3C]/50">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-[#E74C3C]" />
              <span className="text-[#E74C3C] font-medium text-sm">风险提示</span>
            </div>
            <div className="text-[#E74C3C] text-xs">
              <p className="mb-1">邻近重要器官：</p>
              <div className="flex flex-wrap gap-1">
                {selectedPoint.riskOrgans.map((organ, i) => (
                  <span key={i} className="px-2 py-0.5 bg-[#E74C3C]/20 rounded text-[10px]">
                    {organ}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-[#8B5A2B] space-y-2">
        <div className="flex gap-2">
          {!animationState.isPlaying ? (
            <button
              onClick={startAnimation}
              disabled={isLoading}
              className="flex-1 py-3 bg-[#27AE60] hover:bg-[#229954] text-white rounded-lg font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Play size={18} />
              开始进针
            </button>
          ) : (
            <button
              onClick={pauseAnimation}
              className="flex-1 py-3 bg-[#E74C3C] hover:bg-[#C0392B] text-white rounded-lg font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Pause size={18} />
              暂停
            </button>
          )}
          <button
            onClick={resetAnimation}
            disabled={animationState.isPlaying}
            className="w-12 py-3 bg-[#8B5A2B] hover:bg-[#B87333] text-white rounded-lg flex items-center justify-center transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RotateCcw size={18} />
          </button>
        </div>

        {animationState.currentTime > 0 && !animationState.isPlaying && (
          <div className="text-center text-xs text-[#8B5A2B]">
            进针进度：{(animationState.propagationProgress * 100).toFixed(0)}%
          </div>
        )}
      </div>
    </div>
  );
}
