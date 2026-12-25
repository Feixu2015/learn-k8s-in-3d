import type { K8sConcept } from '../types/k8s';

export const CONCEPTS_A: K8sConcept[] = [
  // ======================== 控制平面 Control Plane (7) ========================
  {
    id: 'kube-apiserver',
    name: 'API Server',
    englishName: 'kube-apiserver',
    aliases: ['apiserver', 'api', 'api-server', '控制入口'],
    layer: 'control-plane',
    archetype: 'api-hub',
    isCore: true,
    role: '唯一 REST API 入口与控制面中枢',
    summary: '所有组件读写集群状态的唯一通道，负责认证、鉴权、准入控制与 etcd 持久化协调。',
    what: 'kube-apiserver 是 Kubernetes 控制平面的前端中枢，对外暴露声明式 RESTful API（支持 JSON/Protobuf 与 Watch 长连接）。它是整个集群中唯一直接连接 etcd 的组件，其余组件（Scheduler、Controller Manager、kubelet、kubectl 等）均通过它读取或变更资源对象。',
    why: '如果允许各组件直接读写底层数据库，就会丢失统一的权限边界、版本校验、并发乐观锁（resourceVersion）和事件通知机制。把所有状态流转收口到无状态的 API Server，既保障了数据一致性与安全审计，又让控制面具备水平扩容能力。',
    how: '每个请求依次经过：TLS 认证 → RBAC/ABAC 鉴权 → Mutating 变更准入 → Schema 校验 → Validating 验证准入 → 写入 etcd 并触发 Watch 事件广播。生产环境通常部署多副本 kube-apiserver 置于四层负载均衡之后，并通过 API Priority and Fairness (APF) 防止突发流量拖垮集群。',
    keyPoints: [
      '无状态设计，可多副本水平扩展',
      '唯一直接读写 etcd 的组件',
      '基于 List-Watch 机制异步解耦其他组件',
      '所有安全审计（Audit Log）的统一锚点',
    ],
    yamlSnippet: `# 查看 API 资源与当前集群版本
kubectl api-resources
kubectl get --raw='/readyz?verbose'`,
  },
  {
    id: 'etcd',
    name: 'etcd',
    englishName: 'etcd',
    aliases: ['kv', 'raft', '数据库', '状态存储'],
    layer: 'control-plane',
    archetype: 'raft-vault',
    isCore: true,
    role: '强一致分布式键值存储',
    summary: '基于 Raft 协议的高可用 KV 数据库，保存 Kubernetes 集群全部期望状态与运行时元数据。',
    what: 'etcd 是一个用 Go 编写的分布式、强一致、高可用键值存储系统，采用 Raft 共识算法保证多节点间的数据复制与主节点选举。Kubernetes 将所有资源对象（Pod、Deployment、Service、Secret 等）序列化后以 `/registry/...` 路径存入 etcd。',
    why: '容器编排涉及多控制器并发修改集群状态，如果底层存储缺乏线性一致性（Linearizability）和乐观锁/事务（Compare-and-Swap），就会出现“脑裂”、双重调度或配置丢失。etcd 的 MVCC 修订号机制天然支撑了 K8s 的 List-Watch 增量事件流。',
    how: '生产环境必须部署奇数个（推荐 3 或 5 个）etcd 节点以容忍 (N-1)/2 台故障；使用独立低延迟 NVMe SSD 盘避免 fsync 抖动导致选主超时；配置定时快照备份（`etcdctl snapshot save`）、开启静态加密（EncryptionConfiguration）并启用 mTLS 通信。',
    keyPoints: [
      'Raft 共识算法，建议 3/5 节点奇数部署',
      'MVCC + Watch 机制驱动 K8s 控制器事件循环',
      '对磁盘 fsync 延迟极为敏感',
      '集群灾难恢复的核心备份对象',
    ],
    yamlSnippet: `# 手动备份 etcd 快照
ETCDCTL_API=3 etcdctl snapshot save /backup/etcd.db \\
  --endpoints=https://127.0.0.1:2379 \\
  --cacert=/etc/kubernetes/pki/etcd/ca.crt`,
  },
  {
    id: 'kube-scheduler',
    name: '调度器',
    englishName: 'kube-scheduler',
    aliases: ['scheduler', 'sched', '调度'],
    layer: 'control-plane',
    archetype: 'engine-turbine',
    isCore: true,
    role: '为未绑定 Pod 选择最优 Node',
    summary: '监听 nodeName 为空的 Pod，通过预选过滤与优选打分算法把它绑定到最合适的节点。',
    what: 'kube-scheduler 持续 Watch API Server 中新建且尚未指定 `spec.nodeName` 的 Pod，按照调度框架（Scheduling Framework）的生命周期插件，在集群所有可用 Node 中筛选并评分，最终通过 Binding 子资源将选定的节点名写回 Pod。',
    why: '在成百上千台节点上手动放置容器几乎不可能，且必须同时兼顾 CPU/内存容量、亲和与反亲和、污点容忍、拓扑分布约束、PVC 局部性等复杂维度。解耦调度器后，还可以针对批处理、GPU 训练或自定义拓扑挂载多调度器。',
    how: '核心流程分两阶段：Filter（预选，剔除资源不足、污点不匹配、端口冲突的节点）和 Score（优选，按均衡度、镜像局部性、亲和权重等打分），随后进入 Reserve/Bind 阶段异步绑定。当无节点满足时，Pod 会停留在 `Pending` 并记录 `FailedScheduling` 事件，此时应检查 Event 与资源请求量。',
    keyPoints: [
      '两阶段算法：Filter（预选过滤）+ Score（优选打分）',
      '仅负责决策并写入 Binding，不负责拉起容器',
      '支持污点容忍、亲和性、拓扑分布约束',
      '多副本通过 Leader Election 保证同时仅主节点工作',
    ],
    yamlSnippet: `spec:
  schedulerName: default-scheduler
  topologySpreadConstraints:
    - maxSkew: 1
      topologyKey: kubernetes.io/hostname
      whenUnsatisfiable: DoNotSchedule`,
  },
  {
    id: 'kube-controller-manager',
    name: '控制器管理器',
    englishName: 'kube-controller-manager',
    aliases: ['kcm', 'controller-manager', 'controller', '控制器'],
    layer: 'control-plane',
    archetype: 'engine-turbine',
    isCore: true,
    role: '运行内置控制循环的守护进程',
    summary: '打包了 Deployment、ReplicaSet、Node、EndpointSlice 等数十个内置控制器，持续推进期望状态收敛。',
    what: 'kube-controller-manager 将 Kubernetes 的大量核心控制器（Node Controller、Replication Controller、Deployment Controller、Job Controller、ServiceAccount Controller 等）编译进同一个二进制进程中运行，每个控制器各自维护一条独立的调谐循环（Reconciliation Loop）。',
    why: 'Kubernetes 的核心哲学是“声明式 API + 期望状态驱动”。如果每个控制器都单独部署，运维复杂度会剧增；聚合在管理器进程中可共享 Informer 缓存、降低 API Server 压力，同时仍保持逻辑隔离与故障自愈。',
    how: '每个控制器遵循相同的控制模式：通过 SharedInformer Watch 目标资源变更 → 计算“期望状态”与“当前实际状态”的差值（Diff）→ 调用 API Server 创建/更新/删除下层对象 → 重复直到收敛。多副本部署时通过 Lease 对象做 Leader Election 防止并发冲突。',
    keyPoints: [
      '实现“观察 → 对比 → 执行”调谐闭环',
      '内置 30+ 个核心控制器并共享 Informer 缓存',
      '多副本 HA 通过 Lease 租约选主',
      '常见排障：检查控制器日志与资源 Conditions',
    ],
    yamlSnippet: `# 查看控制平面组件健康与 leader 租约
kubectl get leases -n kube-system
kubectl get cs`,
  },
  {
    id: 'cloud-controller-manager',
    name: '云控制器管理器',
    englishName: 'cloud-controller-manager',
    aliases: ['ccm', 'cloud-controller', '云厂商插件'],
    layer: 'control-plane',
    archetype: 'engine-turbine',
    role: '解耦云厂商特定控制逻辑',
    summary: '把负载均衡器、云主机节点状态与路由表的管理逻辑从 K8s 核心中剥离，交由各云厂商实现。',
    what: 'cloud-controller-manager（CCM）负责与底层公有云或私有云 API 交互，主要包含 Node Controller（同步云主机生命周期与 Zone 标签）、Route Controller（配置跨节点路由）与 Service Controller（为 LoadBalancer 类型 Service 申请云 LB）。',
    why: '早期 K8s 核心代码里硬编码了大量 AWS/GCP/Azure 等云厂商逻辑，严重拖慢发版并增加二进制体积与安全风险。通过 CCM 插件化后，核心集群与底层云平台彻底解耦，云厂商可以独立演进。',
    how: '部署集群时为 kube-controller-manager 与 kubelet 传入 `--cloud-provider=external`，再按需安装对应云厂商的 CCM Pod。自建裸金属集群（无云 LB）通常无需运行 CCM，可改用 MetalLB 等方案提供 LoadBalancer IP。',
    keyPoints: [
      '将云 API 依赖从核心控制面解耦',
      '管理 Node 生命周期、Route 路由与 LoadBalancer',
      '节点启动时带有 uninitialized 污点等待 CCM 初始化',
    ],
    yamlSnippet: `# LoadBalancer Service 触发 CCM 创建云负载均衡器
apiVersion: v1
kind: Service
spec:
  type: LoadBalancer
  ports:
    - port: 80
      targetPort: 8080`,
  },
  {
    id: 'admission-controller',
    name: '准入控制器',
    englishName: 'Admission Controller',
    aliases: ['admission', 'webhook', 'mutating', 'validating', '准入控制'],
    layer: 'control-plane',
    archetype: 'net-shield',
    role: 'API 请求落盘前的最后拦截网',
    summary: '在认证鉴权通过后、写入 etcd 前，动态修改（Mutating）或校验拒绝（Validating）资源对象。',
    what: 'Admission Controller 是嵌入或通过 Webhook 挂接在 kube-apiserver 中的拦截插件。它分为两阶段：MutatingAdmissionWebhook（变更阶段，例如自动注入 Sidecar 或默认标签）与 ValidatingAdmissionWebhook / ValidatingAdmissionPolicy（校验阶段，例如强制禁止 privileged 容器）。',
    why: 'RBAC 只能回答“谁能操作哪类资源”，却无法回答“提交的 YAML 内容是否合规”。准入控制补齐了细粒度的内容级治理能力，是实现安全基线、默认注入与多租户合规的关键卡点。',
    how: '常用内置插件包括 LimitRanger、ResourceQuota、NamespaceLifecycle 等。自定义策略推荐优先使用基于 CEL 表达式的原生 `ValidatingAdmissionPolicy`（零外部网络延迟），复杂逻辑再使用 Kyverno/OPA Gatekeeper Webhook，并务必配置合理的 `failurePolicy` 与 `timeoutSeconds`。',
    keyPoints: [
      '先 Mutating 变更，后 Validating 校验',
      '处于鉴权之后、etcd 持久化之前',
      'CEL ValidatingAdmissionPolicy 可替代轻量 Webhook',
      'Webhook 异常配合 failurePolicy: Fail 可能阻塞集群写入',
    ],
    yamlSnippet: `apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: disallow-latest-tag
spec:
  validations:
    - expression: "object.spec.containers.all(c, !c.image.endsWith(':latest'))"
      message: "禁止使用 latest 镜像标签"`,
  },
  {
    id: 'api-aggregation',
    name: 'API 聚合层',
    englishName: 'API Aggregation Layer',
    aliases: ['apiservice', 'aggregator', '聚合层', 'kube-aggregator'],
    layer: 'control-plane',
    archetype: 'extension-module',
    role: '将外部扩展 API 无缝挂载至主 API 树',
    summary: '通过 APIService 将自定义 API Server（如 metrics-server）代理到 kube-apiserver 路径下。',
    what: 'API Aggregation Layer（kube-aggregator）运行在 kube-apiserver 进程内部，允许用户注册 `APIService` 对象，将某个 API Group/Version（如 `metrics.k8s.io/v1beta1`）的请求透明反向代理到运行在集群内的第三方扩展 API Server。',
    why: 'CRD 适合标准结构化对象存储在 etcd 中；但对于高频变化或非 etcd 持久化的数据（如实时 CPU/内存指标、自定义子资源或特殊存储后端），需要独立的扩展 API Server 才能获得高性能与完整控制权。',
    how: '集群内通过 `kubectl top` 查询指标时，请求先抵达主 kube-apiserver，聚合层根据 APIService 规则将其转发给 `metrics-server` Service。部署或排障时重点关注 `kubectl get apiservice` 中的 `AVAILABLE` 状态，常见失败原因是证书过期或后端 Service 不可达。',
    keyPoints: [
      '内置于 kube-apiserver 中，与 CRD 互补',
      '典型案例：metrics-server 暴露 metrics.k8s.io',
      '依赖 APIService 对象的 TLS 与 Service 健康',
    ],
    yamlSnippet: `# 检查所有聚合 APIService 的可用性
kubectl get apiservice`,
  },

  // ======================== 工作节点与运行时 Node & Runtime (6) ========================
  {
    id: 'node',
    name: '工作节点',
    englishName: 'Node',
    aliases: ['node', 'no', 'worker', '节点', 'minion'],
    layer: 'node-runtime',
    archetype: 'node-chassis',
    isCore: true,
    role: '实际运行 Pod 的算力机器',
    summary: '集群中的物理机或虚拟机，提供 CPU、内存、存储与网络资源，承载 kubelet、kube-proxy 与容器运行时。',
    what: 'Node 是 Kubernetes 中真正运行容器化工作负载的计算主机（物理机、虚拟机或云实例）。每个 Node 在 API Server 中对应一个 Node 资源对象，记录了容量（Capacity）、可分配资源（Allocatable）、标签、污点（Taints）与健康状况（Conditions）。',
    why: '应用必须落在具体的操作系统内核和硬件上执行。将底层异构主机抽象为统一的 Node 对象后，调度器可以忽略具体厂商差异，只按声明式资源与拓扑约束进行编排，并在节点宕机时自动驱逐重建 Pod。',
    how: '一个健康的 Node 上运行三个核心组件：`kubelet`（向控制面注册心跳并管理 Pod）、`kube-proxy`（维护 Service 转发规则）和 `Container Runtime`（拉镜像与启停容器）。生产环境应合理设置 `kube-reserved` / `system-reserved` 预留系统资源，并用污点隔离核心组件与普通业务。',
    keyPoints: [
      'Allocatable = Capacity - 系统预留 - 驱逐阈值',
      '定期通过 Lease 上报节点心跳',
      '支持 Labels、Taints 精确控制调度准入',
      '节点 NotReady 超过宽限期后 Pod 会被重新调度',
    ],
    yamlSnippet: `# 查看节点资源分配、污点与状态
kubectl get nodes -o wide
kubectl describe node <node-name>`,
  },
  {
    id: 'kubelet',
    name: 'kubelet',
    englishName: 'kubelet',
    aliases: ['node-agent', '节点代理'],
    layer: 'node-runtime',
    archetype: 'node-chassis',
    isCore: true,
    role: '每个节点上的核心代理进程',
    summary: '直接对接 API Server，指挥容器运行时创建、监控与销毁分配到本节点的 Pod。',
    what: 'kubelet 是运行在每个 Node 上的系统守护进程（通常由 systemd 托管，而非普通 Pod）。它监听绑定到本节点的 PodSpec，协调容器运行时（CRI）、网络插件（CNI）和存储插件（CSI），确保容器按预期健康运行，并将 Pod 状态与节点指标回传给 API Server。',
    why: '控制平面不可能 SSH 登录到每台机器逐一管理容器。kubelet 作为“节点本地控制器”，实现了完全异步的去中心化执行：即使短暂与控制平面失联，节点上已运行的容器仍能继续服务。',
    how: 'kubelet 的主流程包括：注册 Node 并维护心跳 → Watch 本节点 Pod 或读取 Static Pod 清单（如 `/etc/kubernetes/manifests`）→ 调用 CNI 配网络、CSI 挂卷 → 通过 CRI 拉取镜像与启动容器 → 定期执行 Startup/Readiness/Liveness 探针 → 触发磁盘/内存压力驱逐（Eviction）。',
    keyPoints: [
      '通过 CRI / CNI / CSI 三大标准接口解耦底层实现',
      '可运行 Static Pod，用于引导启动控制平面本身',
      '负责探针执行、资源回收与压力驱逐',
      '排障入口：`journalctl -u kubelet -f`',
    ],
    yamlSnippet: `# 在节点上排查 kubelet 状态与日志
systemctl status kubelet
journalctl -u kubelet -n 100 --no-pager`,
  },
  {
    id: 'kube-proxy',
    name: 'kube-proxy',
    englishName: 'kube-proxy',
    aliases: ['proxy', 'iptables', 'ipvs', '代理转发'],
    layer: 'node-runtime',
    archetype: 'net-prism',
    role: '实现 Service 虚拟 IP 转发与负载均衡',
    summary: '在每个节点监听 Service 与 EndpointSlice 变更，维护 iptables/IPVS/nftables 规则将流量转发到后端 Pod。',
    what: 'kube-proxy 是运行在每个 Node 上的网络代理组件，通常以 DaemonSet 形式部署。它不真正代为转发应用数据包，而是监听 API Server 中的 Service 和 EndpointSlice 对象，在本机内核网络栈中写入规则，实现 ClusterIP 到多个真实 Pod IP 的 DNAT 与负载均衡。',
    why: 'Service 分配的 ClusterIP 是一个并不存在于任何网卡上的“虚拟 IP”。如果没有 kube-proxy（或等价的 Cilium eBPF 替代方案）在内核层完成地址转换和健康后端动态更新，集群内的服务发现与负载均衡就无法工作。',
    how: '主流模式有三种：`iptables`（默认成熟，但数千个 Service 时线性匹配开销上升）、`IPVS`（基于哈希表 O(1) 匹配，支持轮询/最小连接等算法，适合大规模集群）、以及新一代 `nftables` 模式。此外，在 Cilium kube-proxy-less 架构下可完全由 eBPF 程序替代。',
    keyPoints: [
      '维护内核态转发规则，自身不走应用数据面',
      '大规模集群推荐 IPVS 或 eBPF (Cilium) 替代',
      '监听 EndpointSlice 而非旧版全量 Endpoints',
      '配合 externalTrafficPolicy 控制源 IP 保留',
    ],
    yamlSnippet: `# 检查 IPVS 或 iptables 转发规则
ipvsadm -Ln | head -n 30
kubectl get configmap kube-proxy -n kube-system -o yaml`,
  },
  {
    id: 'container-runtime',
    name: '容器运行时',
    englishName: 'Container Runtime (CRI)',
    aliases: ['cri', 'containerd', 'cri-o', 'runtime', '运行时'],
    layer: 'node-runtime',
    archetype: 'node-chassis',
    role: '拉取镜像并管理容器生命周期的底层引擎',
    summary: '遵循 CRI 标准接口的底层软件（如 containerd、CRI-O），负责镜像解压、沙箱创建与容器启停。',
    what: '容器运行时（Container Runtime）是 Node 上负责实际运行容器的组件，Kubernetes 通过标准 gRPC 接口 CRI（Container Runtime Interface）与它通信。主流实现为 `containerd` 与 `CRI-O`（底层通常再调用符合 OCI 规范的 `runc` 或安全沙箱 `gVisor`/`Kata`）。',
    why: '将镜像管理和进程隔离抽象到 CRI 接口之后，Kubernetes 不再绑定于单一引擎（例如历史上移除了 Dockershim）。这使得集群能以更轻的链路、更低的资源开销运行容器，也方便按需接入强隔离微虚拟机运行时。',
    how: 'kubelet 调用 CRI 创建 Pod Sandbox（Pause 基础设施容器，固定网络/IPC 命名空间）→ 拉取业务镜像 → 调用 OCI 运行时（如 runc）创建进程并配置 cgroups 与 Linux namespaces → 提供日志采集和 `kubectl exec` 流通道。常用排障 CLI 为 `crictl`。',
    keyPoints: [
      'CRI（gRPC 接口）解耦 kubelet 与具体运行时',
      'containerd / CRI-O 遵循 OCI 规范调用 runc',
      'Pause 容器持有 Pod 共享的 Network/IPC Namespace',
      '推荐使用 `crictl ps` / `crictl pods` 排查底层问题',
    ],
    yamlSnippet: `# 在节点上直接检查 CRI 运行时容器
crictl pods
crictl ps -a`,
  },
  {
    id: 'container',
    name: '容器',
    englishName: 'Container',
    aliases: ['ct', 'oci', '镜像', '容器进程'],
    layer: 'node-runtime',
    archetype: 'config-capsule',
    role: '不可变镜像运行后的隔离进程',
    summary: '将应用代码、依赖库与运行时打包为轻量级标准单元，在受限内核环境中独立运行。',
    what: '容器是由 OCI 容器镜像启动的一个或一组 Linux 进程。与虚拟机模拟完整硬件和客体操作系统不同，容器共享宿主机内核，仅通过 Linux Namespaces 与 Cgroups 实现文件系统、网络、进程树和资源配额的隔离。',
    why: '传统部署常面临“开发机能跑、线上挂掉”以及环境漂移、资源利用率低的问题。容器以镜像分层和不可变交付保证从开发到生产的环境一致性，并在毫秒至秒级完成启停和弹性伸缩。',
    how: '在 K8s 中，容器总是嵌套在 Pod 内声明；最佳实践包括：使用多阶段构建减小镜像体积、以非 root 用户运行、设定明确的 CPU/Memory `requests` 与 `limits`、遵循“一个容器只跑一个核心进程”、将日志输出到标准输出 `stdout/stderr` 以便统一采集。',
    keyPoints: [
      '共享宿主机内核，秒级启动、低内存损耗',
      '镜像层联合文件系统（OverlayFS）实现写时复制',
      '不直接由 K8s 单独调度，须封装在 Pod 内',
      '进程 PID 1 退出会导致容器重启（需注意信号处理）',
    ],
    yamlSnippet: `containers:
  - name: web
    image: nginx:1.27-alpine
    resources:
      requests: { cpu: 100m, memory: 128Mi }
      limits: { cpu: 500m, memory: 256Mi }`,
  },
  {
    id: 'cgroups-namespaces',
    name: 'Cgroups 与 Namespaces',
    englishName: 'Linux Cgroups & Namespaces',
    aliases: ['cgroups', 'namespaces', '内核隔离', 'oom'],
    layer: 'node-runtime',
    archetype: 'policy-frame',
    role: 'Linux 容器隔离与资源限流的内核基石',
    summary: 'Namespaces 决定进程“能看到什么”，Cgroups 决定进程“最多能用多少资源”。',
    what: '二者是 Linux 内核原语：Namespaces（PID、NET、MNT、IPC、UTS、USER 等）为容器进程制造独立的系统视图；Control Groups（cgroups v1/v2）则对 CPU 时间片、内存上限、块设备 IO 与 PID 数量进行统计与硬限制。',
    why: '没有这两项内核机制，所谓“容器”就只是普通进程，既可能窥探同机其他服务的文件与网络，也可能因某个服务内存泄漏而拖垮整台 Node。理解它们是排查 CPU 节流（Throttling）和 OOMKilled 的前提。',
    how: '容器运行时按 Pod/Container 的 `resources.limits` 写入 cgroups 文件（如 cgroups v2 的 `memory.max` 和 `cpu.max`）。当内存超限，内核 OOM Killer 会直接发送 SIGKILL 终止进程（状态显示 `OOMKilled`, exit code `137`）；当 CPU 超限，容器不会被杀掉，而是被 CFS 配额周期性限流导致延迟飙升。',
    keyPoints: [
      'Namespaces = 视图隔离（看不见彼此）',
      'Cgroups = 资源计量与上限（用不超标）',
      '内存超限触发 OOMKilled (ExitCode 137)',
      'CPU limits 过紧会引发 Throttling 尾延迟抖动',
    ],
    yamlSnippet: `# 查看某容器的 cgroups 限制与 OOM 记录
cat /sys/fs/cgroup/memory.max
kubectl describe pod <pod-name> | grep -A 5 "Last State"`,
  },

  // ======================== 工作负载 Workloads (9) ========================
  {
    id: 'pod',
    name: 'Pod',
    englishName: 'Pod',
    aliases: ['po', 'pods', '原子单元'],
    layer: 'workloads',
    archetype: 'pod-cluster',
    isCore: true,
    role: 'Kubernetes 最小可调度与部署单元',
    summary: '包裹一个或多个紧密协作容器的逻辑主机，容器间共享网络 IP、端口空间与存储卷。',
    what: 'Pod 是 Kubernetes 创建、调度和管理的最小执行单元，而不是单个容器。同一 Pod 内的所有容器由 Pause 容器绑定，共享同一个 Network Namespace（可通过 `localhost` 互相通信）、IPC Namespace 以及声明在 Pod 层的 Volumes。',
    why: '有些应用需要紧耦合的辅助进程（如日志采集器、配置同步器、服务网格 Envoy Sidecar）与主应用一起调度、共享本地文件并同生共死。直接把这些塞进一个容器违背单一职责，而拆成两个独立主机又失去本地通信优势，Pod 恰好是“多进程逻辑主机”抽象。',
    how: 'Pod 是临时且可抛弃的（Ephemeral）——它不会自我修复。一旦所在节点故障，Pod 本身不会重生，因此生产环境几乎从不直接裸建 Pod，而是由 Deployment、StatefulSet、DaemonSet 或 Job 等控制器托管。',
    keyPoints: [
      '同 Pod 容器共享 localhost 网络与挂载卷',
      '每个 Pod 拥有集群内唯一的独立 IP',
      '生命周期：Pending → Running → Succeeded/Failed',
      '属于临时对象，应通过上层控制器托管实现自愈',
    ],
    yamlSnippet: `apiVersion: v1
kind: Pod
metadata:
  name: app-demo
  labels: { app: demo }
spec:
  containers:
    - name: main
      image: nginx:1.27-alpine
      ports: [{ containerPort: 80 }]`,
  },
  {
    id: 'init-container',
    name: '初始化容器',
    englishName: 'Init Container',
    aliases: ['init', 'initcontainer', '初始化'],
    layer: 'workloads',
    archetype: 'config-capsule',
    role: '在业务容器启动前顺序完成前置准备',
    summary: '先于主容器串行运行并必须成功退出的特殊容器，常用于等待依赖就绪、迁移数据或生成配置。',
    what: 'Init Container 是声明在 Pod `spec.initContainers` 中的容器。在主应用容器启动之前，它们会按定义顺序依次执行，每一个都必须运行成功（Exit 0）后才会启动下一个；全部完成后，kubelet 才会启动主容器。',
    why: '业务容器镜像应该保持精简安全，不应塞入 `curl`、`psql`、配置拉取脚本等运维工具；同时主进程往往缺乏复杂的依赖重试机制。Init Container 把前置步骤解耦为独立镜像与权限，还支持先拉取敏感密钥再移交给受限的主容器。',
    how: '常见用途：轮询等待下游数据库 Service 可达、执行数据库 Schema 变更、从远端下载静态资源到共享 `emptyDir` 卷、或以较高权限初始化内核参数（`sysctl`）。注意 Init Container 不支持 readiness/liveness/startup 探针（因为它们期望执行完就退出）。',
    keyPoints: [
      '按列表顺序串行执行，全部成功才启动主容器',
      '失败时按 restartPolicy 自动重试直至成功',
      '适合与主容器共享 emptyDir 传递初始化文件',
      'K8s 1.29+ 原生支持 restartPolicy: Always 的 Sidecar',
    ],
    yamlSnippet: `spec:
  initContainers:
    - name: wait-db
      image: busybox:1.36
      command: ['sh', '-c', 'until nc -z db-svc 5432; do sleep 2; done']`,
  },
  {
    id: 'replicaset',
    name: 'ReplicaSet',
    englishName: 'ReplicaSet',
    aliases: ['rs', 'replicasets', '副本集'],
    layer: 'workloads',
    archetype: 'controller-stack',
    role: '维持指定数量的健康 Pod 副本',
    summary: '通过标签选择器持续监控匹配 Pod 的数量，少则按模板创建、多则缩容销毁。',
    what: 'ReplicaSet（副本集）是确保任意时刻集群中都有精确数量（`spec.replicas`）Pod 副本处于运行状态的控制器对象。它通过 `selector.matchLabels` 或 `matchExpressions` 认领 Pod，并在缺失时依据 `template` 创建新 Pod。',
    why: '单个 Pod 一旦崩溃或节点宕机，服务就会中断。ReplicaSet 接管了“多副本保活与自动补位”的职责，把人工重启变成了声明式自动自愈。',
    how: '在实际生产中，一般不直接创建或更新 ReplicaSet，而是由 Deployment 自动管理多个版本的 ReplicaSet：每次更新镜像版本，Deployment 都会新建一个 ReplicaSet，并平滑增减新旧两个 ReplicaSet 的副本数，从而实现零停机滚动升级与秒级回滚。',
    keyPoints: [
      '支持集合型标签选择器（In/NotIn/Exists）',
      '自身不支持滚动升级与版本历史回滚',
      '通常作为 Deployment 的底层版本快照对象存在',
    ],
    yamlSnippet: `# 查看某 Deployment 管理的新旧 ReplicaSet
kubectl get rs -l app=web`,
  },
  {
    id: 'deployment',
    name: 'Deployment',
    englishName: 'Deployment',
    aliases: ['deploy', 'deployments', '无状态部署'],
    layer: 'workloads',
    archetype: 'controller-stack',
    isCore: true,
    role: '无状态应用的标准声明式编排器',
    summary: '在 ReplicaSet 之上提供滚动更新、蓝绿/金丝雀控制、版本历史与一键回滚能力。',
    what: 'Deployment 是部署无状态微服务最常用的工作负载资源。用户只需声明期望的副本数、Pod 模板与更新策略，Deployment 控制器就会协调多个 ReplicaSet 完成创建、扩容、平滑滚动升级、暂停恢复与历史回滚。',
    why: '业务迭代需要频繁发布新版本镜像，直接删旧建新会造成服务中断，且发版出错时难以快速恢复。Deployment 借助 ReplicaSet 版本快照和 `maxUnavailable` / `maxSurge` 控制，把“无损发布”和“故障回滚”标准化为内置能力。',
    how: '修改 `spec.template` 中的任意字段（如镜像 tag 或环境变量）即会触发一次新的 Rollout：控制器按比例拉起新 RS 的 Pod，等待 Readiness 探针就绪后再逐步下线旧 RS 的 Pod。出现异常时执行 `kubectl rollout undo deployment/<name>` 即可瞬间切回上一健康版本。',
    keyPoints: [
      '适用于完全对等、可随时替换的无状态服务',
      '通过管理多个 ReplicaSet 实现滚动升级与回滚',
      '务必配合 ReadinessProbe，否则旧 Pod 会被提前杀死',
      '支持与 HPA 联动实现自动水平伸缩',
    ],
    yamlSnippet: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-api
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }
  selector:
    matchLabels: { app: web-api }
  template:
    metadata:
      labels: { app: web-api }
    spec:
      containers:
        - name: api
          image: myapp/api:v2.1.0`,
  },
  {
    id: 'statefulset',
    name: 'StatefulSet',
    englishName: 'StatefulSet',
    aliases: ['sts', 'statefulsets', '有状态部署'],
    layer: 'workloads',
    archetype: 'controller-stack',
    role: '有状态应用（数据库/队列）的专用控制器',
    summary: '为每个 Pod 提供稳定且唯一的网络标识、固定顺序编号以及各自独立的持久存储绑定。',
    what: 'StatefulSet 专门用于管理需要持久化状态、稳定主机名或主从拓扑的应用（如 MySQL 集群、Kafka、ZooKeeper、Redis Cluster、Elasticsearch）。与 Deployment 不同，它的每个 Pod 都有不可互换的序号身份（如 `db-0`, `db-1`, `db-2`）。',
    why: '有状态组件依赖确定的 DNS 地址进行选主/复制，也要求某个副本重启后必须挂回“它自己原来的那块磁盘”。如果用 Deployment，随机名字的 Pod 会共享或丢失盘位绑定，导致数据错乱甚至脑裂。',
    how: 'StatefulSet 必须配合一个 Headless Service（`clusterIP: None`）为每个 Pod 提供稳定的 DNS 记录（`<pod>.<svc>.<ns>.svc.cluster.local`）；并使用 `volumeClaimTemplates` 为每个序号 Pod 自动创建独立的 PVC。默认按 0→1→2 顺序创建、2→1→0 逆序删除；缩容时不会自动删除 PVC 以防数据误删。',
    keyPoints: [
      '稳定网络标识（依赖 Headless Service）',
      '每个副本拥有专属且随 Pod 重建重绑的 PVC',
      '有序启停与有序滚动更新（可切换 Parallel）',
      '生产复杂数据库通常在其上再封装 Operator',
    ],
    yamlSnippet: `apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: pg
spec:
  serviceName: pg-headless
  replicas: 3
  volumeClaimTemplates:
    - metadata: { name: data }
      spec:
        accessModes: ["ReadWriteOnce"]
        resources: { requests: { storage: 20Gi } }`,
  },
  {
    id: 'daemonset',
    name: 'DaemonSet',
    englishName: 'DaemonSet',
    aliases: ['ds', 'daemonsets', '守护进程集'],
    layer: 'workloads',
    archetype: 'controller-stack',
    role: '保证每个符合条件的 Node 上运行一个副本',
    summary: '随着节点加入自动拉起代理 Pod、节点移除自动清理，适合日志采集、监控探针与 CNI 插件。',
    what: 'DaemonSet 确保集群中全部（或匹配 `nodeSelector`/亲和条件的）工作节点上都恰好运行一个指定 Pod 的副本。新节点加入集群时，控制器会自动为其补上该 Pod；节点下线时，该 Pod 也会被垃圾回收。',
    why: '集群基础设施组件——如节点日志采集（Fluent Bit）、主机监控（node-exporter）、网络插件（Calico/Cilium）和 CSI 节点驱动——必须精准地“每台机器一个”，不能用固定副本数的 Deployment 模拟。',
    how: '默认情况下 DaemonSet Pod 通过内置调度器的污点检查部署，若希望同时覆盖控制平面节点，需显式添加对 `node-role.kubernetes.io/control-plane` 污点的容忍（Toleration）。更新同样支持 `RollingUpdate` 与 `OnDelete` 策略。',
    keyPoints: [
      '副本数自动随符合条件的 Node 数量动态变化',
      '典型场景：kube-proxy、CNI、监控/日志 Agent',
      '常用 hostNetwork/hostPath 访问宿主机能力（注意安全）',
    ],
    yamlSnippet: `apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: log-agent
spec:
  selector:
    matchLabels: { app: log-agent }
  template:
    spec:
      tolerations:
        - operator: Exists`,
  },
  {
    id: 'job',
    name: 'Job',
    englishName: 'Job',
    aliases: ['jobs', '批处理', '一次性任务'],
    layer: 'workloads',
    archetype: 'controller-stack',
    role: '确保一次性批处理任务可靠执行至成功完成',
    summary: '启动一个或多个 Pod 执行有限任务，跟踪成功退出数并在异常失败时按策略重试直至达成目标。',
    what: 'Job 控制器管理执行完即退出的批处理工作负载（如数据迁移、报表计算、视频转码、CI 构建）。它关注的是“期望成功完成多少次（`completions`）”，而不是让容器永远保持 Running。',
    why: 'Deployment 默认要求容器常驻，如果把跑完即退出的脚本放进去，kubelet 会以为容器异常崩溃而无限重启（CrashLoopBackOff）。Job 通过 `restartPolicy: OnFailure/Never` 和失败退避重试，可靠保证任务恰好达成目标。',
    how: '关键字段包括：`completions`（目标成功数）、`parallelism`（并发 Pod 数）、`backoffLimit`（最大失败重试次数）和 `ttlSecondsAfterFinished`（结束后自动清理历史 Pod 防止 etcd 膨胀）。注意业务脚本本身必须具备幂等性。',
    keyPoints: [
      '适合运行完即终止的一次性任务',
      'restartPolicy 必须设为 Never 或 OnFailure',
      '通过 ttlSecondsAfterFinished 自动清理历史记录',
      '支持 Indexed 完成模式处理分片任务',
    ],
    yamlSnippet: `apiVersion: batch/v1
kind: Job
metadata:
  name: db-migrate
spec:
  backoffLimit: 3
  ttlSecondsAfterFinished: 3600
  template:
    spec:
      restartPolicy: Never
      containers:
        - name: migrate
          image: myapp/migrate:v1`,
  },
  {
    id: 'cronjob',
    name: 'CronJob',
    englishName: 'CronJob',
    aliases: ['cj', 'cron', '定时任务'],
    layer: 'workloads',
    archetype: 'controller-stack',
    role: '按 Cron 时间表周期性创建 Job',
    summary: '云原生的分布式定时任务管理器，支持时区、并发策略与历史成功/失败记录保留上限。',
    what: 'CronJob 基于 Cron 表达式（如 `0 2 * * *`）按计划周期性地创建 Job 对象，再由 Job 控制器拉起 Pod 执行具体任务。相当于将 Linux `crontab` 升级为高可用、可观测的分布式版本。',
    why: '单机 crontab 面临宿主机故障即停摆、缺乏日志集中收集与重试机制等问题。CronJob 将定时触发纳入集群控制平面，天然具备节点容灾、并发互斥与历史追溯能力。',
    how: '重要参数包括：`timeZone`（显式指定时区避免 UTC 偏差）、`concurrencyPolicy`（Allow / Forbid / Replace，防止上一轮未结束又堆叠启动）、`startingDeadlineSeconds` 与 `successfulJobsHistoryLimit`。',
    keyPoints: [
      '每到调度时间点创建一个新的 Job 对象',
      '推荐使用 concurrencyPolicy: Forbid 避免任务重叠',
      '务必显式配置 timeZone（如 Asia/Shanghai）',
    ],
    yamlSnippet: `apiVersion: batch/v1
kind: CronJob
metadata:
  name: nightly-backup
spec:
  schedule: "0 2 * * *"
  timeZone: "Asia/Shanghai"
  concurrencyPolicy: Forbid`,
  },
  {
    id: 'probe',
    name: '健康探针',
    englishName: 'Health Probes',
    aliases: ['liveness', 'readiness', 'startup', '探针', '健康检查'],
    layer: 'workloads',
    archetype: 'probe-beacon',
    role: '感知容器启动、就绪与存活状态的机制',
    summary: '由 kubelet 定期执行 HTTP/TCP/gRPC/Exec 检查，决定容器是否重启以及何时接入 Service 流量。',
    what: 'Kubernetes 提供三类探针：`startupProbe`（保护慢启动应用）、`readinessProbe`（决定 Pod 是否加入 EndpointSlice 接收流量）与 `livenessProbe`（决定容器是否死锁卡死需要重启）。',
    why: '进程处于 Running 状态不代表应用真的能处理请求（可能还在加载缓存，或者已经线程死锁）。没有探针，滚动发布时流量会被打向未就绪的新 Pod 引发 502，而死锁的容器也永远不会被自愈。',
    how: '配置要点：Liveness 探针绝不能强依赖外部数据库或下游服务（否则下游抖动会导致全集群连锁重启风暴！）；Readiness 探针则可以合理检查关键依赖；对启动耗时较长的 JVM 应用，应设置 `startupProbe` 为启动阶段留足窗口。',
    keyPoints: [
      'Startup 失败 → 阻塞其他探针，超限重启',
      'Readiness 失败 → 从 Service 摘除流量，不重启',
      'Liveness 失败 → 立即杀死并重启容器',
      '切忌在 Liveness 中检测外部依赖状态',
    ],
    yamlSnippet: `readinessProbe:
  httpGet: { path: /readyz, port: 8080 }
  initialDelaySeconds: 5
  periodSeconds: 5
livenessProbe:
  httpGet: { path: /healthz, port: 8080 }
  failureThreshold: 3`,
  },
];
