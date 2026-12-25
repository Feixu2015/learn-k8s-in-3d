export type LayerId =
  | 'control-plane'
  | 'node-runtime'
  | 'workloads'
  | 'networking'
  | 'storage-config'
  | 'security-governance'
  | 'extensibility';

export type ArchetypeId =
  | 'api-hub'
  | 'raft-vault'
  | 'engine-turbine'
  | 'node-chassis'
  | 'pod-cluster'
  | 'controller-stack'
  | 'probe-beacon'
  | 'net-prism'
  | 'net-gateway'
  | 'net-shield'
  | 'storage-blade'
  | 'config-capsule'
  | 'policy-frame'
  | 'scale-ring'
  | 'extension-module';

export type RelationType =
  | 'manages'
  | 'depends_on'
  | 'schedules'
  | 'exposes'
  | 'persists'
  | 'configures'
  | 'secures'
  | 'observes'
  | 'extends';

export interface LayerMeta {
  id: LayerId;
  order: number;
  name: string;
  englishName: string;
  color: string;
  hex: number;
  baseY: number;
  description: string;
}

export interface K8sConcept {
  id: string;
  name: string;
  englishName: string;
  aliases: string[];
  layer: LayerId;
  archetype: ArchetypeId;
  isCore?: boolean;
  role: string;
  summary: string;
  what: string;
  why: string;
  how: string;
  keyPoints: string[];
  yamlSnippet?: string;
}

export interface K8sRelation {
  id: string;
  source: string;
  target: string;
  type: RelationType;
  label: string;
  explanation: string;
}

export interface RelationTypeMeta {
  id: RelationType;
  label: string;
  color: string;
}

export type AppView = 'universe' | 'catalog' | 'relations';
export type LayoutMode = 'layered' | 'galaxy';
export type CameraPreset = 'overview' | 'control' | 'runtime' | 'top' | 'reset' | 'layer' | 'concept';

export interface TourStep {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  keyTakeaway: string;
  layerFocus: LayerId | 'all';
  explode: number;
  cameraPreset: CameraPreset;
  highlightConceptIds: string[];
}

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}
