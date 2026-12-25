import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { LAYER_MAP } from '../data';
import { searchConcepts } from '../utils/graph';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectConcept: (id: string) => void;
  onAddToQuery: (id: string) => void;
}

export function SearchModal({ open, onClose, onSelectConcept, onAddToQuery }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo(() => searchConcepts(query).slice(0, 14), [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 pt-[12vh] px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="快速搜索 Kubernetes 概念"
        className="w-full max-w-xl rounded-xl border border-slate-700/80 bg-[#0f1726] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-3">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && results[0]) {
                onSelectConcept(results[0].id);
                onClose();
              }
            }}
            placeholder="搜索概念名、英文或缩写（如 po、deploy、svc、sts、cm、netpol）..."
            className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭搜索"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="k8s-scroll max-h-[58vh] overflow-y-auto divide-y divide-slate-800/70">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-slate-400">
              未找到匹配「{query}」的概念，可尝试英文缩写（如 pvc、hpa、rbac）或核心关键词。
            </div>
          ) : (
            results.map((c) => {
              const layer = LAYER_MAP[c.layer];
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-800/50 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectConcept(c.id);
                      onClose();
                    }}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span style={{ color: layer.color }} className="font-medium shrink-0">
                        {layer.name}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono truncate">{c.englishName}</span>
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-slate-100">{c.name}</div>
                    <div className="mt-0.5 text-xs text-slate-400 truncate">{c.summary}</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onAddToQuery(c.id);
                    }}
                    aria-label={`将 ${c.name} 加入关系查询`}
                    title="加入关系查询"
                    className="flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-blue-600 hover:border-blue-500 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>查询</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
