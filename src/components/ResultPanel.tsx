import { useState } from 'react';
import {
  Zap,
  Heart,
  AlertTriangle,
  CheckCircle,
  XCircle,
  TrendingUp,
  Info,
  ChevronDown,
  ChevronUp,
  Activity,
  Waves,
  Target,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore.js';

export function ResultPanel() {
  const { deqiResult, efficacyResult, riskResult, selectedPoint, isLoading, animationState } = useAppStore();
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['deqi', 'efficacy', 'risk']));

  const toggleSection = (section: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(section)) {
      newExpanded.delete(section);
    } else {
      newExpanded.add(section);
    }
    setExpandedSections(newExpanded);
  };

  if (!selectedPoint) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-[#1A120B]/95 px-6 py-3 rounded-lg border border-[#D4AF37] flex items-center gap-3">
        <div className="w-5 h-5 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin" />
        <span className="text-[#D4AF37] text-sm">计算中...</span>
      </div>
    );
  }

  if (!deqiResult && !efficacyResult && !riskResult) {
    if (animationState.isPlaying || animationState.currentTime > 0) {
      return (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-[#1A120B]/95 px-6 py-3 rounded-lg border border-[#4A90A4] flex items-center gap-3">
          <Activity className="w-5 h-5 text-[#4A90A4] animate-pulse" />
          <span className="text-[#4A90A4] text-sm">
            进针中... 深度 {(animationState.currentDepth * 10).toFixed(1)}mm | 得气强度 {(animationState.deqiIntensity * 100).toFixed(0)}%
          </span>
        </div>
      );
    }
    return null;
  }

  return (
    <div className="absolute bottom-20 left-4 right-4 md:left-auto md:right-4 md:w-96 max-h-[60vh] bg-[#1A120B]/98 rounded-lg border-2 border-[#D4AF37] shadow-2xl overflow-hidden backdrop-blur-sm">
      <div className="p-3 border-b border-[#8B5A2B] bg-gradient-to-r from-[#2D1F14] to-[#1A120B]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#D4AF37]" />
            <h3 className="text-[#D4AF37] font-bold" style={{ fontFamily: 'SimSun, serif' }}>
              针刺评估报告
            </h3>
          </div>
          {efficacyResult && (
            <div
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                efficacyResult.level === 'excellent'
                  ? 'bg-[#27AE60]/20 text-[#27AE60] border border-[#27AE60]'
                  : efficacyResult.level === 'good'
                  ? 'bg-[#4A90A4]/20 text-[#4A90A4] border border-[#4A90A4]'
                  : efficacyResult.level === 'fair'
                  ? 'bg-[#F39C12]/20 text-[#F39C12] border border-[#F39C12]'
                  : 'bg-[#E74C3C]/20 text-[#E74C3C] border border-[#E74C3C]'
              }`}
            >
              {efficacyResult.level === 'excellent' ? '优' : efficacyResult.level === 'good' ? '良' : efficacyResult.level === 'fair' ? '中' : '差'}
            </div>
          )}
        </div>
      </div>

      <div className="overflow-y-auto max-h-[calc(60vh-60px)]">
        {deqiResult && (
          <div className="border-b border-[#8B5A2B]/50">
            <button
              onClick={() => toggleSection('deqi')}
              className="w-full p-3 flex items-center justify-between hover:bg-[#2D1F14]/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#4A90A4]/20 flex items-center justify-center">
                  <Zap className="w-4 h-4 text-[#4A90A4]" />
                </div>
                <div className="text-left">
                  <div className="text-[#D4AF37] font-medium text-sm" style={{ fontFamily: 'SimSun, serif' }}>
                    得气状态
                  </div>
                  <div className="text-[#8B5A2B] text-xs">
                    {deqiResult.achieved ? (
                      <span className="text-[#27AE60] flex items-center gap-1">
                        <CheckCircle size={12} /> 得气
                      </span>
                    ) : (
                      <span className="text-[#E74C3C] flex items-center gap-1">
                        <XCircle size={12} /> 未得气
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {expandedSections.has('deqi') ? (
                <ChevronUp className="w-4 h-4 text-[#8B5A2B]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#8B5A2B]" />
              )}
            </button>

            {expandedSections.has('deqi') && (
              <div className="px-3 pb-3 space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-[#8B5A2B]">得气强度</span>
                    <span className="text-[#D4AF37] font-bold">{(deqiResult.intensity * 100).toFixed(0)}%</span>
                  </div>
                  <div className="h-2 bg-[#2D1F14] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#4A90A4] to-[#00FFFF] rounded-full transition-all duration-500"
                      style={{ width: `${deqiResult.intensity * 100}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <SensationBar label="酸" value={deqiResult.sensations.soreness} color="#4A90A4" />
                  <SensationBar label="麻" value={deqiResult.sensations.numbness} color="#9B59B6" />
                  <SensationBar label="胀" value={deqiResult.sensations.distension} color="#D4AF37" />
                  <SensationBar label="痛" value={deqiResult.sensations.pain} color="#E74C3C" />
                </div>

                {deqiResult.propagation.distance > 0 && (
                  <div className="bg-[#2D1F14] rounded-lg p-2 border border-[#4A90A4]/30">
                    <div className="flex items-center gap-2 text-xs mb-1">
                      <Waves className="w-3 h-3 text-[#4A90A4]" />
                      <span className="text-[#4A90A4] font-medium">传感</span>
                    </div>
                    <div className="text-[#8B5A2B] text-xs space-y-1">
                      <p>距离：{deqiResult.propagation.distance.toFixed(1)}cm</p>
                      <p>方向：{deqiResult.propagation.direction}</p>
                      <p>速度：{deqiResult.propagation.speed.toFixed(1)}cm/s</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {efficacyResult && (
          <div className="border-b border-[#8B5A2B]/50">
            <button
              onClick={() => toggleSection('efficacy')}
              className="w-full p-3 flex items-center justify-between hover:bg-[#2D1F14]/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#27AE60]/20 flex items-center justify-center">
                  <Heart className="w-4 h-4 text-[#27AE60]" />
                </div>
                <div className="text-left">
                  <div className="text-[#D4AF37] font-medium text-sm" style={{ fontFamily: 'SimSun, serif' }}>
                    疗效评估
                  </div>
                  <div className="text-[#8B5A2B] text-xs">
                    评分 {efficacyResult.score.toFixed(0)} 分
                  </div>
                </div>
              </div>
              {expandedSections.has('efficacy') ? (
                <ChevronUp className="w-4 h-4 text-[#8B5A2B]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#8B5A2B]" />
              )}
            </button>

            {expandedSections.has('efficacy') && (
              <div className="px-3 pb-3 space-y-3">
                <div className="relative h-6 bg-[#2D1F14] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      efficacyResult.level === 'excellent'
                        ? 'bg-gradient-to-r from-[#27AE60] to-[#58D68D]'
                        : efficacyResult.level === 'good'
                        ? 'bg-gradient-to-r from-[#4A90A4] to-[#00FFFF]'
                        : efficacyResult.level === 'fair'
                        ? 'bg-gradient-to-r from-[#F39C12] to-[#F1C40F]'
                        : 'bg-gradient-to-r from-[#E74C3C] to-[#FF6B6B]'
                    }`}
                    style={{ width: `${efficacyResult.score}%` }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-white text-xs font-bold drop-shadow-lg">
                      {efficacyResult.score.toFixed(0)} / 100
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-[#8B5A2B]">证候匹配度</span>
                    <span className="text-[#D4AF37] font-bold">{(efficacyResult.syndromeMatch * 100).toFixed(0)}%</span>
                  </div>
                  <div className="h-2 bg-[#2D1F14] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#D4AF37] to-[#FFD700] rounded-full"
                      style={{ width: `${efficacyResult.syndromeMatch * 100}%` }}
                    />
                  </div>
                </div>

                {efficacyResult.indications.length > 0 && (
                  <div>
                    <div className="flex items-center gap-1 text-xs text-[#8B5A2B] mb-2">
                      <Target className="w-3 h-3" />
                      <span>主治病症</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {efficacyResult.indications.map((indication, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 bg-[#27AE60]/20 text-[#27AE60] rounded text-xs border border-[#27AE60]/30"
                        >
                          {indication}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {efficacyResult.suggestions.length > 0 && (
                  <div>
                    <div className="flex items-center gap-1 text-xs text-[#8B5A2B] mb-2">
                      <Info className="w-3 h-3" />
                      <span>建议</span>
                    </div>
                    <ul className="space-y-1">
                      {efficacyResult.suggestions.map((suggestion, i) => (
                        <li key={i} className="text-[#8B5A2B] text-xs flex items-start gap-2">
                          <TrendingUp className="w-3 h-3 text-[#27AE60] mt-0.5 flex-shrink-0" />
                          <span>{suggestion}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {riskResult && (
          <div>
            <button
              onClick={() => toggleSection('risk')}
              className="w-full p-3 flex items-center justify-between hover:bg-[#2D1F14]/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    riskResult.level === 'safe'
                      ? 'bg-[#27AE60]/20'
                      : riskResult.level === 'caution'
                      ? 'bg-[#F39C12]/20'
                      : 'bg-[#E74C3C]/20'
                  }`}
                >
                  <AlertTriangle
                    className={`w-4 h-4 ${
                      riskResult.level === 'safe'
                        ? 'text-[#27AE60]'
                        : riskResult.level === 'caution'
                        ? 'text-[#F39C12]'
                        : 'text-[#E74C3C]'
                    }`}
                  />
                </div>
                <div className="text-left">
                  <div className="text-[#D4AF37] font-medium text-sm" style={{ fontFamily: 'SimSun, serif' }}>
                    风险评估
                  </div>
                  <div className="text-xs">
                    {riskResult.level === 'safe' ? (
                      <span className="text-[#27AE60]">安全</span>
                    ) : riskResult.level === 'caution' ? (
                      <span className="text-[#F39C12]">谨慎</span>
                    ) : (
                      <span className="text-[#E74C3C]">危险</span>
                    )}
                  </div>
                </div>
              </div>
              {expandedSections.has('risk') ? (
                <ChevronUp className="w-4 h-4 text-[#8B5A2B]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#8B5A2B]" />
              )}
            </button>

            {expandedSections.has('risk') && (
              <div className="px-3 pb-3 space-y-3">
                {riskResult.risks.length > 0 && (
                  <div className="space-y-2">
                    {riskResult.risks.map((risk, i) => (
                      <div
                        key={i}
                        className={`p-2 rounded-lg border text-xs ${
                          risk.severity === 'high'
                            ? 'bg-[#E74C3C]/10 border-[#E74C3C]/50'
                            : risk.severity === 'medium'
                            ? 'bg-[#F39C12]/10 border-[#F39C12]/50'
                            : 'bg-[#27AE60]/10 border-[#27AE60]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span
                            className={`font-bold ${
                              risk.severity === 'high'
                                ? 'text-[#E74C3C]'
                                : risk.severity === 'medium'
                                ? 'text-[#F39C12]'
                                : 'text-[#27AE60]'
                            }`}
                          >
                            {risk.type}
                          </span>
                          <span className="text-[#8B5A2B]">{(risk.probability * 100).toFixed(0)}%</span>
                        </div>
                        <p className="text-[#8B5A2B]">{risk.description}</p>
                      </div>
                    ))}
                  </div>
                )}

                {riskResult.penetratedLayers.length > 0 && (
                  <div>
                    <div className="text-xs text-[#8B5A2B] mb-2">已穿透层次</div>
                    <div className="flex flex-wrap gap-1">
                      {riskResult.penetratedLayers.map((layer, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 bg-[#D4AF37]/20 text-[#D4AF37] rounded text-xs border border-[#D4AF37]/30"
                        >
                          {layer}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {riskResult.nearOrgans.length > 0 && (
                  <div>
                    <div className="text-xs text-[#8B5A2B] mb-2">邻近器官</div>
                    <div className="flex flex-wrap gap-1">
                      {riskResult.nearOrgans.map((organ, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 bg-[#E74C3C]/20 text-[#E74C3C] rounded text-xs border border-[#E74C3C]/30"
                        >
                          {organ}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {riskResult.safetyTips.length > 0 && (
                  <div className="bg-[#2D1F14] rounded-lg p-2 border border-[#8B5A2B]/50">
                    <div className="flex items-center gap-1 text-xs text-[#D4AF37] mb-2">
                      <Info className="w-3 h-3" />
                      <span>安全提示</span>
                    </div>
                    <ul className="space-y-1">
                      {riskResult.safetyTips.map((tip, i) => (
                        <li key={i} className="text-[#8B5A2B] text-xs flex items-start gap-2">
                          <CheckCircle className="w-3 h-3 text-[#27AE60] mt-0.5 flex-shrink-0" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function SensationBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="bg-[#2D1F14] rounded-lg p-2">
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-[#8B5A2B]">{label}</span>
        <span style={{ color }} className="font-bold">
          {(value * 100).toFixed(0)}%
        </span>
      </div>
      <div className="h-1.5 bg-[#1A120B] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${value * 100}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
