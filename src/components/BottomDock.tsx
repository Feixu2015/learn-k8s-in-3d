import { ChevronDown, ChevronUp, Eye, EyeOff, RotateCcw } from 'lucide-react';
import type { CameraPreset, LayoutMode } from '../types/k8s';

interface BottomDockProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  layoutMode: LayoutMode;
  onChangeLayout: (mode: LayoutMode) => void;
  explodeFactor: number;
  onChangeExplode: (val: number) => void;
  showLabels: boolean;
  onToggleLabels: () => void;
  onCameraPreset: (preset: CameraPreset) => void;
  activeQueryCount: number;
  onClearQuery: () => void;
  drawerOpen?: boolean;
}

export function BottomDock({
  collapsed,
  onToggleCollapsed,
  layoutMode,
  onChangeLayout,
  explodeFactor,
  onChangeExplode,
  showLabels,
  onToggleLabels,
  onCameraPreset,
  activeQueryCount,
  onClearQuery,
  drawerOpen = false,
}: BottomDockProps) {
  const explodePct = Math.round(explodeFactor * 100);

  return (
    <div
      className={`fixed bottom-4 z-20 flex flex-col items-center transition-all duration-200 -translate-x-1/2 ${
        drawerOpen
          ? 'left-1/2 lg:left-[calc((100%-460px)/2)] max-w-[95vw] lg:max-w-[calc(100vw-492px)]'
          : 'left-1/2 max-w-[95vw]'
      } ${
        collapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
      }`}
    >
      {/* Top tab toggle (Cinema / Zen collapse) */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        aria-label={collapsed ? '展开底部控制栏' : '收起底部控制栏'}
        className="flex items-center gap-1.5 rounded-t-lg border border-b-0 border-slate-700/70 bg-[#0f1726]/95 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {collapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        <span>{collapsed ? '展开控制栏' : '收起控制栏'}</span>
      </button>

      {/* Main single unified bottom dock (solid rgba surface, no backdrop-filter over WebGL) */}
      <div
        className={`flex flex-wrap ${
          drawerOpen ? 'xl:flex-nowrap' : 'lg:flex-nowrap'
        } items-center justify-center gap-2.5 md:gap-3.5 rounded-xl border border-slate-700/70 bg-[#0f1726]/95 px-4 py-2.5 shadow-2xl`}
      >
        {/* Exploded view slider + presets */}
        <div className="flex items-center gap-2.5 shrink-0">
          <label htmlFor="explode-slider" className="text-xs font-medium text-slate-300 whitespace-nowrap">
            爆炸拆解
          </label>
          <input
            id="explode-slider"
            type="range"
            min={0}
            max={100}
            step={1}
            value={explodePct}
            onChange={(e) => onChangeExplode(Number(e.target.value) / 100)}
            className="k8s-slider w-24 sm:w-28"
          />
          <span className="font-mono tabular-nums text-xs text-slate-200 w-9 text-right">
            {explodePct}%
          </span>
          <div className="hidden sm:flex items-center gap-0.5 rounded-lg bg-slate-800/80 p-0.5">
            {[
              { label: '装配', val: 0 },
              { label: '半拆', val: 0.5 },
              { label: '全拆', val: 1 },
            ].map((p) => {
              const isActive = Math.abs(explodeFactor - p.val) < 0.04;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => onChangeExplode(p.val)}
                  className={`px-2 py-1 text-xs rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="hidden lg:block h-5 w-px bg-slate-700/70 shrink-0" aria-hidden="true" />

        {/* Layout mode toggle */}
        <div className="flex items-center gap-0.5 rounded-lg bg-slate-800/80 p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onChangeLayout('layered')}
            className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layoutMode === 'layered'
                ? 'bg-slate-200 text-slate-900'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            分层拆解
          </button>
          <button
            type="button"
            onClick={() => onChangeLayout('galaxy')}
            className={`px-2.5 py-1 text-xs rounded-md font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layoutMode === 'galaxy'
                ? 'bg-slate-200 text-slate-900'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            星系拓扑
          </button>
        </div>

        <div className="hidden md:block h-5 w-px bg-slate-700/70 shrink-0" aria-hidden="true" />

        {/* Camera quick presets (keep only top-down & reset per request) */}
        <div className="hidden md:flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onCameraPreset('top')}
            className="rounded-md px-2 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            俯视
          </button>
          <button
            type="button"
            onClick={() => onCameraPreset('reset')}
            aria-label="重置视角"
            title="重置视角"
            className="rounded-md p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Labels visibility toggle */}
        <button
          type="button"
          onClick={onToggleLabels}
          aria-pressed={showLabels}
          aria-label={showLabels ? '隐藏节点标签' : '显示节点标签'}
          title={showLabels ? '隐藏标签' : '显示标签'}
          className="flex items-center gap-1 rounded-md border border-slate-700/70 bg-slate-800/70 px-2 py-1 text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-700/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {showLabels ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          <span>标签</span>
        </button>

        {/* Active multi-concept query clear trigger */}
        {activeQueryCount > 0 && (
          <button
            type="button"
            onClick={onClearQuery}
            className="rounded-md bg-blue-600/20 border border-blue-500/40 px-2.5 py-1 text-xs font-medium text-blue-200 hover:bg-blue-600/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            清除高亮 ({activeQueryCount})
          </button>
        )}
      </div>
    </div>
  );
}
