import { useState, useMemo } from 'react';
import { Search, ChevronDown, ChevronRight, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore.js';
import { AcupuncturePoint, Meridian } from '../../shared/types.js';

export function PointListPanel() {
  const {
    meridians,
    points,
    selectedPoint,
    selectedMeridianId,
    setSelectedMeridianId,
    setSelectedPoint,
    searchQuery,
    searchResults,
    setSearchQuery,
    searchPoints,
  } = useAppStore();

  const [expandedMeridians, setExpandedMeridians] = useState<Set<string>>(new Set(meridians.map((m) => m.id)));

  const pointsByMeridian = useMemo(() => {
    const map: Record<string, AcupuncturePoint[]> = {};
    points.forEach((p) => {
      if (!map[p.meridianId]) map[p.meridianId] = [];
      map[p.meridianId].push(p);
    });
    return map;
  }, [points]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    if (value.trim()) {
      searchPoints(value);
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
  };

  const toggleMeridian = (meridianId: string) => {
    const newExpanded = new Set(expandedMeridians);
    if (newExpanded.has(meridianId)) {
      newExpanded.delete(meridianId);
    } else {
      newExpanded.add(meridianId);
    }
    setExpandedMeridians(newExpanded);
  };

  const handleMeridianClick = (meridian: Meridian) => {
    if (selectedMeridianId === meridian.id) {
      setSelectedMeridianId(null);
    } else {
      setSelectedMeridianId(meridian.id);
      if (!expandedMeridians.has(meridian.id)) {
        setExpandedMeridians(new Set([...expandedMeridians, meridian.id]));
      }
    }
  };

  const displayPoints = searchQuery.trim() ? searchResults : points;

  return (
    <div className="h-full flex flex-col bg-[#1A120B] border-r-2 border-[#8B5A2B]">
      <div className="p-4 border-b border-[#8B5A2B]">
        <h2 className="text-lg font-bold text-[#D4AF37] mb-3" style={{ fontFamily: 'SimSun, serif' }}>
          经络穴位
        </h2>

        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8B5A2B]" size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearch}
            placeholder="搜索穴位名称..."
            className="w-full pl-10 pr-10 py-2 bg-[#2D1F14] border border-[#8B5A2B] rounded-lg text-[#D4AF37] placeholder-[#8B5A2B] focus:outline-none focus:border-[#D4AF37] text-sm"
          />
          {searchQuery && (
            <button
              onClick={clearSearch}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8B5A2B] hover:text-[#D4AF37]"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {selectedMeridianId && (
          <button
            onClick={() => setSelectedMeridianId(null)}
            className="w-full text-xs text-[#4A90A4] hover:text-[#00FFFF] text-left mb-2"
          >
            × 清除经络筛选
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {searchQuery.trim() ? (
          <div className="p-2">
            {displayPoints.length > 0 ? (
              <div className="space-y-1">
                {displayPoints.map((point) => (
                  <PointItem
                    key={point.id}
                    point={point}
                    meridians={meridians}
                    isSelected={selectedPoint?.id === point.id}
                    onClick={() => setSelectedPoint(point)}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center text-[#8B5A2B] py-8 text-sm">
                未找到匹配的穴位
              </div>
            )}
          </div>
        ) : (
          <div className="p-2">
            {meridians.map((meridian) => (
              <div key={meridian.id} className="mb-1">
                <button
                  onClick={() => handleMeridianClick(meridian)}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors text-left ${
                    selectedMeridianId === meridian.id
                      ? 'bg-[#D4AF37]/20 border border-[#D4AF37]'
                      : 'hover:bg-[#2D1F14]'
                  }`}
                >
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleMeridian(meridian.id);
                    }}
                    className="text-[#8B5A2B] cursor-pointer hover:text-[#D4AF37] transition-colors"
                  >
                    {expandedMeridians.has(meridian.id) ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronRight size={16} />
                    )}
                  </div>
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: meridian.color }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-[#D4AF37] font-medium text-sm truncate" style={{ fontFamily: 'SimSun, serif' }}>
                      {meridian.name}
                    </div>
                    <div className="text-[#8B5A2B] text-xs">
                      {meridian.code} · {(pointsByMeridian[meridian.id]?.length || 0)}穴
                    </div>
                  </div>
                </button>

                {expandedMeridians.has(meridian.id) && pointsByMeridian[meridian.id] && (
                  <div className="ml-6 mt-1 space-y-0.5">
                    {pointsByMeridian[meridian.id].map((point) => (
                      <PointItem
                        key={point.id}
                        point={point}
                        meridians={meridians}
                        isSelected={selectedPoint?.id === point.id}
                        onClick={() => setSelectedPoint(point)}
                      />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PointItem({
  point,
  meridians,
  isSelected,
  onClick,
}: {
  point: AcupuncturePoint;
  meridians: Meridian[];
  isSelected: boolean;
  onClick: () => void;
}) {
  const meridian = meridians.find((m) => m.id === point.meridianId);

  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-colors text-left ${
        isSelected
          ? 'bg-[#4A90A4]/30 border border-[#4A90A4]'
          : 'hover:bg-[#2D1F14]'
      }`}
    >
      <div
        className={`w-2 h-2 rounded-full ${point.riskLevel === 'high' ? 'bg-[#E74C3C]' : point.riskLevel === 'medium' ? 'bg-[#F39C12]' : 'bg-[#27AE60]'}`}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[#D4AF37] font-bold text-sm" style={{ fontFamily: 'SimSun, serif' }}>
            {point.name}
          </span>
          <span className="text-[#8B5A2B] text-xs">{point.code}</span>
        </div>
        <div className="text-[#8B5A2B] text-xs truncate">
          {meridian?.name} · 安全深度 {(point.depth.safe * 10).toFixed(0)}mm
        </div>
      </div>
    </button>
  );
}
