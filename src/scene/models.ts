import type * as THREE from 'three';
import type { ArchetypeId } from '../types/k8s';
import { buildControlNodeWorkloadModel } from './buildersControlNodeWorkloads';
import { buildNetStorageSecExtModel } from './buildersNetStorageSecExt';
import {
  createModelContext,
  disposeSharedGeometries,
  type BuiltConceptModel,
} from './modelKit';

export type { BuiltConceptModel };
export { disposeSharedGeometries };

/**
 * Builds a unique, semantically expressive Precision Cloud Hardware PBR 3D assembly
 * for every Kubernetes concept across all 7 architectural layers.
 */
export function buildConceptModel(
  conceptId: string,
  _archetype: ArchetypeId,
  accentHex: number,
  isCore: boolean,
  bumpMap: THREE.CanvasTexture,
): BuiltConceptModel {
  const { kit, finalize } = createModelContext(conceptId, accentHex, isCore, bumpMap);

  const built =
    buildControlNodeWorkloadModel(conceptId, kit) ||
    buildNetStorageSecExtModel(conceptId, kit);

  if (!built) {
    // Clean modular hardware fallback for any future concept
    kit.addHex(kit.hull, [0, -0.26, 0], 0.52, 0.14, [0, 0, 0], [0, -0.22, 0]);
    kit.addBox(kit.metal, [0, 0.04, 0], [0.56, 0.36, 0.56], [0, Math.PI / 4, 0], [0, 0.08, 0]);
    kit.add(kit.g.octa, kit.glow, [0, 0.36, 0], [0.28, 0.28, 0.28], [0, 0, 0], [0, 0.44, 0]);
  }

  return finalize();
}
