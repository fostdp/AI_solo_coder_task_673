import { useState, useEffect } from 'react';
import { History, Trash2, Clock, MapPin, Gauge, RotateCcw, X, ChevronRight, Activity, Zap, Heart, AlertTriangle, Ruler, Layers } from 'lucide-react';
import { useAppStore } from '../store/useAppStore.js';
import { NeedlingSnapshot, DEPTH_ZONES } from '../../shared/types.js';

export function SnapshotList() {
  const { snapshots, loadSnapshots, deleteSnapshot, setSelectedPoint, points, isLoading } = useAppStore();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedSnapshot, setSelectedSnapshot] = useState<NeedlingSnapshot | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadSnapshots();
    }
  }, [isOpen, loadSnapshots]);

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleLoadSnapshot = (snapshot: NeedlingSnapshot) => {
    const point = points.find((p) => p.id === snapshot.pointId);
    if (point) {
      setSelectedPoint(point);
    }
    setSelectedSnapshot(snapshot);
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm('确定要删除这条记录吗？')) {
      await deleteSnapshot(id);
    }
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'excellent': return 'text-[#27AE60]';
      case 'good': return 'text-[#4A90A4]';
      case 'fair': return 'text-[#F39C12]';
      case 'poor': return 'text-[#E74C3C]';
      default: return 'text-[#8B5A2B]';
    }
  };

  const getLevelText = (level: string) => {
    switch (level) {
      case 'excellent': return '优';
      case 'good': return '良';
      case 'fair': return '中';
      case 'poor': return '差';
      default: return '-';
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 left-4 z-40 px-4 py-2 bg-[#8B5A2B] hover:bg-[#B87333] text-white rounded-lg flex items-center gap-2 transition-all border border-[#D4AF37] shadow-lg"
      >
        <History size={18} />
        <span className="text-sm font-medium">历史记录</span>
        {snapshots.length > 0 && (
          <span className="px-2 py-0.5 bg-[#D4AF37] text-[#1A120B] rounded-full text-xs font-bold">
            {snapshots.length}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-4xl h-[80vh] bg-[#1A120B] rounded-lg border-2 border-[#D4AF37] shadow-2xl flex flex-col overflow-hidden">
            <div className="p-4 border-b border-[#8B5A2B] bg-gradient-to-r from-[#2D1F14] to-[#1A120B] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-[#D4AF37]" />
                <h2 className="text-lg font-bold text-[#D4AF37]" style={{ fontFamily: 'SimSun, serif' }}>
                  针刺历史记录
                </h2>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-[#8B5A2B]/30 flex items-center justify-center text-[#8B5A2B] hover:text-[#D4AF37] transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 flex overflow-hidden">
              <div className="w-1/2 border-r border-[#8B5A2B] overflow-y-auto">
                {isLoading && snapshots.length === 0 ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <div className="w-8 h-8 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                      <p className="text-[#8B5A2B] text-sm">加载中...</p>
                    </div>
                  </div>
                ) : snapshots.length === 0 ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <Activity className="w-12 h-12 text-[#8B5A2B] mx-auto mb-3 opacity-50" />
                      <p className="text-[#8B5A2B] text-sm">暂无针刺记录</p>
                      <p className="text-[#8B5A2B] text-xs mt-1">完成一次针刺操作后记录将显示在这里</p>
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-[#8B5A2B]/30">
                    {snapshots.map((snapshot) => (
                      <div
                        key={snapshot.id}
                        className={`p-3 cursor-pointer transition-colors hover:bg-[#2D1F14] ${
                          selectedSnapshot?.id === snapshot.id ? 'bg-[#2D1F14] border-l-2 border-[#D4AF37]' : ''
                        }`}
                        onClick={() => handleLoadSnapshot(snapshot)}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-[#4A90A4]" />
                            <span className="text-[#D4AF37] font-bold" style={{ fontFamily: 'SimSun, serif' }}>
                              {snapshot.pointName}
                            </span>
                          </div>
                          <span className={`text-xs font-bold ${getLevelColor(snapshot.efficacyResult.level)}`}>
                            {getLevelText(snapshot.efficacyResult.level)}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs text-[#8B5A2B] mb-2">
                          <div className="flex items-center gap-1">
                            <Gauge className="w-3 h-3" />
                            <span>深度 {(snapshot.depth * 10).toFixed(1)}mm</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <RotateCcw className="w-3 h-3" />
                            <span>角度 {snapshot.angle.toFixed(0)}°</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1 text-[10px] text-[#8B5A2B]">
                            <Clock className="w-3 h-3" />
                            {formatTime(snapshot.timestamp)}
                          </div>
                          <button
                            onClick={(e) => handleDelete(e, snapshot.id)}
                            className="p-1 rounded hover:bg-[#E74C3C]/20 text-[#8B5A2B] hover:text-[#E74C3C] transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="w-1/2 overflow-y-auto p-4">
                {selectedSnapshot ? (
                  <div className="space-y-4">
                    <div className="bg-[#2D1F14] rounded-lg p-3 border border-[#8B5A2B]">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-[#D4AF37] font-bold" style={{ fontFamily: 'SimSun, serif' }}>
                          {selectedSnapshot.pointName}
                        </h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          selectedSnapshot.efficacyResult.level === 'excellent'
                            ? 'bg-[#27AE60]/20 text-[#27AE60]'
                            : selectedSnapshot.efficacyResult.level === 'good'
                            ? 'bg-[#4A90A4]/20 text-[#4A90A4]'
                            : selectedSnapshot.efficacyResult.level === 'fair'
                            ? 'bg-[#F39C12]/20 text-[#F39C12]'
                            : 'bg-[#E74C3C]/20 text-[#E74C3C]'
                        }`}>
                          {getLevelText(selectedSnapshot.efficacyResult.level)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <Gauge className="w-4 h-4 text-[#8B5A2B]" />
                          <div>
                            <span className="text-[#8B5A2B]">深度</span>
                            <span className="text-[#D4AF37] ml-1">{(selectedSnapshot.depth * 10).toFixed(1)}mm</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <RotateCcw className="w-4 h-4 text-[#8B5A2B]" />
                          <div>
                            <span className="text-[#8B5A2B]">角度</span>
                            <span className="text-[#D4AF37] ml-1">{selectedSnapshot.angle.toFixed(0)}°</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#2D1F14] rounded-lg p-3 border border-[#4A90A4]/30">
                      <div className="flex items-center gap-2 mb-2">
                        <Zap className="w-4 h-4 text-[#4A90A4]" />
                        <span className="text-[#4A90A4] font-medium text-sm">得气</span>
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-[#8B5A2B]">状态</span>
                          <span className={selectedSnapshot.deqiResult.achieved ? 'text-[#27AE60]' : 'text-[#E74C3C]'}>
                            {selectedSnapshot.deqiResult.achieved ? '得气' : '未得气'}
                          </span>
                        </div>
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[#8B5A2B]">强度</span>
                            <span className="text-[#D4AF37]">{(selectedSnapshot.deqiResult.intensity * 100).toFixed(0)}%</span>
                          </div>
                          <div className="h-1.5 bg-[#1A120B] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#4A90A4] rounded-full"
                              style={{ width: `${selectedSnapshot.deqiResult.intensity * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#2D1F14] rounded-lg p-3 border border-[#27AE60]/30">
                      <div className="flex items-center gap-2 mb-2">
                        <Heart className="w-4 h-4 text-[#27AE60]" />
                        <span className="text-[#27AE60] font-medium text-sm">疗效</span>
                      </div>
                      <div className="space-y-2 text-xs">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[#8B5A2B]">评分</span>
                            <span className="text-[#D4AF37] font-bold">{selectedSnapshot.efficacyResult.score.toFixed(0)}分</span>
                          </div>
                          <div className="h-2 bg-[#1A120B] rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                selectedSnapshot.efficacyResult.level === 'excellent'
                                  ? 'bg-[#27AE60]'
                                  : selectedSnapshot.efficacyResult.level === 'good'
                                  ? 'bg-[#4A90A4]'
                                  : selectedSnapshot.efficacyResult.level === 'fair'
                                  ? 'bg-[#F39C12]'
                                  : 'bg-[#E74C3C]'
                              }`}
                              style={{ width: `${selectedSnapshot.efficacyResult.score}%` }}
                            />
                          </div>
                        </div>
                        {selectedSnapshot.efficacyResult.indications.length > 0 && (
                          <div>
                            <span className="text-[#8B5A2B]">主治</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {selectedSnapshot.efficacyResult.indications.map((ind, i) => (
                                <span key={i} className="px-2 py-0.5 bg-[#27AE60]/20 text-[#27AE60] rounded text-[10px]">
                                  {ind}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="bg-[#2D1F14] rounded-lg p-3 border border-[#F39C12]/30">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="w-4 h-4 text-[#F39C12]" />
                        <span className="text-[#F39C12] font-medium text-sm">风险</span>
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-[#8B5A2B]">等级</span>
                          <span className={`font-bold ${
                            selectedSnapshot.riskResult.level === 'safe'
                              ? 'text-[#27AE60]'
                              : selectedSnapshot.riskResult.level === 'caution'
                              ? 'text-[#F39C12]'
                              : 'text-[#E74C3C]'
                          }`}>
                            {selectedSnapshot.riskResult.level === 'safe' ? '安全' : selectedSnapshot.riskResult.level === 'caution' ? '谨慎' : '危险'}
                          </span>
                        </div>
                        {selectedSnapshot.riskResult.safetyTips.length > 0 && (
                          <ul className="space-y-1">
                            {selectedSnapshot.riskResult.safetyTips.map((tip, i) => (
                              <li key={i} className="text-[#8B5A2B] flex items-start gap-1">
                                <ChevronRight className="w-3 h-3 text-[#D4AF37] mt-0.5 flex-shrink-0" />
                                {tip}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    {selectedSnapshot.depthRecord && (
                      <div className="bg-[#2D1F14] rounded-lg p-3 border border-[#4A90A4]/30">
                        <div className="flex items-center gap-2 mb-2">
                          <Ruler className="w-4 h-4 text-[#4A90A4]" />
                          <span className="text-[#4A90A4] font-medium text-sm">深度记录</span>
                        </div>
                        <div className="space-y-2 text-xs">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="text-[#8B5A2B]">目标深度</span>
                              <span className="text-[#D4AF37] ml-1">{(selectedSnapshot.depthRecord.targetDepth * 10).toFixed(1)}mm</span>
                            </div>
                            <div>
                              <span className="text-[#8B5A2B]">安全线</span>
                              <span className="text-[#27AE60] ml-1">{(selectedSnapshot.depthRecord.safeDepth * 10).toFixed(1)}mm</span>
                            </div>
                            <div>
                              <span className="text-[#8B5A2B]">最大深度</span>
                              <span className="text-[#D4AF37] ml-1">{(selectedSnapshot.depthRecord.maxDepthReached * 10).toFixed(1)}mm</span>
                            </div>
                            <div>
                              <span className="text-[#8B5A2B]">平均深度</span>
                              <span className="text-[#D4AF37] ml-1">{(selectedSnapshot.depthRecord.averageDepth * 10).toFixed(1)}mm</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[#8B5A2B]">深度分区</span>
                            <span
                              className="px-2 py-0.5 rounded text-[10px] font-bold border"
                              style={{
                                color: DEPTH_ZONES[selectedSnapshot.depthRecord.depthZone as keyof typeof DEPTH_ZONES]?.color,
                                borderColor: DEPTH_ZONES[selectedSnapshot.depthRecord.depthZone as keyof typeof DEPTH_ZONES]?.color,
                              }}
                            >
                              {DEPTH_ZONES[selectedSnapshot.depthRecord.depthZone as keyof typeof DEPTH_ZONES]?.tcmName || selectedSnapshot.depthRecord.depthZone}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <span className="text-[#8B5A2B]">深度比(目标)</span>
                              <span className="text-[#D4AF37] ml-1">{(selectedSnapshot.depthRecord.depthRatioAtTarget * 100).toFixed(0)}%</span>
                            </div>
                            <div>
                              <span className="text-[#8B5A2B]">深度比(最大)</span>
                              <span className="text-[#D4AF37] ml-1">{(selectedSnapshot.depthRecord.depthRatioAtMax * 100).toFixed(0)}%</span>
                            </div>
                          </div>

                          {selectedSnapshot.depthRecord.manipulationMethod && (
                            <div className="flex items-center gap-2">
                              <span className="text-[#8B5A2B]">手法</span>
                              <span className="text-[#D4AF37]">{selectedSnapshot.depthRecord.manipulationMethod}</span>
                              {selectedSnapshot.depthRecord.manipulationAmplitude != null && (
                                <span className="text-[#8B5A2B]">幅度{selectedSnapshot.depthRecord.manipulationAmplitude.toFixed(1)}</span>
                              )}
                            </div>
                          )}

                          {selectedSnapshot.depthRecord.retentionTime > 0 && (
                            <div className="flex items-center gap-2">
                              <span className="text-[#8B5A2B]">留针时间</span>
                              <span className="text-[#D4AF37]">{selectedSnapshot.depthRecord.retentionTime}分钟</span>
                            </div>
                          )}

                          {selectedSnapshot.depthRecord.penetratedLayersAtTarget.length > 0 && (
                            <div>
                              <div className="flex items-center gap-1 text-[#8B5A2B] mb-1">
                                <Layers className="w-3 h-3" />
                                <span>穿透层次</span>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {selectedSnapshot.depthRecord.penetratedLayersAtTarget.map((l, i) => (
                                  <span key={i} className="px-1.5 py-0.5 bg-[#4A90A4]/20 text-[#4A90A4] rounded text-[10px]">
                                    {l}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="text-[10px] text-[#8B5A2B] text-center">
                      <Clock className="w-3 h-3 inline mr-1" />
                      {new Date(selectedSnapshot.timestamp).toLocaleString('zh-CN')}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <History className="w-12 h-12 text-[#8B5A2B] mx-auto mb-3 opacity-50" />
                      <p className="text-[#8B5A2B] text-sm">选择一条记录查看详情</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
