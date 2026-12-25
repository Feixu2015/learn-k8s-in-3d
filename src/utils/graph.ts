import { CONCEPT_MAP, CONCEPTS, RELATIONS } from '../data';
import type { K8sConcept, K8sRelation, LayerId } from '../types/k8s';

export interface NeighborEntry {
  direction: 'outgoing' | 'incoming';
  relation: K8sRelation;
  concept: K8sConcept;
}

export interface PathStep {
  from: string;
  to: string;
  relation: K8sRelation;
  reversed: boolean;
}

export interface GraphPath {
  nodes: string[];
  steps: PathStep[];
  hops: number;
  isDirect: boolean;
}

export interface PairwiseAnalysis {
  fromId: string;
  toId: string;
  shortestHops: number | null;
  relationKind: 'direct' | 'indirect' | 'none';
  directRelations: K8sRelation[];
  paths: GraphPath[];
}

export interface BridgeStat {
  conceptId: string;
  hitCount: number;
  pairKeys: string[];
}

export interface MultiRelationResult {
  selectedIds: string[];
  directed: boolean;
  maxHops: number;
  directEdges: K8sRelation[];
  indirectEdges: K8sRelation[];
  subgraphNodeIds: string[];
  bridgeNodes: BridgeStat[];
  pairs: PairwiseAnalysis[];
  egoNeighbors: NeighborEntry[];
  twoHopIds: string[];
}

interface AdjacencyItem {
  nextId: string;
  relation: K8sRelation;
  reversed: boolean;
}

const ADJACENCY_DIRECTED: Record<string, AdjacencyItem[]> = {};
const ADJACENCY_UNDIRECTED: Record<string, AdjacencyItem[]> = {};

for (const c of CONCEPTS) {
  ADJACENCY_DIRECTED[c.id] = [];
  ADJACENCY_UNDIRECTED[c.id] = [];
}

for (const rel of RELATIONS) {
  if (ADJACENCY_DIRECTED[rel.source]) {
    ADJACENCY_DIRECTED[rel.source].push({ nextId: rel.target, relation: rel, reversed: false });
  }
  if (ADJACENCY_UNDIRECTED[rel.source]) {
    ADJACENCY_UNDIRECTED[rel.source].push({ nextId: rel.target, relation: rel, reversed: false });
  }
  if (ADJACENCY_UNDIRECTED[rel.target]) {
    ADJACENCY_UNDIRECTED[rel.target].push({ nextId: rel.source, relation: rel, reversed: true });
  }
}

