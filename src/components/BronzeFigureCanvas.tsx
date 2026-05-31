import { useEffect, useRef, useState, useCallback } from 'react';
import { CanvasRenderer } from '../utils/canvasRenderer.js';
import { useAppStore } from '../store/useAppStore.js';
import { ZoomIn, ZoomOut, Move, Eye, EyeOff } from 'lucide-react';
import type { AnimationFrame, AnimationState } from '../../shared/types.js';

export function BronzeFigureCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CanvasRenderer | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });
  const [hoveredPoint, setHoveredPoint] = useState<string | null>(null);
  const [isAnimPlaying, setIsAnimPlaying] = useState(false);

  const localAnimRef = useRef<AnimationState>({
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
  });
  const framesRef = useRef<AnimationFrame[]>([]);
  const durationRef = useRef<number>(5);

  const {
    selectedPoint,
    animationState,
    showMeridians,
    showPoints,
    showLabels,
    zoom,
    panOffset,
    setZoom,
    setPanOffset,
    setSelectedPoint,
    toggleMeridians,
    togglePoints,
    toggleLabels,
    startAnimation,
    pauseAnimation,
    resetAnimation,
    loadData,
  } = useAppStore();

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!animationState.isPlaying && !animationState.isPaused) {
      localAnimRef.current = { ...animationState };
      setIsAnimPlaying(false);
    }
    if (animationState.isPlaying) {
      const store = useAppStore.getState();
      localAnimRef.current = { ...store.animationState };
      framesRef.current = store.animationFrames;
      durationRef.current = store.needlingParams.duration || 5;
      setIsAnimPlaying(true);
    }
  }, [animationState.isPlaying, animationState.startTime]);

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const container = canvas.parentElement;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    const renderer = new CanvasRenderer(canvas);
    renderer.resize(width, height);
    rendererRef.current = renderer;

    const handleResize = () => {
      if (container && rendererRef.current) {
        rendererRef.current.resize(container.clientWidth, container.clientHeight);
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!rendererRef.current) return;

    const store = useAppStore.getState();
    if (store.animationState.isPlaying && !localAnimRef.current.isPlaying) {
      localAnimRef.current = { ...store.animationState };
      framesRef.current = store.animationFrames;
      durationRef.current = store.needlingParams.duration || 5;
      setIsAnimPlaying(true);
    }

    const animate = () => {
      if (!rendererRef.current) return;

      const localAnim = localAnimRef.current;

      if (localAnim.isPlaying) {
        const now = Date.now();
        const elapsed = (now - localAnim.startTime) / 1000;
        const duration = durationRef.current;
        const currentTime = Math.min(elapsed, duration);
        const progress = currentTime / duration;

        const frames = framesRef.current;
        if (frames.length > 0) {
          const frameIndex = Math.min(
            Math.floor(progress * frames.length),
            frames.length - 1
          );
          const frame = frames[frameIndex];

          if (frame) {
            localAnimRef.current = {
              ...localAnimRef.current,
              currentTime,
              currentDepth: frame.needleDepth,
              deqiIntensity: frame.deqiIntensity,
              sensoryLevel: frame.sensoryLevel,
              activePoints: frame.activePoints,
              propagationProgress: frameIndex / frames.length,
            };
          }
        }

        if (elapsed >= duration) {
          localAnimRef.current = {
            ...localAnimRef.current,
            isPlaying: false,
            currentTime: duration,
          };
          setIsAnimPlaying(false);
          useAppStore.getState().setAnimationState({
            ...localAnimRef.current,
          });
          useAppStore.getState().finishAnimation();
        }
      }

      const store = useAppStore.getState();
      const renderAnimState = localAnimRef.current;

      rendererRef.current.render(store.meridians, store.points, {
        showMeridians: store.showMeridians,
        showPoints: store.showPoints,
        showLabels: store.showLabels,
        zoom: store.zoom,
        panOffset: store.panOffset,
        selectedPointId: store.selectedPoint?.id || null,
        activePointIds: hoveredPoint ? [hoveredPoint, ...renderAnimState.activePoints] : renderAnimState.activePoints,
        animationState: renderAnimState,
        manipulationMethod: store.needlingParams.manipulation?.method || null,
        previewRiskLevel: store.previewRisk?.level || null,
      });

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [hoveredPoint]);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!canvasRef.current || !rendererRef.current) return;

      const rect = canvasRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const store = useAppStore.getState();
      const renderAnimState = localAnimRef.current;
      const point = rendererRef.current.getPointAtPosition(x, y, store.points, {
        showMeridians: store.showMeridians,
        showPoints: store.showPoints,
        showLabels: store.showLabels,
        zoom: store.zoom,
        panOffset: store.panOffset,
        selectedPointId: store.selectedPoint?.id || null,
        activePointIds: renderAnimState.activePoints,
        animationState: renderAnimState,
      });

      if (point) {
        store.setSelectedPoint(point);
      }
    },
    []
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!canvasRef.current || !rendererRef.current) return;

      const rect = canvasRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const store = useAppStore.getState();

      if (isDragging) {
        const dx = e.clientX - lastMousePos.x;
        const dy = e.clientY - lastMousePos.y;
        store.setPanOffset({
          x: store.panOffset.x + dx,
          y: store.panOffset.y + dy,
        });
        setLastMousePos({ x: e.clientX, y: e.clientY });
        return;
      }

      const renderAnimState = localAnimRef.current;
      const point = rendererRef.current.getPointAtPosition(x, y, store.points, {
        showMeridians: store.showMeridians,
        showPoints: store.showPoints,
        showLabels: store.showLabels,
        zoom: store.zoom,
        panOffset: store.panOffset,
        selectedPointId: store.selectedPoint?.id || null,
        activePointIds: renderAnimState.activePoints,
        animationState: renderAnimState,
      });

      setHoveredPoint(point?.id || null);
      canvasRef.current.style.cursor = point || isDragging ? 'pointer' : 'grab';
    },
    [isDragging, lastMousePos]
  );

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 1 || e.ctrlKey) {
      setIsDragging(true);
      setLastMousePos({ x: e.clientX, y: e.clientY });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom(zoom + delta);
  };

  const handleAnimationToggle = () => {
    if (!selectedPoint) return;
    if (localAnimRef.current.isPlaying) {
      localAnimRef.current = { ...localAnimRef.current, isPlaying: false, isPaused: true };
      setIsAnimPlaying(false);
      pauseAnimation();
    } else {
      startAnimation();
      const store = useAppStore.getState();
      console.log('[Toggle] store.animState:', store.animationState);
      console.log('[Toggle] store.frames:', store.animationFrames.length);
      localAnimRef.current = { ...store.animationState };
      framesRef.current = store.animationFrames;
      durationRef.current = store.needlingParams.duration || 5;
      setIsAnimPlaying(true);
      console.log('[Toggle] localAnim after:', localAnimRef.current);
    }
  };

  return (
    <div className="relative w-full h-full bg-[#1A120B] rounded-lg overflow-hidden border-2 border-[#8B5A2B]">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        onClick={handleCanvasClick}
        onMouseMove={handleMouseMove}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      />

      <div className="absolute top-4 left-4 flex flex-col gap-2">
        <button
          onClick={() => setZoom(zoom + 0.1)}
          className="w-10 h-10 bg-[#8B5A2B]/80 hover:bg-[#B87333] text-white rounded-lg flex items-center justify-center transition-colors border border-[#D4AF37]"
          title="放大"
        >
          <ZoomIn size={18} />
        </button>
        <button
          onClick={() => setZoom(zoom - 0.1)}
          className="w-10 h-10 bg-[#8B5A2B]/80 hover:bg-[#B87333] text-white rounded-lg flex items-center justify-center transition-colors border border-[#D4AF37]"
          title="缩小"
        >
          <ZoomOut size={18} />
        </button>
        <button
          onClick={() => {
            setZoom(1);
            setPanOffset({ x: 0, y: 0 });
          }}
          className="w-10 h-10 bg-[#8B5A2B]/80 hover:bg-[#B87333] text-white rounded-lg flex items-center justify-center transition-colors border border-[#D4AF37]"
          title="重置视图"
        >
          <Move size={18} />
        </button>
      </div>

      <div className="absolute top-4 right-4 flex flex-col gap-2">
        <button
          onClick={toggleMeridians}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors border ${
            showMeridians
              ? 'bg-[#D4AF37] text-[#1A120B] border-[#FFD700]'
              : 'bg-[#8B5A2B]/80 hover:bg-[#B87333] text-white border-[#D4AF37]'
          }`}
          title={showMeridians ? '隐藏经络' : '显示经络'}
        >
          {showMeridians ? <Eye size={18} /> : <EyeOff size={18} />}
        </button>
        <button
          onClick={togglePoints}
          className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors border ${
            showPoints
              ? 'bg-[#4A90A4] text-white border-[#00FFFF]'
              : 'bg-[#8B5A2B]/80 hover:bg-[#B87333] text-white border-[#D4AF37]'
          }`}
          title={showPoints ? '隐藏穴位' : '显示穴位'}
        >
          <div className="w-3 h-3 rounded-full bg-current" />
        </button>
        <button
          onClick={toggleLabels}
          className={`px-3 h-10 rounded-lg flex items-center justify-center transition-colors border text-xs ${
            showLabels
              ? 'bg-[#B87333] text-white border-[#D4AF37]'
              : 'bg-[#8B5A2B]/80 hover:bg-[#B87333] text-white border-[#D4AF37]'
          }`}
          title={showLabels ? '隐藏标签' : '显示标签'}
        >
          字
        </button>
      </div>

      {selectedPoint && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-3">
          <button
            onClick={handleAnimationToggle}
            className={`px-6 py-2 rounded-lg font-bold transition-all border-2 ${
              isAnimPlaying
                ? 'bg-[#E74C3C] hover:bg-[#C0392B] border-[#FF6B6B]'
                : 'bg-[#27AE60] hover:bg-[#229954] border-[#58D68D]'
            } text-white`}
          >
            {isAnimPlaying ? '⏸ 暂停' : '▶ 开始进针'}
          </button>
        </div>
      )}

      {hoveredPoint && !selectedPoint && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#1A120B]/95 px-4 py-2 rounded-lg border border-[#D4AF37] text-[#D4AF37] text-sm">
          点击穴位查看详情
        </div>
      )}

      <div className="absolute bottom-4 right-4 text-[#8B5A2B] text-xs">
        缩放: {(zoom * 100).toFixed(0)}% | 滚轮缩放 | 中键/CTRL拖拽平移
      </div>
    </div>
  );
}
