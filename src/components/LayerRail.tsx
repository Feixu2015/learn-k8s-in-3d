import { Compass, Layers, X } from 'lucide-react';
import { CONCEPTS, LAYERS } from '../data';
import type { LayerId } from '../types/k8s';

interface LayerRailProps {
  activeLayer: LayerId | 'all';
  onSelectLayer: (layer: LayerId | 'all') => void;
  tourActive: boolean;
  onStartTour: () => void;
  mobileOpen: boolean;
  onToggleMobile: () => void;
}

const LAYER_COUNTS: Record<LayerId, number> = LAYERS.reduce(
  (acc, layer) => {
    acc[layer.id] = CONCEPTS.filter((c) => c.layer === layer.id).length;
    return acc;
  },
  {} as Record<LayerId, number>,
);

export function LayerRail({
  activeLayer,
  onSelectLayer,
  tourActive,
  onStartTour,
  mobileOpen,
  onToggleMobile,
}: LayerRailProps) {
  return (
    <>
      {/* Mobile compact triggers when rail is collapsed */}
      <div className="fixed top-[72px] left-3 z-20 flex items-center gap-2 md:hidden">
        <button
          type="button"
          onClick={onToggleMobile}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? '收起层级列表' : '展开层级聚焦'}
          className="flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#0f1726]/95 px-2.5 py-1.5 text-xs font-medium text-slate-200 shadow-lg cursor-pointer"
        >
          {mobileOpen ? <X className="h-3.5 w-3.5" /> : <Layers className="h-3.5 w-3.5 text-blue-400" />}
          <span>{activeLayer === 'all' ? '层级聚焦' : LAYERS.find((l) => l.id === activeLayer)?.name}</span>
        </button>

        {!tourActive && (
          <button
            type="button"
            onClick={onStartTour}
            className="flex items-center gap-1.5 rounded-lg border border-blue-500/50 bg-[#0f1726]/95 px-2.5 py-1.5 text-xs font-medium text-blue-200 shadow-lg cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5 text-blue-400" />
            <span>鸟瞰导览</span>
          </button>
        )}
      </div>

      {/* Left 7-Layer Vertical Focus Rail */}
      <aside
        aria-label="架构层级聚焦切换"
        className={`fixed left-3 md:left-4 top-[112px] md:top-[104px] z-20 w-[196px] rounded-xl border border-slate-700/75 bg-[#0f1726]/95 p-2 shadow-2xl transition-opacity duration-150 ${
          mobileOpen ? 'block' : 'hidden md:block'
        }`}
      >
        <div className="flex items-center justify-between px-2 pt-0.5 pb-1.5 border-b border-slate-800/90">
          <span className="text-[11px] font-semibold tracking-wider text-slate-400">
            架构层级聚焦
          </span>
          <span className="font-mono text-[10px] text-slate-500">7层</span>
        </div>

        <div className="mt-1.5 space-y-0.5">
          <button
            type="button"
            onClick={() => {
              onSelectLayer('all');
              if (mobileOpen) onToggleMobile();
            }}
            aria-pressed={activeLayer === 'all'}
            className={`w-full flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              activeLayer === 'all'
                ? 'bg-blue-600/25 text-white border border-blue-500/50'
                : 'text-slate-300 border border-transparent hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-1 rounded-full shrink-0 bg-slate-400"
                aria-hidden="true"
              />
              <span className="truncate">全部层级</span>
            </span>
            <span className="font-mono tabular-nums text-[10px] text-slate-400 shrink-0">
              {CONCEPTS.length}
            </span>
          </button>

          {LAYERS.map((layer) => {
            const active = activeLayer === layer.id;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => {
                  onSelectLayer(layer.id);
                  if (mobileOpen) onToggleMobile();
                }}
                aria-pressed={active}
                className={`w-full flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-800/95 text-white border border-slate-600/80'
                    : 'text-slate-300 border border-transparent hover:bg-slate-800/70 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-3 w-1 rounded-full shrink-0"
                    style={{
                      backgroundColor: layer.color,
                      opacity: active ? 1 : 0.65,
                    }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{layer.name}</span>
                </span>
                <span className="font-mono tabular-nums text-[10px] text-slate-400 shrink-0">
                  {LAYER_COUNTS[layer.id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-2 pt-2 border-t border-slate-800/90">
          <button
            type="button"
            onClick={() => {
              onStartTour();
              if (mobileOpen) onToggleMobile();
            }}
            aria-pressed={tourActive}
            className={`w-full flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              tourActive
                ? 'bg-blue-600 text-white border border-blue-400/60'
                : 'bg-blue-600/20 text-blue-200 border border-blue-500/45 hover:bg-blue-600/35 hover:text-white'
            }`}
          >
            <Compass className="h-3.5 w-3.5 shrink-0" />
            <span>{tourActive ? '导览进行中' : '鸟瞰导览'}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
