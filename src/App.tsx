import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { BottomDock } from './components/BottomDock';
import { CatalogView } from './components/CatalogView';
import { ConceptDrawer } from './components/ConceptDrawer';
import {
  CosmosCanvas,
  type CameraPresetRequest,
  type HighlightState,
} from './components/CosmosCanvas';
import { LayerRail } from './components/LayerRail';
import { RelationQueryView } from './components/RelationQueryView';
import { SearchModal } from './components/SearchModal';
import { TourCard } from './components/TourCard';
import { CONCEPT_MAP, CONCEPTS, GUIDED_TOUR_STEPS, RELATIONS } from './data';
import type { AppView, CameraPreset, LayerId, LayoutMode } from './types/k8s';
import { analyzeMultiConceptRelations } from './utils/graph';

const STORAGE_BOOKMARKS_KEY = 'k8s_cosmos_bookmarks_v1';
const STORAGE_NOTES_KEY = 'k8s_cosmos_notes_v1';

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('universe');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('layered');
  const [explodeFactor, setExplodeFactor] = useState<number>(0.42);
  const [activeLayerFilter, setActiveLayerFilter] = useState<LayerId | 'all'>('all');
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [layerRailMobileOpen, setLayerRailMobileOpen] = useState<boolean>(false);
  const [cameraPresetRequest, setCameraPresetRequest] = useState<CameraPresetRequest | null>(null);

  const [selectedConceptId, setSelectedConceptId] = useState<string | null>(null);
  const [prioritizeSelected, setPrioritizeSelected] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);

  // Guided tour state (separate from user's saved relationship query)
  const [tourActive, setTourActive] = useState<boolean>(false);
  const [tourStepIndex, setTourStepIndex] = useState<number>(0);
  const [tourAutoPlay, setTourAutoPlay] = useState<boolean>(false);

  // Multi-concept relationship query state
  const [queryConceptIds, setQueryConceptIds] = useState<string[]>([]);
  const [queryDirected, setQueryDirected] = useState<boolean>(false);
  const [queryMaxHops, setQueryMaxHops] = useState<number>(4);

  // Persisted bookmarks and personal notes (localStorage)
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() =>
    readJsonStorage<string[]>(STORAGE_BOOKMARKS_KEY, []),
  );
  const [notesMap, setNotesMap] = useState<Record<string, string>>(() =>
    readJsonStorage<Record<string, string>>(STORAGE_NOTES_KEY, {}),
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_BOOKMARKS_KEY, JSON.stringify(bookmarkedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [bookmarkedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(notesMap));
    } catch {
      // Ignore storage quota errors
    }
  }, [notesMap]);

  const triggerCamera = useCallback(
    (
      preset: CameraPreset,
      opts?: { layerId?: LayerId; conceptId?: string; drawerOffset?: boolean; tourOffset?: boolean },
    ) => {
      setCameraPresetRequest((prev) => ({
        preset,
        layerId: opts?.layerId,
        conceptId: opts?.conceptId,
        drawerOffset: opts?.drawerOffset,
        tourOffset: opts?.tourOffset,
        seq: (prev?.seq ?? 0) + 1,
      }));
    },
    [],
  );

  const applyTourStep = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(GUIDED_TOUR_STEPS.length - 1, index));
      const step = GUIDED_TOUR_STEPS[clamped];
      setTourStepIndex(clamped);
      setLayoutMode('layered');
      setActiveLayerFilter(step.layerFocus);
      setExplodeFactor(step.explode);
      setSelectedConceptId(null);
      setPrioritizeSelected(false);
      if (step.cameraPreset === 'layer' && step.layerFocus !== 'all') {
        triggerCamera('layer', { layerId: step.layerFocus, tourOffset: true });
      } else {
        triggerCamera(step.cameraPreset, { tourOffset: true });
      }
    },
    [triggerCamera],
  );

  const handleStartTour = () => {
    if (tourActive) {
      setTourAutoPlay(false);
      setTourActive(false);
      return;
    }
    setActiveView('universe');
    setTourActive(true);
    setTourAutoPlay(false);
    applyTourStep(0);
  };

  const handleExitTour = useCallback(() => {
    setTourAutoPlay(false);
    setTourActive(false);
    setActiveLayerFilter('all');
    triggerCamera('overview');
  }, [triggerCamera]);

  const handleSelectLayer = useCallback(
    (layer: LayerId | 'all') => {
      setActiveLayerFilter(layer);
      setPrioritizeSelected(false);
      if (tourActive) {
        setTourAutoPlay(false);
      }
      if (layer === 'all') {
        triggerCamera('overview');
      } else {
        setLayoutMode('layered');
        triggerCamera('layer', { layerId: layer });
      }
    },
    [tourActive, triggerCamera],
  );

  // Auto-play progression when guided tour is playing
  useEffect(() => {
    if (!tourActive || !tourAutoPlay) return;
    const timer = window.setInterval(() => {
      setTourStepIndex((prev) => {
        const next = prev + 1;
        if (next >= GUIDED_TOUR_STEPS.length) {
          setTourAutoPlay(false);
          return prev;
        }
        const step = GUIDED_TOUR_STEPS[next];
        setLayoutMode('layered');
        setActiveLayerFilter(step.layerFocus);
        setExplodeFactor(step.explode);
        setSelectedConceptId(null);
        setPrioritizeSelected(false);
        if (step.cameraPreset === 'layer' && step.layerFocus !== 'all') {
          triggerCamera('layer', { layerId: step.layerFocus, tourOffset: true });
        } else {
          triggerCamera(step.cameraPreset, { tourOffset: true });
        }
        return next;
      });
    }, 5500);
    return () => window.clearInterval(timer);
  }, [tourActive, tourAutoPlay, triggerCamera]);

  // Global keyboard shortcuts: Cmd/Ctrl+K search, H toggle dock, arrows in tour, Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
        return;
      }
      if (e.key === 'Escape') {
        if (searchOpen) setSearchOpen(false);
        else if (selectedConceptId) {
          setSelectedConceptId(null);
          setPrioritizeSelected(false);
        } else if (tourActive) {
          handleExitTour();
        }
        return;
      }
      if (!isTyping && tourActive && activeView === 'universe') {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          setTourAutoPlay(false);
          applyTourStep(tourStepIndex + 1);
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setTourAutoPlay(false);
          applyTourStep(tourStepIndex - 1);
          return;
        }
      }
      if (!isTyping && e.key.toLowerCase() === 'h' && activeView === 'universe' && !tourActive) {
        setDockCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    searchOpen,
    selectedConceptId,
    activeView,
    tourActive,
    tourStepIndex,
    applyTourStep,
    handleExitTour,
  ]);

  const queryAnalysis = useMemo(
    () =>
      analyzeMultiConceptRelations(queryConceptIds, {
        directed: queryDirected,
        maxHops: queryMaxHops,
      }),
    [queryConceptIds, queryDirected, queryMaxHops],
  );

  const currentTourStep = tourActive ? GUIDED_TOUR_STEPS[tourStepIndex] : null;

  const highlight: HighlightState = useMemo(
    () => ({
      selectedId: selectedConceptId,
      prioritizeSelected,
      querySelectedIds: queryAnalysis.selectedIds,
      queryBridgeIds: queryAnalysis.bridgeNodes.map((b) => b.conceptId),
      queryDirectEdgeIds: queryAnalysis.directEdges.map((e) => e.id),
      queryIndirectEdgeIds: queryAnalysis.indirectEdges.map((e) => e.id),
      tourHighlightIds: currentTourStep ? currentTourStep.highlightConceptIds : [],
      activeLayerFilter,
    }),
    [selectedConceptId, prioritizeSelected, queryAnalysis, currentTourStep, activeLayerFilter],
  );

  const toggleQueryConcept = (id: string) => {
    setQueryConceptIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleBookmark = (id: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const saveNote = (id: string, text: string) => {
    setNotesMap((prev) => ({ ...prev, [id]: text }));
  };

  const handleOpenRelationsWith = (id: string) => {
    setQueryConceptIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setSelectedConceptId(null);
    setPrioritizeSelected(false);
    setTourActive(false);
    setTourAutoPlay(false);
    setActiveView('relations');
  };

  // Catalog "3D 定位": switch to universe, exit tour, clear conflicting layer filter, spotlight concept & fly camera directly to it
  const handleLocateIn3D = (id: string) => {
    if (!CONCEPT_MAP[id]) return;
    setTourAutoPlay(false);
    setTourActive(false);
    setActiveLayerFilter('all');
    setSelectedConceptId(id);
    setPrioritizeSelected(true);
    setActiveView('universe');
    const isDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
    triggerCamera('concept', { conceptId: id, drawerOffset: isDesktop });
  };

  const handleHighlightIn3D = () => {
    setTourAutoPlay(false);
    setTourActive(false);
    setSelectedConceptId(null);
    setPrioritizeSelected(false);
    setActiveLayerFilter('all');
    setActiveView('universe');
    triggerCamera('overview');
  };

  const handleSelectConceptFromCanvas = (id: string) => {
    setSelectedConceptId(id);
    setPrioritizeSelected(queryConceptIds.length === 0);
  };

  const handleClearSelection = () => {
    setSelectedConceptId(null);
    setPrioritizeSelected(false);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0b111c] text-slate-100">
      {/* Clean 3-Zone Top Header */}
      <header className="fixed top-0 left-0 right-0 z-40 h-[60px] flex items-center justify-between gap-2 sm:gap-8 px-3 sm:px-6 border-b border-slate-800/90 bg-[#0b111c]/95">
        <button
          type="button"
          onClick={() => setActiveView('universe')}
          className="text-[15px] sm:text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0 cursor-pointer hover:text-blue-300 transition-colors"
        >
          K8s 概念宇宙
        </button>

        <nav aria-label="主视图切换" className="flex items-center gap-3 sm:gap-7 text-[13px] sm:text-sm font-medium min-w-0">
          {(
            [
              { id: 'universe', label: '3D 宇宙' },
              { id: 'catalog', label: '体系索引' },
              {
                id: 'relations',
                label: queryConceptIds.length > 0 ? `关系查询 (${queryConceptIds.length})` : '关系查询',
              },
            ] as Array<{ id: AppView; label: string }>
          ).map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
                  active
                    ? 'text-white border-blue-500'
                    : 'text-slate-400 border-transparent hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="快速搜索概念"
            className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-[#0f1726] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500/70 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">搜索概念</span>
          </button>
        </div>
      </header>

      {/* Main Viewport Layer */}
      {activeView === 'universe' && (
        <div className="h-full w-full pt-[60px]">
          <CosmosCanvas
            layoutMode={layoutMode}
            explodeFactor={explodeFactor}
            showLabels={showLabels}
            cameraPresetRequest={cameraPresetRequest}
            highlight={highlight}
            onSelectConcept={handleSelectConceptFromCanvas}
            onClearSelection={handleClearSelection}
          />

          {/* Discreet top-left context caption positioned cleanly above the left rail */}
          <div className="pointer-events-none fixed top-[74px] left-4 z-10 text-xs text-slate-400 hidden md:block">
            <span className="tabular-nums">{CONCEPTS.length}</span> 个概念
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums">{RELATIONS.length}</span> 条关系
          </div>

          {/* Left 7-layer quick focus rail + guided tour trigger */}
          <LayerRail
            activeLayer={activeLayerFilter}
            onSelectLayer={handleSelectLayer}
            tourActive={tourActive}
            onStartTour={handleStartTour}
            mobileOpen={layerRailMobileOpen}
            onToggleMobile={() => setLayerRailMobileOpen((v) => !v)}
          />

          {tourActive ? (
            <TourCard
              steps={GUIDED_TOUR_STEPS}
              currentIndex={tourStepIndex}
              autoPlay={tourAutoPlay}
              drawerOpen={Boolean(selectedConceptId)}
              onStepChange={(idx) => {
                setTourAutoPlay(false);
                applyTourStep(idx);
              }}
              onToggleAutoPlay={() => setTourAutoPlay((v) => !v)}
              onExit={handleExitTour}
              onSelectConcept={(id) => {
                setTourAutoPlay(false);
                setSelectedConceptId(id);
                setPrioritizeSelected(true);
              }}
            />
          ) : (
            <BottomDock
              collapsed={dockCollapsed}
              onToggleCollapsed={() => setDockCollapsed((v) => !v)}
              layoutMode={layoutMode}
              onChangeLayout={setLayoutMode}
              explodeFactor={explodeFactor}
              onChangeExplode={setExplodeFactor}
              showLabels={showLabels}
              onToggleLabels={() => setShowLabels((v) => !v)}
              onCameraPreset={(preset) => triggerCamera(preset)}
              activeQueryCount={queryConceptIds.length}
              onClearQuery={() => {
                setQueryConceptIds([]);
                setPrioritizeSelected(false);
              }}
              drawerOpen={Boolean(selectedConceptId)}
            />
          )}
        </div>
      )}

      {activeView === 'catalog' && (
        <CatalogView
          queryConceptIds={queryConceptIds}
          bookmarkedIds={bookmarkedIds}
          onSelectConcept={(id) => setSelectedConceptId(id)}
          onLocateIn3D={handleLocateIn3D}
          onToggleQueryConcept={toggleQueryConcept}
        />
      )}

      {activeView === 'relations' && (
        <RelationQueryView
          selectedIds={queryConceptIds}
          onChangeSelectedIds={setQueryConceptIds}
          directed={queryDirected}
          onChangeDirected={setQueryDirected}
          maxHops={queryMaxHops}
          onChangeMaxHops={setQueryMaxHops}
          onSelectConcept={(id) => setSelectedConceptId(id)}
          onHighlightIn3D={handleHighlightIn3D}
        />
      )}

      {/* Contextual Right-Hand Encyclopedia Drawer */}
      <ConceptDrawer
        conceptId={selectedConceptId}
        isInQuery={selectedConceptId ? queryConceptIds.includes(selectedConceptId) : false}
        isBookmarked={selectedConceptId ? bookmarkedIds.includes(selectedConceptId) : false}
        note={selectedConceptId ? notesMap[selectedConceptId] ?? '' : ''}
        onClose={handleClearSelection}
        onSelectConcept={(id) => {
          setSelectedConceptId(id);
          if (activeView === 'universe') {
            setPrioritizeSelected(true);
            const isDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
            triggerCamera('concept', { conceptId: id, drawerOffset: isDesktop });
          }
        }}
        onToggleQueryConcept={toggleQueryConcept}
        onToggleBookmark={toggleBookmark}
        onSaveNote={saveNote}
        onOpenRelationsWith={handleOpenRelationsWith}
      />

      {/* Quick Search Modal */}
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectConcept={(id) => {
          setSelectedConceptId(id);
          if (activeView === 'universe') {
            setPrioritizeSelected(true);
            setActiveLayerFilter('all');
            const isDesktop = typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
            triggerCamera('concept', { conceptId: id, drawerOffset: isDesktop });
          }
        }}
        onAddToQuery={toggleQueryConcept}
      />
    </div>
  );
}
