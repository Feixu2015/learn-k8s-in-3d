import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { CONCEPT_MAP, LAYER_MAP } from '../data';
import type { TourStep } from '../types/k8s';

interface TourCardProps {
  steps: TourStep[];
  currentIndex: number;
  autoPlay: boolean;
  drawerOpen: boolean;
  onStepChange: (index: number) => void;
  onToggleAutoPlay: () => void;
  onExit: () => void;
  onSelectConcept: (conceptId: string) => void;
}

export function TourCard({
  steps,
  currentIndex,
  autoPlay,
  drawerOpen,
  onStepChange,
  onToggleAutoPlay,
  onExit,
  onSelectConcept,
}: TourCardProps) {
  const step = steps[currentIndex];
  if (!step) return null;

  const isFirst = currentIndex === 0;
  const isLast = currentIndex === steps.length - 1;
  const layerMeta = step.layerFocus === 'all' ? null : LAYER_MAP[step.layerFocus];

  return (
    <section
      aria-label="鸟瞰导览卡片"
      className={`fixed bottom-3 z-20 -translate-x-1/2 transition-all duration-200 ${
        drawerOpen
          ? 'left-1/2 w-[94vw] lg:left-[calc((100%-460px)/2)] lg:w-[min(640px,calc(100vw-496px))]'
          : 'left-1/2 w-[min(760px,94vw)] md:left-[calc(50%+104px)] md:w-[min(780px,calc(100vw-248px))]'
      }`}
    >
      <div className="rounded-xl border border-slate-700/80 bg-[#0f1726]/95 px-4 py-3 shadow-2xl">
        {/* Top Row: Step progress bars, title, subtitle & exit */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono tabular-nums text-xs font-semibold text-blue-300 shrink-0">
              {currentIndex + 1} / {steps.length}
            </span>
            <div className="flex items-center gap-1 shrink-0" role="tablist" aria-label="导览步骤">
              {steps.map((s, idx) => {
                const active = idx === currentIndex;
                const passed = idx < currentIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`跳转到第 ${idx + 1} 步：${s.title}`}
                    onClick={() => onStepChange(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      active
                        ? 'w-5 bg-blue-400'
                        : passed
                          ? 'w-2 bg-blue-600/70 hover:bg-blue-400/80'
                          : 'w-2 bg-slate-700 hover:bg-slate-500'
                    }`}
                  />
                );
              })}
            </div>
            {layerMeta && (
              <span
                className="hidden sm:inline-block text-[11px] font-medium shrink-0"
                style={{ color: layerMeta.color }}
              >
                {layerMeta.name}
              </span>
            )}
            <h2 className="hidden md:block text-sm font-bold text-slate-50 tracking-tight truncate">
              {step.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onExit}
            aria-label="退出鸟瞰导览"
            className="flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>退出</span>
          </button>
        </div>

        {/* Body: Compact single-block explanation + key takeaway */}
        <div className="mt-1.5">
          <h2 className="md:hidden text-sm font-bold text-slate-50 tracking-tight">{step.title}</h2>
          <p className="mt-0.5 md:mt-0 text-xs text-slate-200 leading-relaxed line-clamp-2">
            {step.description}{' '}
            <span className="text-amber-200/95 font-medium">{step.keyTakeaway}</span>
          </p>
        </div>

        {/* Bottom Row: Concept quick-inspect buttons + Navigation Controls */}
        <div className="mt-2 pt-2 border-t border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="text-[11px] text-slate-500 shrink-0">核心概念:</span>
            {step.highlightConceptIds.map((cid) => {
              const concept = CONCEPT_MAP[cid];
              if (!concept) return null;
              const color = LAYER_MAP[concept.layer].color;
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => onSelectConcept(cid)}
                  className="rounded-md border border-slate-700/80 bg-slate-800/75 px-2 py-0.5 text-[11px] font-medium text-slate-200 hover:border-slate-500 hover:text-white transition-colors cursor-pointer"
                  style={{ borderLeftColor: color, borderLeftWidth: 2 }}
                >
                  {concept.name}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => onStepChange(Math.max(0, currentIndex - 1))}
              className="flex items-center gap-0.5 rounded-md border border-slate-700/80 bg-slate-800/70 px-2 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700/80 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>上一步</span>
            </button>
            <button
              type="button"
              onClick={onToggleAutoPlay}
              aria-pressed={autoPlay}
              className={`flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                autoPlay
                  ? 'border-blue-500/60 bg-blue-600/25 text-blue-200'
                  : 'border-slate-700/80 bg-slate-800/70 text-slate-200 hover:bg-slate-700/80'
              }`}
            >
              {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{autoPlay ? '暂停' : '自动播放'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (isLast) onExit();
                else onStepChange(currentIndex + 1);
              }}
              className="flex items-center gap-0.5 rounded-md bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-500 transition-colors cursor-pointer"
            >
              <span>{isLast ? '完成导览' : '下一步'}</span>
              {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
