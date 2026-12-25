import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Copy,
  GitBranch,
  Plus,
  X,
} from 'lucide-react';
import { CONCEPT_MAP, LAYER_MAP, RELATION_TYPE_MAP } from '../data';
import { getDirectNeighbors } from '../utils/graph';

interface ConceptDrawerProps {
  conceptId: string | null;
  isInQuery: boolean;
  isBookmarked: boolean;
  note: string;
  onClose: () => void;
  onSelectConcept: (id: string) => void;
  onToggleQueryConcept: (id: string) => void;
  onToggleBookmark: (id: string) => void;
  onSaveNote: (id: string, text: string) => void;
  onOpenRelationsWith: (id: string) => void;
}

export function ConceptDrawer({
  conceptId,
  isInQuery,
  isBookmarked,
  note,
  onClose,
  onSelectConcept,
  onToggleQueryConcept,
  onToggleBookmark,
  onSaveNote,
  onOpenRelationsWith,
}: ConceptDrawerProps) {
  const [copied, setCopied] = useState(false);

  if (!conceptId) return null;
  const concept = CONCEPT_MAP[conceptId];
  if (!concept) return null;

  const renderInlineCode = (text: string) => {
    const parts = text.split(/(`[^`]+`)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return (
          <code
            key={idx}
            className="font-mono text-[12px] text-sky-200 bg-slate-800/90 px-1 py-0.5 rounded mx-0.5"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  const layer = LAYER_MAP[concept.layer];
  const neighbors = getDirectNeighbors(concept.id);
  const outgoing = neighbors.filter((n) => n.direction === 'outgoing');
  const incoming = neighbors.filter((n) => n.direction === 'incoming');

  const handleCopyYaml = async () => {
    if (!concept.yamlSnippet) return;
    try {
      await navigator.clipboard.writeText(concept.yamlSnippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API may be unavailable in restricted frames
    }
  };

  return (
    <aside
      aria-label={`${concept.name} 概念详情`}
      className="fixed top-[60px] right-0 bottom-0 z-30 w-full max-w-[460px] border-l border-slate-700/70 bg-[#0d1422] flex flex-col shadow-2xl"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
            <span style={{ color: layer.color }} className="font-medium">
              {layer.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-400 truncate">{concept.englishName}</span>
          </div>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-50 leading-snug">
            {concept.name}
          </h2>
          <p className="mt-1 text-xs text-slate-300">{concept.role}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="关闭概念详情"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors shrink-0 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Action toolbar */}
      <div className="flex items-center gap-2 border-b border-slate-800/80 px-5 py-2.5">
        <button
          type="button"
          onClick={() => onToggleQueryConcept(concept.id)}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isInQuery
              ? 'bg-blue-600 text-white hover:bg-blue-500'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          {isInQuery ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          <span>{isInQuery ? '已在关系查询中' : '加入关系查询'}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenRelationsWith(concept.id)}
          className="flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <GitBranch className="h-3.5 w-3.5" />
          <span>探索关系网</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleBookmark(concept.id)}
          aria-pressed={isBookmarked}
          aria-label={isBookmarked ? '取消收藏' : '收藏此概念'}
          className={`ml-auto flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isBookmarked
              ? 'bg-amber-500/20 text-amber-300'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" />
          <span>{isBookmarked ? '已收藏' : '收藏'}</span>
        </button>
      </div>

      {/* Scrollable Knowledge Content */}
      <div className="k8s-scroll flex-1 overflow-y-auto px-5 py-5 space-y-6">
        <p className="text-sm leading-relaxed text-slate-200">{renderInlineCode(concept.summary)}</p>

        {/* 1. 是什么 */}
        <section className="space-y-2 border-t border-slate-800/80 pt-4">
          <h3 className="text-sm font-semibold text-blue-300 flex items-center gap-2">
            <span>01. 是什么</span>
            <span className="text-xs font-normal text-slate-500">What</span>
          </h3>
          <p className="text-sm leading-relaxed text-slate-300">{renderInlineCode(concept.what)}</p>
        </section>

        {/* 2. 为什么 */}
        <section className="space-y-2 border-t border-slate-800/80 pt-4">
          <h3 className="text-sm font-semibold text-amber-300 flex items-center gap-2">
            <span>02. 为什么</span>
            <span className="text-xs font-normal text-slate-500">Why</span>
          </h3>
          <p className="text-sm leading-relaxed text-slate-300">{renderInlineCode(concept.why)}</p>
        </section>

        {/* 3. 怎么样 */}
        <section className="space-y-2 border-t border-slate-800/80 pt-4">
          <h3 className="text-sm font-semibold text-emerald-300 flex items-center gap-2">
            <span>03. 怎么样</span>
            <span className="text-xs font-normal text-slate-500">How</span>
          </h3>
          <p className="text-sm leading-relaxed text-slate-300">{renderInlineCode(concept.how)}</p>
        </section>

        {/* Key takeaways */}
        <section className="space-y-2.5 border-t border-slate-800/80 pt-4">
          <h3 className="text-xs font-semibold text-slate-200">核心速记要点</h3>
          <ul className="space-y-1.5 text-sm text-slate-300">
            {concept.keyPoints.map((kp, i) => (
              <li key={i} className="flex items-start gap-2 leading-relaxed">
                <span className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                  {i + 1}.
                </span>
                <span>{renderInlineCode(kp)}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* YAML / CLI snippet */}
        {concept.yamlSnippet && (
          <section className="space-y-2 border-t border-slate-800/80 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-200">参考清单 / 排障命令</h3>
              <button
                type="button"
                onClick={handleCopyYaml}
                className="flex items-center gap-1 rounded px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors cursor-pointer"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? '已复制' : '复制'}</span>
              </button>
            </div>
            <pre className="k8s-scroll overflow-x-auto rounded-lg border border-slate-800 bg-[#080d17] p-3 text-xs leading-relaxed text-slate-200">
              <code>{concept.yamlSnippet}</code>
            </pre>
          </section>
        )}

        {/* Direct Outgoing Relations */}
        {outgoing.length > 0 && (
          <section className="space-y-2.5 border-t border-slate-800/80 pt-4">
            <h3 className="text-xs font-semibold text-slate-200">
              作用 / 依赖目标 ({outgoing.length})
            </h3>
            <div className="divide-y divide-slate-800/70">
              {outgoing.map((n) => {
                const relMeta = RELATION_TYPE_MAP[n.relation.type];
                return (
                  <button
                    key={n.relation.id}
                    type="button"
                    onClick={() => onSelectConcept(n.concept.id)}
                    className="w-full py-2.5 text-left hover:bg-slate-800/50 rounded-md px-2 -mx-2 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-slate-100">
                        <ArrowRight className="h-3 w-3 text-slate-400 shrink-0" />
                        <span>{n.concept.name}</span>
                      </span>
                      <span style={{ color: relMeta.color }} className="shrink-0">
                        {n.relation.label}
                      </span>
                    </div>
                    <p className="mt-1 pl-4 text-xs text-slate-400 leading-relaxed">
                      {renderInlineCode(n.relation.explanation)}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Direct Incoming Relations */}
        {incoming.length > 0 && (
          <section className="space-y-2.5 border-t border-slate-800/80 pt-4">
            <h3 className="text-xs font-semibold text-slate-200">
              被以下概念关联 ({incoming.length})
            </h3>
            <div className="divide-y divide-slate-800/70">
              {incoming.map((n) => {
                const relMeta = RELATION_TYPE_MAP[n.relation.type];
                return (
                  <button
                    key={n.relation.id}
                    type="button"
                    onClick={() => onSelectConcept(n.concept.id)}
                    className="w-full py-2.5 text-left hover:bg-slate-800/50 rounded-md px-2 -mx-2 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-slate-100">
                        <ArrowLeft className="h-3 w-3 text-slate-400 shrink-0" />
                        <span>{n.concept.name}</span>
                      </span>
                      <span style={{ color: relMeta.color }} className="shrink-0">
                        {n.relation.label}
                      </span>
                    </div>
                    <p className="mt-1 pl-4 text-xs text-slate-400 leading-relaxed">
                      {renderInlineCode(n.relation.explanation)}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Local personal note */}
        <section className="space-y-2 border-t border-slate-800/80 pt-4 pb-6">
          <label htmlFor="concept-note" className="block text-xs font-semibold text-slate-200">
            我的学习笔记（自动保存在本地）
          </label>
          <textarea
            id="concept-note"
            value={note}
            onChange={(e) => onSaveNote(concept.id, e.target.value)}
            rows={3}
            placeholder="记录生产排障经验、架构权衡或面试要点..."
            className="w-full rounded-lg border border-slate-700/80 bg-[#080d17] px-3 py-2 text-xs leading-relaxed text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </section>
      </div>
    </aside>
  );
}
