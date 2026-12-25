import type { LayerId, LayerMeta, RelationType, RelationTypeMeta, TourStep } from '../types/k8s';

export const LAYERS: LayerMeta[] = [
  {
    id: 'control-plane',
    order: 0,
    name: '控制平面',
    englishName: 'Control Plane',
    color: '#3b82f6',
    hex: 0x3b82f6,
    baseY: 6.6,
    description: '集群大脑：统一 API 入口、强一致状态存储、调度决策与控制循环。',
  },
  {
    id: 'security-governance',
    order: 1,
    name: '安全与治理',
    englishName: 'Security & Governance',
    color: '#f43f5e',
    hex: 0xf43f5e,
    baseY: 4.4,
    description: '多租户隔离、身份鉴权、配额约束、弹性伸缩与可用性保护。',
  },
  {
    id: 'networking',
    order: 2,
    name: '网络与发现',
    englishName: 'Networking & Discovery',
    color: '#f59e0b',
    hex: 0xf59e0b,
    baseY: 2.2,
    description: '南北向入口流量、东西向服务发现、DNS 解析、网络插件与安全策略。',
  },
  {
    id: 'workloads',
    order: 3,
    name: '工作负载',
    englishName: 'Workloads',
    color: '#10b981',
    hex: 0x10b981,
    baseY: 0.0,
    description: '声明式应用编排：Pod 原子单元、无状态/有状态/守护/批处理控制器与探针。',
  },
  {
    id: 'storage-config',
    order: 4,
    name: '存储与配置',
    englishName: 'Storage & Config',
    color: '#8b5cf6',
    hex: 0x8b5cf6,
    baseY: -2.2,
    description: '应用配置与敏感信息解耦、持久化卷抽象、动态供应与 CSI 驱动。',
  },
  {
    id: 'node-runtime',
    order: 5,
    name: '节点与运行时',
    englishName: 'Node & Runtime',
    color: '#06b6d4',
    hex: 0x06b6d4,
    baseY: -4.4,
    description: '工作节点数据面：kubelet 代理、kube-proxy 转发、容器运行时与内核隔离。',
  },
  {
    id: 'extensibility',
    order: 6,
    name: '扩展与运维',
    englishName: 'Extensibility & Ops',
    color: '#14b8a6',
    hex: 0x14b8a6,
    baseY: -6.6,
    description: '用声明式原语扩展 Kubernetes：标签选择器、CRD、Operator 与 Helm 包管理。',
  },
];

export const LAYER_MAP: Record<LayerId, LayerMeta> = LAYERS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<LayerId, LayerMeta>,
);

export const RELATION_TYPES: RelationTypeMeta[] = [
  { id: 'manages', label: '管理 / 控制', color: '#3b82f6' },
  { id: 'depends_on', label: '依赖 / 基于', color: '#94a3b8' },
  { id: 'schedules', label: '调度 / 绑定', color: '#06b6d4' },
  { id: 'exposes', label: '暴露 / 路由', color: '#f59e0b' },
  { id: 'persists', label: '挂载 / 持久化', color: '#8b5cf6' },
  { id: 'configures', label: '注入 / 配置', color: '#10b981' },
  { id: 'secures', label: '鉴权 / 隔离', color: '#f43f5e' },
  { id: 'observes', label: '监听 / 探测', color: '#38bdf8' },
  { id: 'extends', label: '扩展 / 实现', color: '#14b8a6' },
];

export const RELATION_TYPE_MAP: Record<RelationType, RelationTypeMeta> = RELATION_TYPES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<RelationType, RelationTypeMeta>,
);

export interface PresetQuery {
  id: string;
  label: string;
  description: string;
  conceptIds: string[];
}

export const PRESET_QUERIES: PresetQuery[] = [
  {
    id: 'yaml-to-running',
    label: '从 YAML 到容器运行',
    description: '追踪部署一次无状态应用从提交到落地的完整控制链。',
    conceptIds: ['deployment', 'kube-apiserver', 'etcd', 'kube-scheduler', 'kubelet', 'container'],
  },
  {
    id: 'traffic-chain',
    label: '外部流量如何抵达 Pod',
    description: '梳理南北向流量经入口、服务发现到容器的间接链路。',
    conceptIds: ['ingress', 'service', 'endpoints-slice', 'kube-proxy', 'pod'],
  },
  {
    id: 'stateful-storage',
    label: '有状态存储闭环',
    description: '查看 StatefulSet 与持久化卷动态供应的完整依赖关系。',
    conceptIds: ['statefulset', 'pvc', 'pv', 'storageclass', 'csi'],
  },
  {
    id: 'security-rbac',
    label: '身份鉴权与隔离',
    description: '分析多租户隔离、准入控制、RBAC 与运行时权限关系。',
    conceptIds: ['namespace', 'service-account', 'rbac', 'admission-controller', 'pod'],
  },
  {
    id: 'cross-layer-trio',
    label: '三跨层桥接发现',
    description: '选择 Deployment、Ingress 与 PVC，自动发现连接它们的隐藏枢纽。',
    conceptIds: ['deployment', 'ingress', 'pvc'],
  },
];

