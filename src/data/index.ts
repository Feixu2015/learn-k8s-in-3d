import type { K8sConcept } from '../types/k8s';
import { CONCEPTS_A } from './conceptsA';
import { CONCEPTS_B } from './conceptsB';
import {
  GUIDED_TOUR_STEPS,
  LAYER_MAP,
  LAYERS,
  PRESET_QUERIES,
  RELATION_TYPE_MAP,
  RELATION_TYPES,
} from './k8sMeta';
import { RELATIONS } from './k8sRelations';

export const CONCEPTS: K8sConcept[] = [...CONCEPTS_A, ...CONCEPTS_B];

export const CONCEPT_MAP: Record<string, K8sConcept> = CONCEPTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, K8sConcept>,
);

export {
  LAYERS,
  LAYER_MAP,
  RELATION_TYPES,
  RELATION_TYPE_MAP,
  PRESET_QUERIES,
  GUIDED_TOUR_STEPS,
  RELATIONS,
};
