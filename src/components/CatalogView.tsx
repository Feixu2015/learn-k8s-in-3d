import { useMemo, useState } from 'react';
import { Bookmark, Box, Check, Plus, Search } from 'lucide-react';
import { CONCEPTS, LAYERS } from '../data';
import type { LayerId } from '../types/k8s';
import { searchConcepts } from '../utils/graph';

interface CatalogViewProps {
  queryConceptIds: string[];
  bookmarkedIds: string[];
  onSelectConcept: (id: string) => void;
  onLocateIn3D: (id: string) => void;
  onToggleQueryConcept: (id: string) => void;
}

export function CatalogView({
  queryConceptIds,
  bookmarkedIds,
  onSelectConcept,
  onLocateIn3D,
  onToggleQueryConcept,
}: CatalogViewProps) {
  const [searchText, setSearchText] = useState('');
  const [layerFilter, setLayerFilter] = useState<LayerId | 'all'>('all');
  const [onlyBookmarks, setOnlyBookmarks] = useState(false);

  const filtered = useMemo(() => {
    const base = searchConcepts(searchText, layerFilter);
    return onlyBookmarks ? base.filter((c) => bookmarkedIds.includes(c.id)) : base;
  }, [searchText, layerFilter, onlyBookmarks, bookmarkedIds]);

  const groupedByLayer = useMemo(() => {
    return LAYERS.map((layer) => ({
      layer,
      items: filtered.filter((c) => c.layer === layer.id),
    })).filter((g) => g.items.length > 0);
  }, [filtered]);

  return (
    <main className="k8s-scroll h-full overflow-y-auto pt-[60px] pb-16 px-4 sm:px-6 lg:px-10 bg-[#0b111c]">
      <div className="mx-auto max-w-6xl py-8 space-y-6">
        {/* Heading + Stats summary */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
              Kubernetes 体系化概念索引
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              共 {CONCEPTS.length} 个核心概念 · 7 个架构层级 · 每个概念均包含“是什么、为什么、怎么样”及清单参考
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="检索概念 / 缩写 / 关键词..."
                aria-label="检索概念索引"
                className="w-60 sm:w-64 rounded-lg border border-slate-700/80 bg-[#0f1726] pl-8 pr-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              type="button"
              onClick={() => setOnlyBookmarks((v) => !v)}
              aria-pressed={onlyBookmarks}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                onlyBookmarks
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                  : 'border-slate-700/80 bg-[#0f1726] text-slate-300 hover:text-white'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>仅看收藏 ({bookmarkedIds.length})</span>
            </button>
          </div>
        </div>

        {/* Layer filter tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLayerFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layerFilter === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-[#0f1726] text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            全部层级 ({CONCEPTS.length})
          </button>
          {LAYERS.map((layer) => {
            const count = CONCEPTS.filter((c) => c.layer === layer.id).length;
            const active = layerFilter === layer.id;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => setLayerFilter(layer.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-slate-200 text-slate-900 border-slate-200'
                    : 'bg-[#0f1726] text-slate-300 hover:text-white border-slate-800'
                }`}
              >
                {layer.name} ({count})
              </button>
            );
          })}
        </div>

        {/* Grouped Catalog Sections */}
        {groupedByLayer.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#0f1726] p-12 text-center text-sm text-slate-400">
            没有符合当前筛选条件的概念，请清空搜索词或切换层级。
          </div>
        ) : (
          <div className="space-y-10">
            {groupedByLayer.map(({ layer, items }) => (
              <section key={layer.id} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-slate-800/80 pb-2.5">
                  <div className="flex items-baseline gap-2.5">
                    <h2 className="text-lg font-semibold text-slate-100" style={{ color: layer.color }}>
                      0{layer.order + 1}. {layer.name}
                    </h2>
                    <span className="font-mono text-xs text-slate-500">{layer.englishName}</span>
                  </div>
                  <p className="text-xs text-slate-400">{layer.description}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {items.map((c) => {
                    const inQuery = queryConceptIds.includes(c.id);
                    const isSaved = bookmarkedIds.includes(c.id);
                    return (
                      <article
                        key={c.id}
                        className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0f1726] p-4 hover:border-slate-600 transition-colors"
                      >
                        <div>
                          <div className="flex items-baseline justify-between gap-2 text-xs text-slate-500">
                            <span className="font-mono truncate">{c.englishName}</span>
                            {isSaved && <span className="text-amber-300 shrink-0">已收藏</span>}
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectConcept(c.id)}
                            className="mt-1 text-left cursor-pointer group"
                          >
                            <h3 className="text-base font-semibold text-slate-100 group-hover:text-blue-300 transition-colors">
                              {c.name}
                            </h3>
                          </button>
                          <p className="mt-1.5 text-xs text-slate-300 leading-relaxed line-clamp-2">
                            {c.summary}
                          </p>
                          <div className="mt-3 pt-3 border-t border-slate-800/70 space-y-1 text-xs text-slate-400 leading-relaxed">
                            <p className="line-clamp-1">
                              <span className="text-blue-300 font-medium">是什么：</span>
                              {c.what}
                            </p>
                            <p className="line-clamp-1">
                              <span className="text-amber-300 font-medium">为什么：</span>
                              {c.why}
                            </p>
                            <p className="line-clamp-1">
                              <span className="text-emerald-300 font-medium">怎么样：</span>
                              {c.how}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center gap-2 pt-3 border-t border-slate-800/60">
                          <button
                            type="button"
                            onClick={() => onSelectConcept(c.id)}
                            className="rounded-md bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            查阅详情
                          </button>
                          <button
                            type="button"
                            onClick={() => onLocateIn3D(c.id)}
                            className="flex items-center gap-1 rounded-md border border-slate-700/80 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Box className="h-3 w-3" />
                            <span>3D 定位</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleQueryConcept(c.id)}
                            aria-label={inQuery ? `从关系查询移除 ${c.name}` : `将 ${c.name} 加入关系查询`}
                            className={`ml-auto flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              inQuery
                                ? 'bg-blue-600/25 text-blue-200 border border-blue-500/40'
                                : 'text-slate-400 hover:text-white hover:bg-slate-800'
                            }`}
                          >
                            {inQuery ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                            <span>{inQuery ? '已选' : '关系'}</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