export const GUIDED_TOUR_STEPS: TourStep[] = [
  {
    id: 'tour-overview',
    title: '全景总览：声明式编排宇宙',
    subtitle: '先看全局分工，再逐层深入',
    description: 'Kubernetes 按 7 个职责层解耦：顶层做决策与治理，中间编排应用、网络与存储，底层在节点上真正运行容器，并以可扩展机制持续演进。',
    keyTakeaway: '核心范式：你只需声明“期望状态”，控制循环持续消除实际与期望的偏差。',
    layerFocus: 'all',
    explode: 0.42,
    cameraPreset: 'overview',
    highlightConceptIds: ['kube-apiserver', 'etcd', 'deployment', 'pod', 'service', 'kubelet'],
  },
  {
    id: 'tour-control-plane',
    title: '控制平面：集群大脑中枢',
    subtitle: '所有状态变更必经 API Server',
    description: 'API Server 是唯一读写入口，将集群真相持久化到 etcd；Controller Manager 负责维持副本与期望状态，Scheduler 决定新建 Pod 落到哪台节点。',
    keyTakeaway: '松耦合设计：组件彼此不直接调用，全部通过 Watch API Server 协作。',
    layerFocus: 'control-plane',
    explode: 0.52,
    cameraPreset: 'layer',
    highlightConceptIds: ['kube-apiserver', 'etcd', 'kube-scheduler', 'kube-controller-manager'],
  },
  {
    id: 'tour-workloads',
    title: '工作负载：声明应用运行形态',
    subtitle: 'Pod 是最小原子，控制器赋予自愈能力',
    description: '生产环境很少直接创建裸 Pod，而是通过 Deployment、ReplicaSet 管理无状态副本与滚动更新，用 StatefulSet 管理有状态实例与稳定标识。',
    keyTakeaway: '控制器层级：Deployment → ReplicaSet → Pod → 容器。',
    layerFocus: 'workloads',
    explode: 0.48,
    cameraPreset: 'layer',
    highlightConceptIds: ['deployment', 'replicaset', 'pod', 'statefulset'],
  },
  {
    id: 'tour-node-runtime',
    title: '节点与运行时：算力最终落地',
    subtitle: '从调度结果到 Linux 内核隔离进程',
    description: 'kubelet 在每个 Node 上接收调度指令，调用符合 CRI 的容器运行时拉起容器，底层依赖 Linux cgroups 与 namespaces 实现资源配额与视图隔离。',
    keyTakeaway: '容器本质上只是受内核限制与隔离的宿主机进程。',
    layerFocus: 'node-runtime',
    explode: 0.48,
    cameraPreset: 'layer',
    highlightConceptIds: ['node', 'kubelet', 'container-runtime', 'container', 'cgroups-namespaces'],
  },
  {
    id: 'tour-networking',
    title: '网络与发现：打通流量脉络',
    subtitle: 'Pod IP 会变，Service 给出稳定入口',
    description: '外部流量经 Ingress 进入集群，Service 通过 EndpointSlice 追踪健康 Pod 列表，kube-proxy 维护节点转发规则，CoreDNS 提供集群内域名解析。',
    keyTakeaway: '服务发现解耦了调用方与易逝 Pod 的真实 IP。',
    layerFocus: 'networking',
    explode: 0.48,
    cameraPreset: 'layer',
    highlightConceptIds: ['ingress', 'service', 'endpoints-slice', 'kube-proxy', 'coredns'],
  },
  {
    id: 'tour-storage-config',
    title: '存储与配置：状态与代码解耦',
    subtitle: '同一镜像可无缝跑在任意环境',
    description: 'ConfigMap 与 Secret 将配置和密钥从镜像剥离；有状态数据通过 PVC 向 StorageClass 申请动态 PV，并由 CSI 驱动挂载进 Pod。',
    keyTakeaway: 'PVC 声明需求，PV 承载资源，StorageClass 实现按需自动供应。',
    layerFocus: 'storage-config',
    explode: 0.48,
    cameraPreset: 'layer',
    highlightConceptIds: ['pvc', 'pv', 'storageclass', 'csi', 'configmap', 'secret'],
  },
  {
    id: 'tour-security-ext',
    title: '安全治理与生态扩展',
    subtitle: '多租户防线与声明式自演进',
    description: 'Namespace 划分隔离边界，RBAC 精确授权谁能操作何种资源，HPA 自动弹性伸缩；底层 CRD、Operator 与 Helm 让平台能够按业务原语持续扩展。',
    keyTakeaway: 'K8s 不仅能编排容器，更是可扩展的云原生控制平面底座。',
    layerFocus: 'security-governance',
    explode: 0.52,
    cameraPreset: 'layer',
    highlightConceptIds: ['namespace', 'rbac', 'hpa', 'crd', 'operator', 'helm'],
  },
];
