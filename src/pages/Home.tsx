import { useEffect, useState } from 'react';
import { BronzeFigureCanvas } from '../components/BronzeFigureCanvas.js';
import { PointListPanel } from '../components/PointListPanel.js';
import { NeedlingControlPanel } from '../components/NeedlingControlPanel.js';
import { ResultPanel } from '../components/ResultPanel.js';
import { SnapshotList } from '../components/SnapshotList.js';
import { useAppStore } from '../store/useAppStore.js';
import { BookOpen, Info, X } from 'lucide-react';

export default function Home() {
  const { error, loadSnapshots } = useAppStore();
  const [showHelp, setShowHelp] = useState(true);

  useEffect(() => {
    loadSnapshots();
  }, [loadSnapshots]);

  return (
    <div className="h-screen w-screen bg-[#0F0A07] overflow-hidden flex flex-col">
      <header className="h-14 bg-gradient-to-r from-[#2D1F14] via-[#1A120B] to-[#2D1F14] border-b-2 border-[#8B5A2B] flex items-center justify-between px-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-[#D4AF37] to-[#B87333] rounded-full flex items-center justify-center shadow-[0_0_10px_#D4AF37]/50">
            <span className="text-[#1A120B] font-bold text-sm" style={{ fontFamily: 'SimSun, serif' }}>
              针
            </span>
          </div>
          <div>
            <h1
              className="text-[#D4AF37] font-bold text-lg tracking-wider"
              style={{ fontFamily: 'SimSun, serif', textShadow: '0 0 10px rgba(212, 175, 55, 0.5)' }}
            >
              古代针灸铜人教学模拟系统
            </h1>
            <p className="text-[#8B5A2B] text-xs">Ancient Bronze Figure Acupuncture Simulator</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHelp(true)}
            className="px-3 py-1.5 bg-[#2D1F14] hover:bg-[#3D2B1A] text-[#D4AF37] rounded-lg flex items-center gap-1.5 text-sm transition-colors border border-[#8B5A2B]"
          >
            <BookOpen size={16} />
            使用说明
          </button>
        </div>
      </header>

      {error && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-[#E74C3C]/90 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg">
          <span className="text-sm">{error}</span>
          <button
            onClick={() => useAppStore.getState().error = null}
            className="hover:text-white/80"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="flex-1 flex overflow-hidden">
        <aside className="w-64 flex-shrink-0">
          <PointListPanel />
        </aside>

        <main className="flex-1 relative p-4">
          <BronzeFigureCanvas />
          <ResultPanel />
        </main>

        <aside className="w-80 flex-shrink-0">
          <NeedlingControlPanel />
        </aside>
      </div>

      <SnapshotList />

      {showHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-[#1A120B] rounded-lg border-2 border-[#D4AF37] shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-[#8B5A2B] bg-gradient-to-r from-[#2D1F14] to-[#1A120B] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Info className="w-5 h-5 text-[#D4AF37]" />
                <h2 className="text-lg font-bold text-[#D4AF37]" style={{ fontFamily: 'SimSun, serif' }}>
                  使用说明
                </h2>
              </div>
              <button
                onClick={() => setShowHelp(false)}
                className="w-8 h-8 rounded-full hover:bg-[#8B5A2B]/30 flex items-center justify-center text-[#8B5A2B] hover:text-[#D4AF37] transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              <div className="space-y-3">
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#4A90A4]/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-[#4A90A4] font-bold text-sm">1</span>
                  </div>
                  <div>
                    <h3 className="text-[#D4AF37] font-medium text-sm mb-1">选择穴位</h3>
                    <p className="text-[#8B5A2B] text-xs">
                      从左侧经络穴位列表中点击穴位，或直接在铜人上点击穴位点进行选择。可通过搜索框快速查找穴位。
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#4A90A4]/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-[#4A90A4] font-bold text-sm">2</span>
                  </div>
                  <div>
                    <h3 className="text-[#D4AF37] font-medium text-sm mb-1">调整参数</h3>
                    <p className="text-[#8B5A2B] text-xs">
                      在右侧控制面板中调整进针深度和角度。绿色区域为安全深度，红色区域为危险深度，请谨慎操作。
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#4A90A4]/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-[#4A90A4] font-bold text-sm">3</span>
                  </div>
                  <div>
                    <h3 className="text-[#D4AF37] font-medium text-sm mb-1">开始进针</h3>
                    <p className="text-[#8B5A2B] text-xs">
                      点击"开始进针"按钮，观看进针动画和经络传感效果。动画过程中可随时暂停。
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#4A90A4]/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-[#4A90A4] font-bold text-sm">4</span>
                  </div>
                  <div>
                    <h3 className="text-[#D4AF37] font-medium text-sm mb-1">查看评估</h3>
                    <p className="text-[#8B5A2B] text-xs">
                      进针完成后，系统将自动计算并显示得气状态、疗效评分和风险评估结果。
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#4A90A4]/20 flex items-center justify-center flex-shrink-0">
                    <span className="text-[#4A90A4] font-bold text-sm">5</span>
                  </div>
                  <div>
                    <h3 className="text-[#D4AF37] font-medium text-sm mb-1">历史记录</h3>
                    <p className="text-[#8B5A2B] text-xs">
                      点击左下角"历史记录"按钮可查看所有针刺操作记录，包括参数和评估结果。
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-[#2D1F14] rounded-lg p-3 border border-[#8B5A2B]">
                <h3 className="text-[#D4AF37] font-medium text-sm mb-2">操作技巧</h3>
                <ul className="space-y-1 text-[#8B5A2B] text-xs">
                  <li>• 鼠标滚轮可缩放铜人视图</li>
                  <li>• 按住Ctrl键或鼠标中键可拖拽平移视图</li>
                  <li>• 右上角按钮可切换经络、穴位、标签的显示</li>
                  <li>• 点击经络名称可筛选显示该经络的穴位</li>
                  <li>• 悬停在穴位上可查看详细信息</li>
                </ul>
              </div>

              <div className="bg-[#E74C3C]/10 rounded-lg p-3 border border-[#E74C3C]/30">
                <h3 className="text-[#E74C3C] font-medium text-sm mb-1">注意事项</h3>
                <p className="text-[#E74C3C]/80 text-xs">
                  本系统仅供教学演示使用，实际针灸操作请由专业医师进行。针刺有风险，操作需谨慎。
                </p>
              </div>
            </div>

            <div className="p-4 border-t border-[#8B5A2B] bg-[#2D1F14]/50">
              <button
                onClick={() => setShowHelp(false)}
                className="w-full py-2.5 bg-gradient-to-r from-[#D4AF37] to-[#B87333] hover:from-[#FFD700] hover:to-[#D4AF37] text-[#1A120B] rounded-lg font-bold transition-all shadow-[0_0_15px_#D4AF37]/30"
              >
                开始学习
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
