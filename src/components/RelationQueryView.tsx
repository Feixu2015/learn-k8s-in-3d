import { useMemo, useState } from 'react';
import { ArrowRight, Box, Search, Trash2, X } from 'lucide-react';
import { CONCEPT_MAP, LAYER_MAP, PRESET_QUERIES, RELATION_TYPE_MAP } from '../data';
import {
  analyzeMultiConceptRelations,
  searchConcepts,
  type MultiRelationResult,
} from '../utils/graph';

interface RelationQueryViewProps {
  selectedIds: string[];
  onChangeSelectedIds: (ids: string[]) => void;
  directed: boolean;
  onChangeDirected: (val: boolean) => void;
  maxHops: number;
  onChangeMaxHops: (hops: number) => void;
  onSelectConcept: (id: string) => void;
  onHighlightIn3D: () => void;
}

export function RelationQueryView({
  selectedIds,
  onChangeSelectedIds,
  directed,
  onChangeDirected,
  maxHops,
  onChangeMaxHops,
  onSelectConcept,
  onHighlightIn3D,
}: RelationQueryViewProps) {
  const [pickerSearch, setPickerSearch] = useState('');
  const [activePairKey, setActivePairKey] = useState<string | null>(null);

  const pickerList = useMemo(() => searchConcepts(pickerSearch), [pickerSearch]);

  const analysis: MultiRelationResult = useMemo(
    () => analyzeMultiConceptRelations(selectedIds, { directed, maxHops }),
    [selectedIds, directed, maxHops],
  );

  const toggleId = (id: string) => {
    if (selectedIds.includes(id)) {
      onChangeSelectedIds(selectedIds.filter((x) => x !== id));
    } else {
      onChangeSelectedIds([...selectedIds, id]);
    }
  };

  // Compute deterministic circular SVG layout for induced subgraph (anchors + bridge nodes)
  const svgGraph = useMemo(() => {
    const nodeIds = analysis.subgraphNodeIds.slice(0, 22);
    const width = 760;
    const height = 390;
    const cx = width / 2;
    const cy = height / 2;

    const anchorSet = new Set(analysis.selectedIds);
    const anchors = nodeIds.filter((id) => anchorSet.has(id));
    const bridges = nodeIds.filter((id) => !anchorSet.has(id));

    const pos: Record<string, { x: number; y: number }> = {};

    // Place anchors on outer ellipse for crisp readability
    anchors.forEach((id, idx) => {
      if (anchors.length === 1) {
        pos[id] = { x: cx, y: cy };
      } else {
        const angle = -Math.PI / 2 + (idx / anchors.length) * Math.PI * 2;
        pos[id] = {
          x: cx + Math.cos(angle) * (bridges.length > 0 ? 275 : 210),
          y: cy + Math.sin(angle) * (bridges.length > 0 ? 142 : 128),
        };
      }
    });

    // Place bridge / neighbor nodes on inner ring with generous label clearance
    bridges.forEach((id, idx) => {
      const angle = -Math.PI / 2 + (idx / Math.max(bridges.length, 1)) * Math.PI * 2 + 0.3;
      const rx = bridges.length > 10 ? 168 : 136;
      const ry = bridges.length > 10 ? 96 : 82;
      pos[id] = {
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      };
    });

    const nodeSet = new Set(nodeIds);
    const directEdges = analysis.directEdges.filter((e) => nodeSet.has(e.source) && nodeSet.has(e.target));
    const indirectEdges = analysis.indirectEdges.filter((e) => nodeSet.has(e.source) && nodeSet.has(e.target));

    return { width, height, nodeIds, pos, directEdges, indirectEdges, anchorSet };
  }, [analysis]);

  const displayedPairs = useMemo(() => {
    if (!activePairKey) return analysis.pairs;
    return analysis.pairs.filter((p) => `${p.fromId}|${p.toId}` === activePairKey);
  }, [analysis.pairs, activePairKey]);

  return (
    <main className="k8s-scroll h-full overflow-y-auto pt-[60px] pb-16 px-4 sm:px-6 lg:px-10 bg-[#0b111c]">
      <div className="mx-auto max-w-6xl py-8 space-y-6">
        {/* Heading + Primary 3D Jump */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50">
              多概念关系与间接链路查询
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              可选择任意 1、2、3 个或更多 Kubernetes 概念，自动发现直接关系、多跳间接链路与核心桥接枢纽
            </p>
          </div>
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={onHighlightIn3D}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Box className="h-4 w-4" />
              <span>在 3D 宇宙中高亮此关系网</span>
            </button>
          )}
        </div>

        {/* Quick Preset Scenarios */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-400">典型架构链路预设：</div>
          <div className="flex flex-wrap gap-2">
            {PRESET_QUERIES.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  onChangeSelectedIds(preset.conceptIds);
                  setActivePairKey(null);
                }}
                title={preset.description}
                className="rounded-lg border border-slate-700/80 bg-[#0f1726] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500/60 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Selected concepts + Search Picker + Graph Params */}
        <section className="rounded-xl border border-slate-800 bg-[#0f1726] p-4 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-h-[32px]">
              <span className="text-xs font-medium text-slate-400 shrink-0">
                已选概念 ({selectedIds.length})：
              </span>
              {selectedIds.length === 0 ? (
                <span className="text-xs text-slate-500">请从下方添加任意个概念或点击上方预设</span>
              ) : (
                selectedIds.map((id) => {
                  const c = CONCEPT_MAP[id];
                  if (!c) return null;
                  const layer = LAYER_MAP[c.layer];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleId(id)}
                      aria-label={`移除 ${c.name}`}
                      className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/90 px-2.5 py-1 text-xs font-medium text-slate-100 hover:border-rose-500/60 hover:text-rose-200 transition-colors cursor-pointer"
                    >
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: layer.color }}
                        aria-hidden="true"
                      />
                      <span>{c.name}</span>
                      <X className="h-3 w-3 text-slate-400" />
                    </button>
                  );
                })
              )}
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeSelectedIds([]);
                    setActivePairKey(null);
                  }}
                  className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>清空</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="flex items-center gap-0.5 rounded-lg bg-slate-800 p-0.5">
                <button
                  type="button"
                  onClick={() => onChangeDirected(false)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    !directed ? 'bg-slate-200 text-slate-900' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  无向关联
                </button>
                <button
                  type="button"
                  onClick={() => onChangeDirected(true)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    directed ? 'bg-slate-200 text-slate-900' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  严格有向
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-300">
                <label htmlFor="max-hops-select">最大跳数</label>
                <select
                  id="max-hops-select"
                  value={maxHops}
                  onChange={(e) => onChangeMaxHops(Number(e.target.value))}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-xs font-mono text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  {[1, 2, 3, 4, 5].map((h) => (
                    <option key={h} value={h}>
                      {h} 跳
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Concept selector grid */}
          <div className="space-y-2.5 pt-3 border-t border-slate-800/80">
            <div className="relative max-w-sm">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="筛选要添加的概念（支持缩写如 sts、svc、cm）..."
                aria-label="筛选要加入关系查询的概念"
                className="w-full rounded-lg border border-slate-700/80 bg-[#080d17] pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="k8s-scroll flex flex-wrap gap-1.5 max-h-40 overflow-y-auto pr-1 pb-1">
              {pickerList.map((c) => {
                const isSelected = selectedIds.includes(c.id);
                const layer = LAYER_MAP[c.layer];
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleId(c.id)}
                    aria-pressed={isSelected}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600/25 border-blue-500/70 text-blue-100'
                        : 'bg-[#080d17] border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    <span style={{ color: isSelected ? '#93c5fd' : layer.color }} className="mr-1">
                      ·
                    </span>
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Empty State */}
        {selectedIds.length === 0 && (
          <div className="rounded-xl border border-slate-800 bg-[#0f1726] p-12 text-center space-y-2">
            <p className="text-base font-medium text-slate-200">选择至少 1 个概念即可开始分析</p>
            <p className="text-xs text-slate-400">
              选 1 个可查看直接与 2 跳扩散关系网；选 2 个或任意多个可自动计算全部直接/间接路径、成对矩阵与共同桥接枢纽。
            </p>
          </div>
        )}

        {/* Analysis Results */}
        {selectedIds.length > 0 && (
          <div className="space-y-6">
            {/* Summary Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-slate-800 bg-[#0f1726] p-4">
                <div className="text-xs text-slate-400">查询锚点</div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-blue-300">
                  {analysis.selectedIds.length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0f1726] p-4">
                <div className="text-xs text-slate-400">直接关系边</div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-slate-100">
                  {analysis.directEdges.length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0f1726] p-4">
                <div className="text-xs text-slate-400">间接桥接边</div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-amber-300">
                  {analysis.indirectEdges.length}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-[#0f1726] p-4">
                <div className="text-xs text-slate-400">
                  {analysis.selectedIds.length === 1 ? '二跳间接概念' : '共同桥接概念'}
                </div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-emerald-300">
                  {analysis.selectedIds.length === 1
                    ? analysis.twoHopIds.length
                    : analysis.bridgeNodes.length}
                </div>
              </div>
            </div>

            {/* SVG Interactive Relationship Diagram */}
            <section className="rounded-xl border border-slate-800 bg-[#0f1726] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <h2 className="text-sm font-semibold text-slate-100">关系拓扑子图（点击节点查阅百科）</h2>
                <div className="flex items-center gap-4 text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-blue-500" />
                    查询锚点
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" />
                    间接桥接 / 关联
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-0.5 w-4 bg-blue-400" />
                    直接边
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-0.5 w-4 border-t border-dashed border-amber-400" />
                    间接链路边
                  </span>
                </div>
              </div>

              <div className="w-full overflow-x-auto rounded-lg border border-slate-800/80 bg-[#080d17]">
                <svg
                  viewBox={`0 0 ${svgGraph.width} ${svgGraph.height}`}
                  className="w-full min-w-[620px] h-auto block"
                  role="img"
                  aria-label="所选概念之间的直接与间接关系图"
                >
                  {/* Indirect edges */}
                  {svgGraph.indirectEdges.map((e) => {
                    const p1 = svgGraph.pos[e.source];
                    const p2 = svgGraph.pos[e.target];
                    if (!p1 || !p2) return null;
                    return (
                      <line
                        key={e.id}
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke="#fbbf24"
                        strokeWidth={1.6}
                        strokeDasharray="5 4"
                        strokeOpacity={0.72}
                      />
                    );
                  })}

                  {/* Direct edges */}
                  {svgGraph.directEdges.map((e) => {
                    const p1 = svgGraph.pos[e.source];
                    const p2 = svgGraph.pos[e.target];
                    if (!p1 || !p2) return null;
                    return (
                      <line
                        key={e.id}
                        x1={p1.x}
                        y1={p1.y}
                        x2={p2.x}
                        y2={p2.y}
                        stroke="#60a5fa"
                        strokeWidth={2.2}
                        strokeOpacity={0.92}
                      />
                    );
                  })}

                  {/* Nodes */}
                  {svgGraph.nodeIds.map((id) => {
                    const p = svgGraph.pos[id];
                    const c = CONCEPT_MAP[id];
                    if (!p || !c) return null;
                    const isAnchor = svgGraph.anchorSet.has(id);
                    return (
                      <g
                        key={id}
                        transform={`translate(${p.x}, ${p.y})`}
                        className="cursor-pointer"
                        onClick={() => onSelectConcept(id)}
                      >
                        <circle
                          r={isAnchor ? 20 : 14}
                          fill={isAnchor ? '#1e3a8a' : '#292524'}
                          stroke={isAnchor ? '#60a5fa' : '#fbbf24'}
                          strokeWidth={isAnchor ? 2.5 : 1.8}
                        />
                        <text
                          y={isAnchor ? 35 : 27}
                          textAnchor="middle"
                          fill={isAnchor ? '#f8fafc' : '#fde68a'}
                          fontSize={isAnchor ? 12 : 11}
                          fontWeight={isAnchor ? 600 : 500}
                          stroke="#080d17"
                          strokeWidth={4}
                          strokeLinejoin="round"
                          style={{ paintOrder: 'stroke' }}
                        >
                          {c.name}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </section>

            {/* Single-concept Ego Network */}
            {analysis.selectedIds.length === 1 && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <section className="rounded-xl border border-slate-800 bg-[#0f1726] p-4 space-y-3">
                  <h2 className="text-sm font-semibold text-slate-100">
                    直接关联概念 ({analysis.egoNeighbors.length})
                  </h2>
                  <div className="divide-y divide-slate-800/80">
                    {analysis.egoNeighbors.map((n) => (
                      <button
                        key={n.relation.id}
                        type="button"
                        onClick={() => onSelectConcept(n.concept.id)}
                        className="w-full py-2.5 text-left hover:bg-slate-800/40 rounded px-2 -mx-2 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-100">{n.concept.name}</span>
                          <span style={{ color: RELATION_TYPE_MAP[n.relation.type].color }}>
                            {n.direction === 'outgoing' ? '→ ' : '← '}
                            {n.relation.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{n.relation.explanation}</p>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="rounded-xl border border-slate-800 bg-[#0f1726] p-4 space-y-3">
                  <h2 className="text-sm font-semibold text-slate-100">
                    二跳间接关联概念 ({analysis.twoHopIds.length})
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {analysis.twoHopIds.map((id) => {
                      const c = CONCEPT_MAP[id];
                      if (!c) return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => toggleId(id)}
                          className="rounded-md border border-slate-700 bg-[#080d17] px-2.5 py-1.5 text-xs text-slate-200 hover:border-blue-500 hover:text-white transition-colors cursor-pointer"
                        >
                          + {c.name}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {/* Multi-concept: Bridges + Pairwise Matrix + Detailed Multi-hop Chains */}
            {analysis.selectedIds.length >= 2 && (
              <>
                {/* Bridge Concepts Ranking */}
                {analysis.bridgeNodes.length > 0 && (
                  <section className="rounded-xl border border-slate-800 bg-[#0f1726] p-4 space-y-3">
                    <h2 className="text-sm font-semibold text-slate-100">
                      关键桥接枢纽（连接多个所选概念的隐藏中间节点）
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {analysis.bridgeNodes.slice(0, 9).map((b) => {
                        const c = CONCEPT_MAP[b.conceptId];
                        if (!c) return null;
                        return (
                          <button
                            key={b.conceptId}
                            type="button"
                            onClick={() => onSelectConcept(b.conceptId)}
                            className="rounded-lg border border-slate-800 bg-[#080d17] p-3 text-left hover:border-amber-500/60 transition-colors cursor-pointer"
                          >
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-sm font-semibold text-amber-200">{c.name}</span>
                              <span className="font-mono tabular-nums text-xs text-slate-400">
                                串联 {b.pairKeys.length} 对
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-400 line-clamp-2">{c.role}</p>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Pairwise Relation Matrix */}
                <section className="rounded-xl border border-slate-800 bg-[#0f1726] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-100">
                      成对关系矩阵（共 {analysis.pairs.length} 组）
                    </h2>
                    {activePairKey && (
                      <button
                        type="button"
                        onClick={() => setActivePairKey(null)}
                        className="text-xs text-blue-300 hover:underline cursor-pointer"
                      >
                        显示全部链路
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {analysis.pairs.map((p) => {
                      const a = CONCEPT_MAP[p.fromId];
                      const b = CONCEPT_MAP[p.toId];
                      const key = `${p.fromId}|${p.toId}`;
                      const active = activePairKey === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setActivePairKey(active ? null : key)}
                          className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-blue-500 bg-blue-950/35'
                              : 'border-slate-800 bg-[#080d17] hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-slate-100 truncate">
                              {a?.name} ↔ {b?.name}
                            </span>
                            <span
                              className={`font-mono tabular-nums shrink-0 ${
                                p.relationKind === 'direct'
                                  ? 'text-blue-300'
                                  : p.relationKind === 'indirect'
                                    ? 'text-amber-300'
                                    : 'text-slate-500'
                              }`}
                            >
                              {p.relationKind === 'direct'
                                ? '直接 · 1跳'
                                : p.relationKind === 'indirect'
                                  ? `间接 · ${p.shortestHops}跳`
                                  : '无可达路径'}
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-slate-400">
                            {p.paths.length > 0
                              ? `找到 ${p.paths.length} 条参考链路`
                              : directed
                                ? '可尝试切换为“无向关联”或增大跳数'
                                : '可尝试增大最大跳数'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Detailed Direct & Indirect Path Chains */}
                <section className="rounded-xl border border-slate-800 bg-[#0f1726] p-4 space-y-4">
                  <h2 className="text-sm font-semibold text-slate-100">详细直接与间接关系链路</h2>
                  <div className="space-y-4">
                    {displayedPairs.map((pair) => {
                      const fromName = CONCEPT_MAP[pair.fromId]?.name ?? pair.fromId;
                      const toName = CONCEPT_MAP[pair.toId]?.name ?? pair.toId;
                      return (
                        <div
                          key={`${pair.fromId}|${pair.toId}`}
                          className="rounded-lg border border-slate-800/90 bg-[#080d17] p-4 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/70 pb-2">
                            <span className="text-sm font-semibold text-slate-100">
                              {fromName} 与 {toName}
                            </span>
                            <span className="text-xs text-slate-400 font-mono tabular-nums">
                              {pair.shortestHops === null
                                ? `${maxHops} 跳内无路径`
                                : `最短 ${pair.shortestHops} 跳`}
                            </span>
                          </div>

                          {pair.paths.length === 0 ? (
                            <p className="text-xs text-slate-500">
                              当前设定下未发现连接路径，可调大“最大跳数”或切换为“无向关联”。
                            </p>
                          ) : (
                            <div className="space-y-3">
                              {pair.paths.slice(0, 3).map((path, pIdx) => (
                                <div key={pIdx} className="space-y-2">
                                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                    <span className="font-mono text-slate-500 mr-1">
                                      路径 {pIdx + 1} ({path.hops} 跳)
                                    </span>
                                    {path.steps.map((step, sIdx) => (
                                      <span key={sIdx} className="inline-flex items-center gap-1.5">
                                        {sIdx === 0 && (
                                          <button
                                            type="button"
                                            onClick={() => onSelectConcept(step.from)}
                                            className="font-medium text-blue-300 hover:underline cursor-pointer"
                                          >
                                            {CONCEPT_MAP[step.from]?.name}
                                          </button>
                                        )}
                                        <span className="inline-flex items-center gap-1 text-slate-400">
                                          <ArrowRight className="h-3 w-3 shrink-0" />
                                          <span className="text-slate-300">{step.relation.label}</span>
                                          <ArrowRight className="h-3 w-3 shrink-0" />
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => onSelectConcept(step.to)}
                                          className="font-medium text-slate-100 hover:text-blue-300 hover:underline cursor-pointer"
                                        >
                                          {CONCEPT_MAP[step.to]?.name}
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                  <div className="pl-3 space-y-1 border-l border-slate-800 text-xs text-slate-400">
                                    {path.steps.map((step, sIdx) => (
                                      <p key={sIdx}>
                                        {CONCEPT_MAP[step.relation.source]?.name} →{' '}
                                        {CONCEPT_MAP[step.relation.target]?.name}：
                                        {step.relation.explanation}
                                      </p>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
