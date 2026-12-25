import test from 'node:test';
import assert from 'node:assert/strict';
import { CONCEPT_MAP, CONCEPTS, RELATIONS } from '../data';
import { analyzeMultiConceptRelations, findPathsBetween, searchConcepts } from './graph';

test('knowledge graph integrity: unique IDs, valid endpoints, complete what/why/how', () => {
  const ids = new Set<string>();
  assert.ok(CONCEPTS.length >= 45, `Expected at least 45 concepts, got ${CONCEPTS.length}`);

  for (const c of CONCEPTS) {
    assert.ok(!ids.has(c.id), `Duplicate concept id: ${c.id}`);
    ids.add(c.id);
    assert.ok(c.what.trim().length > 20, `${c.id} missing substantial "what"`);
    assert.ok(c.why.trim().length > 20, `${c.id} missing substantial "why"`);
    assert.ok(c.how.trim().length > 20, `${c.id} missing substantial "how"`);
  }

  for (const r of RELATIONS) {
    assert.ok(CONCEPT_MAP[r.source], `Edge ${r.id} has unknown source: ${r.source}`);
    assert.ok(CONCEPT_MAP[r.target], `Edge ${r.id} has unknown target: ${r.target}`);
    assert.notEqual(r.source, r.target, `Self-loop on ${r.source}`);
  }
});

test('searchConcepts finds concepts by alias and filters by layer', () => {
  const svcHits = searchConcepts('svc');
  assert.equal(svcHits[0]?.id, 'service');

  const stsHits = searchConcepts('sts', 'workloads');
  assert.equal(stsHits[0]?.id, 'statefulset');

  const emptyCross = searchConcepts('ingress', 'storage-config');
  assert.ok(emptyCross.every((c) => c.layer === 'storage-config'));
});

test('findPathsBetween detects direct and multi-hop indirect paths', () => {
  const direct = findPathsBetween('deployment', 'replicaset', { directed: true, maxHops: 2 });
  assert.ok(direct.length > 0);
  assert.equal(direct[0].hops, 1);
  assert.equal(direct[0].isDirect, true);

  const indirect = findPathsBetween('ingress', 'container', { directed: true, maxHops: 5 });
  assert.ok(indirect.length > 0, 'Expected indirect path from ingress to container');
  assert.ok(indirect[0].hops >= 2);
  assert.equal(indirect[0].nodes[0], 'ingress');
  assert.equal(indirect[0].nodes[indirect[0].nodes.length - 1], 'container');
});

test('analyzeMultiConceptRelations works for 1, 2, and 3+ arbitrary concepts', () => {
  const one = analyzeMultiConceptRelations(['pod']);
  assert.equal(one.selectedIds.length, 1);
  assert.ok(one.egoNeighbors.length >= 5);
  assert.ok(one.twoHopIds.length >= 3);

  const three = analyzeMultiConceptRelations(['deployment', 'ingress', 'pvc'], {
    directed: false,
    maxHops: 4,
  });
  assert.equal(three.selectedIds.length, 3);
  assert.equal(three.pairs.length, 3); // C(3,2)
  assert.ok(three.bridgeNodes.length > 0, 'Expected bridge concepts connecting deployment/ingress/pvc');
  assert.ok(three.subgraphNodeIds.includes('pod'), 'Pod should bridge deployment, ingress, and pvc');
});
