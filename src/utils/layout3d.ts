import { CONCEPTS, LAYER_MAP, LAYERS } from '../data';
import type { K8sConcept, LayerId, LayoutMode, Vec3Tuple } from '../types/k8s';

interface NodeAnchor {
  layerId: LayerId;
  ringX: number;
  ringZ: number;
  localY: number;
  galaxyX: number;
  galaxyY: number;
  galaxyZ: number;
}

const LAYER_ORDER_RADIUS: Record<LayerId, { inner: number; outer: number; plateRadius: number }> = {
  'control-plane': { inner: 0, outer: 4.1, plateRadius: 5.8 },
  'security-governance': { inner: 3.1, outer: 5.1, plateRadius: 6.4 },
  networking: { inner: 2.9, outer: 5.2, plateRadius: 6.8 },
  workloads: { inner: 2.5, outer: 5.4, plateRadius: 7.0 },
  'storage-config': { inner: 3.0, outer: 4.9, plateRadius: 6.3 },
  'node-runtime': { inner: 2.8, outer: 4.6, plateRadius: 6.0 },
  extensibility: { inner: 2.8, outer: 4.0, plateRadius: 5.4 },
};

export function getLayerPlateRadius(layerId: LayerId): number {
  return LAYER_ORDER_RADIUS[layerId]?.plateRadius ?? 6.0;
}

function buildAnchors(concepts: K8sConcept[]): Record<string, NodeAnchor> {
  const byLayer = new Map<LayerId, K8sConcept[]>();
  for (const layer of LAYERS) {
    byLayer.set(layer.id, []);
  }
  for (const c of concepts) {
    byLayer.get(c.layer)?.push(c);
  }

  const anchors: Record<string, NodeAnchor> = {};

  for (const layer of LAYERS) {
    const items = byLayer.get(layer.id) ?? [];
    const cfg = LAYER_ORDER_RADIUS[layer.id];

    // Put core hub of control plane (kube-apiserver) or workloads (pod) at center
    const centerItem =
      layer.id === 'control-plane'
        ? items.find((i) => i.id === 'kube-apiserver')
        : layer.id === 'workloads'
          ? items.find((i) => i.id === 'pod')
          : layer.id === 'networking'
            ? items.find((i) => i.id === 'service')
            : undefined;

    const ringItems = centerItem ? items.filter((i) => i.id !== centerItem.id) : items;

    if (centerItem) {
      anchors[centerItem.id] = {
        layerId: layer.id,
        ringX: 0,
        ringZ: 0,
        localY: 0,
        galaxyX: layer.id === 'control-plane' ? 0 : layer.id === 'workloads' ? 4.4 : -4.4,
        galaxyY: layer.id === 'control-plane' ? 0 : layer.id === 'workloads' ? -0.6 : 1.1,
        galaxyZ: layer.id === 'control-plane' ? 0 : layer.id === 'workloads' ? 2.8 : -2.6,
      };
    }

    const count = ringItems.length;
    const angleOffset = layer.order * 0.52;

    ringItems.forEach((item, idx) => {
      const angle = angleOffset + (idx / Math.max(count, 1)) * Math.PI * 2;
      const r = cfg.outer > 0 ? cfg.outer : 3.8;
      const ringX = Math.cos(angle) * r;
      const ringZ = Math.sin(angle) * r;
      const localY = idx % 2 === 0 ? 0.14 : -0.14;

      // Galaxy spherical shell distribution keyed by layer sector
      const sectorAngle = (layer.order / LAYERS.length) * Math.PI * 2;
      const subAngle = (idx / Math.max(count, 1)) * Math.PI * 2;
      const orbitBase = layer.id === 'control-plane' ? 5.2 : 8.5 + (layer.order % 3) * 1.9;
      const gX = Math.cos(sectorAngle) * (orbitBase * 0.62) + Math.cos(subAngle) * 3.1;
      const gZ = Math.sin(sectorAngle) * (orbitBase * 0.62) + Math.sin(subAngle) * 3.1;
      const gY = (Math.sin(subAngle + layer.order) * 2.8) + (3 - layer.order) * 0.95;

      anchors[item.id] = {
        layerId: layer.id,
        ringX,
        ringZ,
        localY,
        galaxyX: gX,
        galaxyY: gY,
        galaxyZ: gZ,
      };
    });
  }

  return anchors;
}

const NODE_ANCHORS = buildAnchors(CONCEPTS);

export function computeLayerPlateY(layerId: LayerId, explodeFactor: number): number {
  const clamped = Math.max(0, Math.min(1, explodeFactor));
  const meta = LAYER_MAP[layerId];
  const centerIndex = 3; // workloads at index 3 (Y=0)
  const deltaFromCenter = centerIndex - meta.order;
  // Assembled: compact vertical stack (gap 1.55); Exploded: wide architectural spread (gap 3.0)
  // Keeps all 7 layers + internal CAD sub-part separations visible inside one frame
  const gap = 1.55 + clamped * 1.45;
  return deltaFromCenter * gap;
}

export function computeNodePosition(
  conceptId: string,
  mode: LayoutMode,
  explodeFactor: number,
): Vec3Tuple {
  const clamped = Math.max(0, Math.min(1, explodeFactor));
  const anchor = NODE_ANCHORS[conceptId];
  if (!anchor) return { x: 0, y: 0, z: 0 };

  if (mode === 'galaxy') {
    const radialScale = 1 + clamped * 0.58;
    return {
      x: anchor.galaxyX * radialScale,
      y: anchor.galaxyY * (1 + clamped * 0.35),
      z: anchor.galaxyZ * radialScale,
    };
  }

  // Structured layered + exploded view
  const layerY = computeLayerPlateY(anchor.layerId, clamped);
  // Subtle radial pull outward + vertical micro-stagger as explosion increases
  const radialMultiplier = 0.88 + clamped * 0.68;
  const microY = anchor.localY * (0.3 + clamped * 2.4);

  return {
    x: anchor.ringX * radialMultiplier,
    y: layerY + microY,
    z: anchor.ringZ * radialMultiplier,
  };
}

export function getAllNodePositions(mode: LayoutMode, explodeFactor: number): Record<string, Vec3Tuple> {
  const result: Record<string, Vec3Tuple> = {};
  for (const c of CONCEPTS) {
    result[c.id] = computeNodePosition(c.id, mode, explodeFactor);
  }
  return result;
}