export function searchConcepts(
  query: string,
  layerFilter: LayerId | 'all' = 'all',
  concepts: K8sConcept[] = CONCEPTS,
): K8sConcept[] {
  const normalized = query.trim().toLowerCase();
  const filtered = layerFilter === 'all' ? concepts : concepts.filter((c) => c.layer === layerFilter);

  if (!normalized) {
    return filtered;
  }

  const scored: Array<{ concept: K8sConcept; score: number }> = [];

  for (const c of filtered) {
    let score = 0;
    const id = c.id.toLowerCase();
    const name = c.name.toLowerCase();
    const en = c.englishName.toLowerCase();
    const aliases = c.aliases.map((a) => a.toLowerCase());

    if (id === normalized || name === normalized || en === normalized || aliases.includes(normalized)) {
      score += 100;
    } else if (
      name.startsWith(normalized) ||
      en.startsWith(normalized) ||
      aliases.some((a) => a.startsWith(normalized))
    ) {
      score += 60;
    } else if (
      name.includes(normalized) ||
      en.includes(normalized) ||
      id.includes(normalized) ||
      aliases.some((a) => a.includes(normalized))
    ) {
      score += 36;
    }

    if (c.role.toLowerCase().includes(normalized)) score += 16;
    if (c.summary.toLowerCase().includes(normalized)) score += 12;
    if (c.what.toLowerCase().includes(normalized)) score += 8;
    if (c.why.toLowerCase().includes(normalized)) score += 6;
    if (c.how.toLowerCase().includes(normalized)) score += 6;
    if (c.keyPoints.some((kp) => kp.toLowerCase().includes(normalized))) score += 8;

    if (score > 0) {
      scored.push({ concept: c, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || (b.concept.isCore ? 1 : 0) - (a.concept.isCore ? 1 : 0));
  return scored.map((s) => s.concept);
}

export function getDirectNeighbors(conceptId: string): NeighborEntry[] {
  const result: NeighborEntry[] = [];
  for (const rel of RELATIONS) {
    if (rel.source === conceptId && CONCEPT_MAP[rel.target]) {
      result.push({ direction: 'outgoing', relation: rel, concept: CONCEPT_MAP[rel.target] });
    } else if (rel.target === conceptId && CONCEPT_MAP[rel.source]) {
      result.push({ direction: 'incoming', relation: rel, concept: CONCEPT_MAP[rel.source] });
    }
  }
  return result;
}

export function findPathsBetween(
  sourceId: string,
  targetId: string,
  options: { directed?: boolean; maxHops?: number; maxPaths?: number } = {},
): GraphPath[] {
  if (sourceId === targetId || !CONCEPT_MAP[sourceId] || !CONCEPT_MAP[targetId]) {
    return [];
  }

  const directed = options.directed ?? false;
  const maxHops = Math.max(1, Math.min(options.maxHops ?? 4, 6));
  const maxPaths = Math.max(1, Math.min(options.maxPaths ?? 5, 10));
  const adj = directed ? ADJACENCY_DIRECTED : ADJACENCY_UNDIRECTED;

  const found: GraphPath[] = [];
  const queue: Array<{ nodes: string[]; steps: PathStep[] }> = [{ nodes: [sourceId], steps: [] }];
  const minDepthSeen = new Map<string, number>();

  while (queue.length > 0 && found.length < maxPaths) {
    const current = queue.shift()!;
    const lastNode = current.nodes[current.nodes.length - 1];
    const depth = current.steps.length;

    if (depth >= maxHops) continue;

    const neighbors = adj[lastNode] ?? [];
    for (const item of neighbors) {
      if (current.nodes.includes(item.nextId)) continue;

      const nextSteps: PathStep[] = [
        ...current.steps,
        {
          from: lastNode,
          to: item.nextId,
          relation: item.relation,
          reversed: item.reversed,
        },
      ];
      const nextNodes = [...current.nodes, item.nextId];

      if (item.nextId === targetId) {
        found.push({
          nodes: nextNodes,
          steps: nextSteps,
          hops: nextSteps.length,
          isDirect: nextSteps.length === 1,
        });
        if (found.length >= maxPaths) break;
        continue;
      }

      const prevMin = minDepthSeen.get(item.nextId);
      const nextDepth = nextSteps.length;
      if (prevMin !== undefined && nextDepth > prevMin + 1) {
        continue;
      }
      if (prevMin === undefined || nextDepth < prevMin) {
        minDepthSeen.set(item.nextId, nextDepth);
      }

      queue.push({ nodes: nextNodes, steps: nextSteps });
    }
  }

  found.sort((a, b) => a.hops - b.hops);
  return found;
}

export function analyzeMultiConceptRelations(
  rawSelectedIds: string[],
  options: { directed?: boolean; maxHops?: number } = {},
): MultiRelationResult {
  const uniqueValid: string[] = [];
  for (const id of rawSelectedIds) {
    if (CONCEPT_MAP[id] && !uniqueValid.includes(id)) {
      uniqueValid.push(id);
    }
  }

  const directed = options.directed ?? false;
  const maxHops = Math.max(1, Math.min(options.maxHops ?? 4, 6));

  if (uniqueValid.length === 0) {
    return {
      selectedIds: [],
      directed,
      maxHops,
      directEdges: [],
      indirectEdges: [],
      subgraphNodeIds: [],
      bridgeNodes: [],
      pairs: [],
      egoNeighbors: [],
      twoHopIds: [],
    };
  }

  if (uniqueValid.length === 1) {
    const id = uniqueValid[0];
    const egoNeighbors = getDirectNeighbors(id);
    const directSet = new Set(egoNeighbors.map((n) => n.concept.id));
    const twoHopSet = new Set<string>();
    const directEdges = egoNeighbors.map((n) => n.relation);
    const indirectEdgeMap = new Map<string, K8sRelation>();

    for (const neighbor of egoNeighbors) {
      const subNeighbors = getDirectNeighbors(neighbor.concept.id);
      for (const sn of subNeighbors) {
        if (sn.concept.id !== id && !directSet.has(sn.concept.id)) {
          twoHopSet.add(sn.concept.id);
          indirectEdgeMap.set(sn.relation.id, sn.relation);
        }
      }
    }

    return {
      selectedIds: uniqueValid,
      directed,
      maxHops,
      directEdges,
      indirectEdges: Array.from(indirectEdgeMap.values()),
      subgraphNodeIds: [id, ...Array.from(directSet)],
      bridgeNodes: [],
      pairs: [],
      egoNeighbors,
      twoHopIds: Array.from(twoHopSet),
    };
  }

  const selectedSet = new Set(uniqueValid);
  const directEdgeMap = new Map<string, K8sRelation>();
  const indirectEdgeMap = new Map<string, K8sRelation>();
  const subgraphNodes = new Set<string>(uniqueValid);
  const bridgeMap = new Map<string, { hitCount: number; pairKeys: Set<string> }>();
  const pairs: PairwiseAnalysis[] = [];

  for (let i = 0; i < uniqueValid.length; i++) {
    for (let j = i + 1; j < uniqueValid.length; j++) {
      const a = uniqueValid[i];
      const b = uniqueValid[j];

      const directRels = RELATIONS.filter((rel) =>
        directed ? rel.source === a && rel.target === b : (rel.source === a && rel.target === b) || (rel.source === b && rel.target === a),
      );
      for (const rel of directRels) {
        directEdgeMap.set(rel.id, rel);
      }

      const pathsForward = findPathsBetween(a, b, { directed, maxHops, maxPaths: 4 });
      const pathsBackward = directed
        ? findPathsBetween(b, a, { directed: true, maxHops, maxPaths: 2 })
        : [];
      const paths = [...pathsForward, ...pathsBackward].sort((p1, p2) => p1.hops - p2.hops);

      const shortestHops = paths.length > 0 ? paths[0].hops : null;
      const relationKind: 'direct' | 'indirect' | 'none' =
        directRels.length > 0 ? 'direct' : shortestHops !== null ? 'indirect' : 'none';

      pairs.push({
        fromId: a,
        toId: b,
        shortestHops,
        relationKind,
        directRelations: directRels,
        paths,
      });

      const pairKey = `${a}|${b}`;
      const bestHops = shortestHops;
      const representativePaths = bestHops === null ? [] : paths.filter((p) => p.hops <= Math.min(bestHops + 1, maxHops)).slice(0, 2);

      for (const p of representativePaths) {
        for (const nodeId of p.nodes) {
          subgraphNodes.add(nodeId);
          if (!selectedSet.has(nodeId)) {
            const entry = bridgeMap.get(nodeId) ?? { hitCount: 0, pairKeys: new Set<string>() };
            entry.hitCount += 1;
            entry.pairKeys.add(pairKey);
            bridgeMap.set(nodeId, entry);
          }
        }
        for (const step of p.steps) {
          if (!directEdgeMap.has(step.relation.id)) {
            indirectEdgeMap.set(step.relation.id, step.relation);
          }
        }
      }
    }
  }

  const bridgeNodes: BridgeStat[] = Array.from(bridgeMap.entries())
    .map(([conceptId, info]) => ({
      conceptId,
      hitCount: info.hitCount,
      pairKeys: Array.from(info.pairKeys),
    }))
    .sort((a, b) => b.pairKeys.length - a.pairKeys.length || b.hitCount - a.hitCount);

  return {
    selectedIds: uniqueValid,
    directed,
    maxHops,
    directEdges: Array.from(directEdgeMap.values()),
    indirectEdges: Array.from(indirectEdgeMap.values()),
    subgraphNodeIds: Array.from(subgraphNodes),
    bridgeNodes,
    pairs,
    egoNeighbors: [],
    twoHopIds: [],
  };
}

export function formatPathChain(path: GraphPath): string {
  return path.steps
    .map((step, idx) => {
      const fromName = CONCEPT_MAP[step.from]?.name ?? step.from;
      const toName = CONCEPT_MAP[step.to]?.name ?? step.to;
      const arrow = step.reversed ? `←[${step.relation.label}]—` : `—[${step.relation.label}]→`;
      return idx === 0 ? `${fromName} ${arrow} ${toName}` : ` ${arrow} ${toName}`;
    })
    .join('');
}
