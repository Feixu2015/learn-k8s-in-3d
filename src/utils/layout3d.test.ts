import test from 'node:test';
import assert from 'node:assert/strict';
import { CONCEPTS, LAYERS } from '../data';
import { computeLayerPlateY, computeNodePosition, getAllNodePositions } from './layout3d';

test('exploded view increases vertical spacing between architectural layers monotonically', () => {
  const topAssembled = computeLayerPlateY('control-plane', 0);
  const bottomAssembled = computeLayerPlateY('extensibility', 0);
  const topHalf = computeLayerPlateY('control-plane', 0.5);
  const bottomHalf = computeLayerPlateY('extensibility', 0.5);
  const topFull = computeLayerPlateY('control-plane', 1);
  const bottomFull = computeLayerPlateY('extensibility', 1);

  assert.ok(topHalf - bottomHalf > topAssembled - bottomAssembled);
  assert.ok(topFull - bottomFull > topHalf - bottomHalf);
});

test('nodes in the same layer do not overlap in either assembled or exploded state', () => {
  for (const explode of [0, 0.5, 1]) {
    const pos = getAllNodePositions('layered', explode);
    for (const layer of LAYERS) {
      const layerConcepts = CONCEPTS.filter((c) => c.layer === layer.id);
      for (let i = 0; i < layerConcepts.length; i++) {
        for (let j = i + 1; j < layerConcepts.length; j++) {
          const a = pos[layerConcepts[i].id];
          const b = pos[layerConcepts[j].id];
          const dist = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
          assert.ok(
            dist >= 1.5,
            `Overlap in layer ${layer.id} (explode=${explode}) between ${layerConcepts[i].id} and ${layerConcepts[j].id}: dist=${dist.toFixed(2)}`,
          );
        }
      }
    }
  }
});

test('galaxy mode spreads nodes radially when exploded', () => {
  const p0 = computeNodePosition('deployment', 'galaxy', 0);
  const p1 = computeNodePosition('deployment', 'galaxy', 1);
  const r0 = Math.hypot(p0.x, p0.y, p0.z);
  const r1 = Math.hypot(p1.x, p1.y, p1.z);
  assert.ok(r1 > r0, `Expected galaxy explode to expand radius: ${r0} -> ${r1}`);
});
