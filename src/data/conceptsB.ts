import type { K8sConcept } from '../types/k8s';

export const CONCEPTS_B: K8sConcept[] = [
  // ======================== 网络与服务发现 Networking (8) ========================
  {
    id: 'service',
    name: 'Service',
    englishName: 'Service',
    aliases: ['svc', 'services', '服务', 'clusterip'],
    layer: 'networking',
    archetype: 'net-prism',
    isCore: true,
    role: '稳定抽象一组动态 Pod 的访问入口',
    summary: '通过标签选择器聚合一组 Pod，提供稳定的虚拟 IP（ClusterIP）、DNS 域名与四层负载均衡。',
    what: 'Service 是定义逻辑 Pod 集合与访问策略的抽象对象。无论后端 Pod 如何扩缩容、重启或更换 IP，Service 都维持一个不变的域名和 ClusterIP，并由 kube-proxy（或 eBPF）将四层流量均匀转发给健康的后端 Pod。',
    why: 'Pod 的 IP 是短暂且随时变化的，客户端直接硬编码 Pod IP 根本不可用。Service 把“易变的实例地址”与“稳定的服务契约”解耦，是微服务之间可靠发现与负载均衡的基石。',
    how: '四种常见类型：`ClusterIP`（默认，仅集群内访问）、`NodePort`（在每台节点开放静态端口）、`LoadBalancer`（对接云厂商创建公网/内网 LB）、`ExternalName`（DNS CNAME 别名映射外部服务）。核心机制是它与 EndpointSlice 联动更新后端集合。',
    keyPoints: [
      '依赖 Label Selector 动态绑定健康 Pod',
      '提供稳定虚拟 IP 与 `<svc>.<ns>.svc.cluster.local` 域名',
      '流量只发往 Readiness 探针通过的 Pod',
      '真正的数据面转发由 kube-proxy 或 Cilium 执行',
    ],
    yamlSnippet: `apiVersion: v1
kind: Service
metadata:
  name: web-svc
spec:
  type: ClusterIP
  selector: { app: web-api }
  ports:
    - port: 80
      targetPort: 8080`,
  },
  {
    id: 'headless-service',
    name: 'Headless Service',
    englishName: 'Headless Service',
    aliases: ['headless', '无头服务', 'clusterip-none'],
    layer: 'networking',
    archetype: 'net-prism',
    role: '无虚拟 IP 的直连 DNS 服务发现',
    summary: '设置 clusterIP: None，跳过 kube-proxy 代理，由 CoreDNS 直接返回所有后端 Pod 的 A 记录。',
    what: 'Headless Service 是将 `spec.clusterIP` 显式设为 `None` 的 Service。Kubernetes 不会给它分配虚拟 IP，也不会为它生成 kube-proxy 转发规则；客户端查询 DNS 时会直接拿到所有健康后端 Pod 的真实 IP 列表。',
    why: 'StatefulSet（如数据库主从、ZooKeeper、Kafka）的客户端需要精确连接某一个具体序号的节点，或者自己做客户端负载均衡（如 gRPC 长连接轮询），而不是经过一层随机 DNAT 转发。',
    how: '配合 StatefulSet 使用时，每个 Pod 会获得独立的子域名 `<pod-name>.<headless-svc>.<ns>.svc.cluster.local`，即使 Pod 重建导致 IP 改变，该 DNS 记录也会自动刷新指向新 IP，完美支持主从拓扑寻址。',
    keyPoints: [
      'clusterIP: None，不经过 kube-proxy 负载均衡',
      'DNS 直接解析出 Pod 真实 IP 集合',
      '是 StatefulSet 拥有稳定独立 DNS 的必要前置',
    ],
    yamlSnippet: `apiVersion: v1
kind: Service
metadata:
  name: pg-headless
spec:
  clusterIP: None
  selector: { app: pg }
  ports: [{ port: 5432 }]`,
  },
  {
    id: 'endpoints-slice',
    name: 'EndpointSlice',
    englishName: 'EndpointSlice',
    aliases: ['endpointslice', 'endpoints', 'ep', '端点切片'],
    layer: 'networking',
    archetype: 'net-prism',
    role: '可扩展地记录 Service 背后的真实 Pod IP',
    summary: '将海量后端 IP 拆分为每片默认 100 个的小对象，降低控制面同步与网络更新开销。',
    what: 'EndpointSlice 记录了匹配某 Service 的所有后端网络端点（Pod IP、端口、就绪状态 `ready`/`serving`/`terminating` 及所在节点/Zone）。它是旧版单体 `Endpoints` 资源的现代化替代方案。',
    why: '在旧版 Endpoints 中，只要一个拥有 5000 个 Pod 的 Service 发生 1 个 Pod 变动，整个大对象都会被重新序列化并推送给集群所有节点上的 kube-proxy，造成严重的网络与 etcd 放大效应。按片拆解后每次只同步变更的那一小片。',
    how: 'EndpointSlice 控制器自动监听 Service 与 Pod 的变化并维护切片；kube-proxy、CoreDNS 和 Ingress/Gateway 控制器均直接 Watch EndpointSlice 来实时刷新转发后端。排障“Service 不通”时，首先检查 `kubectl get endpointslice -l kubernetes.io/service-name=<svc>` 是否为空。',
    keyPoints: [
      '默认每片最多容纳 100 个端点，大幅减少广播流量',
      '记录 ready、serving、terminating 等更精细状态',
      '支撑 Topology Aware Routing 优先同可用区转发',
      '排查 Service 连通性的第一黄金检查点',
    ],
    yamlSnippet: `# 排查 Service 是否成功选到就绪 Pod
kubectl get endpointslice -l kubernetes.io/service-name=web-svc`,
  },
  {
    id: 'ingress',
    name: 'Ingress',
    englishName: 'Ingress',
    aliases: ['ing', 'ingress-nginx', '七层入口', '网关'],
    layer: 'networking',
    archetype: 'net-gateway',
    isCore: true,
    role: '集群外部到内部的七层 HTTP/HTTPS 路由规则',
    summary: '定义基于域名、路径与 TLS 证书的外部流量转发规则，由 Ingress Controller 真正执行代理。',
    what: 'Ingress 是描述外部 HTTP/HTTPS 流量如何路由至集群内 Service 的声明式资源对象，支持虚拟主机域名、URL 路径匹配与 TLS 证书卸载。Ingress 本身只是一份“配置清单”，必须配合 Ingress Controller（如 NGINX、Traefik、Envoy）才会生效。',
    why: '如果为几十个微服务都申请独立 LoadBalancer 公网 IP，成本高且无法统一管理 TLS 证书与七层灰度规则。Ingress 让多个服务共享一个入口网关，实现统一域名路由、HTTPS 终端与限流策略。',
    how: '外部请求 → 云 LB → Ingress Controller Pod → 读取 Ingress 规则与 EndpointSlice → 直接转发至目标 Pod IP（绕过二次 kube-proxy 转发）。注意：Ingress 规范本身表达能力有限，高级流量拆分/金丝雀/gRPC 路由正逐步向 Gateway API 演进。',
    keyPoints: [
      'Ingress 是规则声明，Controller 才是数据面执行者',
      '按 Host + Path 路由七层 HTTP/HTTPS 并卸载 TLS',
      '通常配合 cert-manager 自动签发续期证书',
      '复杂跨团队路由推荐逐步迁移至 Gateway API',
    ],
    yamlSnippet: `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web-ingress
spec:
  ingressClassName: nginx
  rules:
    - host: api.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: web-svc
                port: { number: 80 }`,
  },
  {
    id: 'gateway-api',
    name: 'Gateway API',
    englishName: 'Gateway API',
    aliases: ['gateway', 'httproute', 'grpcroute', '新一代网关'],
    layer: 'networking',
    archetype: 'net-gateway',
    role: '面向角色分工的下一代 K8s 路由与网关标准',
    summary: '将 Ingress 拆分为 GatewayClass、Gateway、HTTPRoute 等资源，原生支持多协议与金丝雀权重。',
    what: 'Gateway API 是 Kubernetes 官方演进的下一代服务网络 API，采用面向角色的分层设计：`GatewayClass`（由基础设施厂商定义）、`Gateway`（由运维管理监听端口与 TLS）、`HTTPRoute`/`GRPCRoute`（由应用团队声明路由与权重）。',
    why: '传统 Ingress 把端口、TLS 和业务路由耦合在一个文件里，且大量依赖各厂商私有 `annotations` 注解实现金丝雀、改写路径和限流，导致不可移植且缺乏权限隔离。Gateway API 把这些能力提升为一等标准字段。',
    how: '运维人员配置集群级 Gateway 与证书引用后，各业务团队只需在自己 Namespace 下创建 `HTTPRoute` 绑定到父 Gateway。原生支持百分比流量切分、Header 匹配、镜像流量、跨 Namespace 引用（ReferenceGrant）及东西向 Mesh 统一标准。',
    keyPoints: [
      '角色解耦：平台运维管 Gateway，研发管 Route',
      '原生支持权重切分、Header 路由、gRPC 与 TCP',
      '摆脱各 Ingress 厂商碎片化的 annotations 注解',
    ],
    yamlSnippet: `apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: canary-route
spec:
  parentRefs: [{ name: prod-gateway }]
  rules:
    - backendRefs:
        - { name: web-v1, port: 80, weight: 90 }
        - { name: web-v2, port: 80, weight: 10 }`,
  },
  {
    id: 'coredns',
    name: 'CoreDNS',
    englishName: 'CoreDNS',
    aliases: ['dns', 'kube-dns', '域名解析'],
    layer: 'networking',
    archetype: 'net-prism',
    role: '集群内标准 DNS 服务发现引擎',
    summary: '监听 Service 与 EndpointSlice，为集群内所有 Pod 提供高速域名到 IP 的解析服务。',
    what: 'CoreDNS 是运行在 `kube-system` 命名空间中的插件化 DNS 服务器（通常由 Deployment + Service `kube-dns` 暴露）。kubelet 会自动在每个 Pod 的 `/etc/resolv.conf` 中注入 CoreDNS 地址与搜索域。',
    why: '应用程序在代码中只应引用逻辑服务名（如 `http://order-svc`），而非易变的 IP。CoreDNS 让容器内发起域名查询时，既能秒级解析集群内部 Service / StatefulSet 域名，又能将外部域名透明转发至上游 DNS。',
    how: '解析链路遵循 `ndots:5` 搜索域规则：短名称 `order-svc` 会依次尝试拼接 `<ns>.svc.cluster.local`、`svc.cluster.local` 等后缀。高并发集群易因 `ndots:5` 产生大量多余 DNS 查询，可开启 `NodeLocal DNSCache` 或使用全限定域名（结尾加点）优化延迟。',
    keyPoints: [
      '标准格式：`<svc>.<ns>.svc.cluster.local`',
      '同时支撑 ClusterIP Service 与 Headless Service',
      '关注 ndots:5 导致的额外外部域名解析开销',
      '大规模生产推荐部署 NodeLocal DNSCache',
    ],
    yamlSnippet: `# 在测试 Pod 中验证集群 DNS 解析
kubectl run dnsutils --rm -it --image=busybox:1.36 -- nslookup kubernetes.default`,
  },
  {
    id: 'network-policy',
    name: 'NetworkPolicy',
    englishName: 'NetworkPolicy',
    aliases: ['netpol', '网络策略', '微隔离', '防火墙'],
    layer: 'networking',
    archetype: 'net-shield',
    role: 'Pod 级别的四层东西向防火墙规则',
    summary: '通过标签与网段选择器控制允许哪些入站（Ingress）和出站（Egress）流量进出指定 Pod。',
    what: 'NetworkPolicy 是 Kubernetes 的命名空间级网络微隔离资源，声明选中哪些 Pod 后，按 `Ingress`（入站）和 `Egress`（出站）白名单规则精确放行特定 Namespace、Pod 标签或 IP CIDR 的指定端口流量。',
    why: '默认情况下 K8s 网络是完全扁平且互通的：任何一个被攻陷的边缘 Pod 都可以直接扫描并连接生产数据库。NetworkPolicy 落地零信任“最小权限网络原则”，极大压缩横向移动攻击面。',
    how: '关键前提：集群安装的 CNI 网络插件必须支持 NetworkPolicy 执行（如 Calico、Cilium；原生 Flannel 不支持！）。一旦某个 Pod 被任一 NetworkPolicy 选中，其对应方向即转为“默认拒绝，仅放行白名单”。',
    keyPoints: [
      '默认全通；一旦被策略选中则转为白名单制',
      '策略之间是叠加取并集（Additive），没有显式 Deny',
      '必须由支持该特性的 CNI 插件（Calico/Cilium）落地',
      '建议在生产 Namespace 默认配置 deny-all 基线',
    ],
    yamlSnippet: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-api-to-db
spec:
  podSelector:
    matchLabels: { app: postgres }
  ingress:
    - from:
        - podSelector: { matchLabels: { app: web-api } }
      ports: [{ protocol: TCP, port: 5432 }]`,
  },
  {
    id: 'cni',
    name: 'CNI 网络插件',
    englishName: 'Container Network Interface (CNI)',
    aliases: ['cni', 'calico', 'cilium', 'flannel', '网络插件'],
    layer: 'networking',
    archetype: 'net-prism',
    role: '为每个 Pod 分配唯一 IP 并打通跨节点网络',
    summary: '标准容器网络插件规范，由 Calico、Cilium、Flannel 等实现 Pod 网卡创建与跨主机连通。',
    what: 'CNI 是 CNCF 定义的标准插件接口规范。在 Pod 创建和销毁时，kubelet/容器运行时调用节点上的 CNI 可执行文件与配置文件，为 Pod 创建虚拟网卡对（veth pair）、分配独立 IP、配置路由规则并实现跨 Node 扁平互通。',
    why: 'Kubernetes 本身只提出了“每个 Pod 一个可路由 IP、Pod 间无需 NAT 即可通信”的网络模型契约，并不内置具体组网方案。CNI 让用户可以按场景自由选择 Overlay 隧道（VXLAN）、BGP 直连路由或高性能 eBPF 网络。',
    how: '常见选型：`Flannel`（轻量入门，无 NetworkPolicy）、`Calico`（企业主流，支持 BGP 与强策略）、`Cilium`（基于 Linux eBPF，高性能且可替代 kube-proxy 并原生提供可观测性与 L7 策略）。',
    keyPoints: [
      '满足 K8s 网络模型：一 Pod 一 IP，跨节点免 NAT 互通',
      '节点就绪（Ready）的前提是 CNI 插件正常安装',
      'Cilium (eBPF) 与 Calico (BGP/IPTables) 为主流方案',
    ],
    yamlSnippet: `# 查看节点上的 CNI 配置目录
ls -la /etc/cni/net.d/
kubectl get pods -n kube-system | grep -E "calico|cilium|flannel"`,
  },

  // ======================== 存储与配置 Storage & Config (7) ========================
  {
    id: 'volume',
    name: 'Volume',
    englishName: 'Volume',
    aliases: ['vol', 'emptydir', 'hostpath', '存储卷'],
    layer: 'storage-config',
    archetype: 'storage-blade',
    role: '挂载到 Pod 容器内的统一存储目录抽象',
    summary: '解决容器临时文件系统易失问题，并支持同一 Pod 内多容器之间共享文件与注入配置。',
    what: 'Volume 是声明在 Pod 规约中的存储抽象，可挂载到 Pod 内一个或多个容器的指定路径上。包括临时卷（`emptyDir`）、宿主机目录（`hostPath`）、配置投影（`configMap`/`secret`/`projected`）以及持久化卷引用（`persistentVolumeClaim`）。',
    why: '容器本身的文件系统随容器重启而重置，既无法持久化数据，也无法在多个同 Pod 容器间共享文件。Volume 的生命周期与 Pod 绑定（或由底层 PV 超越 Pod 生命周期），提供了统一的挂载语义。',
    how: '共享临时数据优先用 `emptyDir`（支持 `medium: Memory` 作为 tmpfs 内存盘）；生产持久化数据务必使用 PVC 引用 PV，严禁随意在业务 Pod 中挂载 `hostPath`（不仅破坏跨节点调度，还存在宿主机提权安全风险）。',
    keyPoints: [
      'emptyDir 随 Pod 销毁清空，但容器重启不丢失',
      'projected 卷可将 ConfigMap/Secret/Token 合并挂载',
      '持久化必须依赖 PVC/PV，避免业务使用 hostPath',
    ],
    yamlSnippet: `volumes:
  - name: shared-cache
    emptyDir: { sizeLimit: 1Gi }
  - name: app-data
    persistentVolumeClaim:
      claimName: web-data-pvc`,
  },
  {
    id: 'pv',
    name: 'PersistentVolume (PV)',
    englishName: 'PersistentVolume',
    aliases: ['pv', '持久卷'],
    layer: 'storage-config',
    archetype: 'storage-blade',
    role: '集群级真实持久化存储资源对象',
    summary: '由管理员预置或 StorageClass 动态创建的存储实体，其生命周期完全独立于任何 Pod。',
    what: 'PersistentVolume（PV）是集群级别的一块真实存储资源（如云盘 EBS、NFS、Ceph RBD、本地 SSD），它封装了容量、访问模式（RWO/ROX/RWX/RWOP）、回收策略（Delete/Retain）以及底层 CSI 驱动参数。',
    why: '存储与计算必须解耦：如果直接把底层云盘 ID 或 NFS 地址写死在 Pod YAML 里，应用就失去了跨环境可移植性，且开发者必须理解复杂的存储基础设施细节。',
    how: 'PV 可以由管理员静态创建，更常见的是由 StorageClass 动态自动供应（Dynamic Provisioning）。注意生产关键数据的 PV 回收策略建议设置为 `Retain`，防止误删 PVC 时连带永久擦除云盘上的生产数据。',
    keyPoints: [
      '属于集群级资源，不隶属于任何 Namespace',
      '核心生命周期：Available → Bound → Released',
      '访问模式：RWO（单节点读写）、RWX（多节点共享读写）',
      '核心数据库建议 reclaimPolicy 设为 Retain',
    ],
    yamlSnippet: `kubectl get pv
# 关键字段：CAPACITY / ACCESS MODES / RECLAIM POLICY / STATUS / CLAIM`,
  },
  {
    id: 'pvc',
    name: 'PersistentVolumeClaim (PVC)',
    englishName: 'PersistentVolumeClaim',
    aliases: ['pvc', '持久卷声明'],
    layer: 'storage-config',
    archetype: 'storage-blade',
    isCore: true,
    role: '面向应用开发者的持久化存储“申请单”',
    summary: '声明所需的存储容量、访问模式与 StorageClass，自动绑定匹配的 PV 供 Pod 挂载使用。',
    what: 'PersistentVolumeClaim（PVC）是命名空间级资源，代表工作负载对持久存储的“需求声明”。就像 Pod 申请 Node 的 CPU/内存一样，PVC 向集群申请一块指定大小和访问模式的 PV，并将二者一对一绑定（Bound）。',
    why: '实现了“存储供给”与“存储消费”的职责分离：基础设施团队只管维护 StorageClass 和底层存储池，业务研发只需声明“我要 20Gi RWO SSD”，无需关心背后是云盘还是分布式存储。',
    how: '在 Pod 中通过 `volumes[].persistentVolumeClaim.claimName` 引用 PVC。如果 Pod 调度与云盘所在可用区（AZ）强相关，对应的 StorageClass 应设置 `volumeBindingMode: WaitForFirstConsumer`，推迟到 Pod 完成调度后再在目标 AZ 动态创建 PV，避免出现无法跨区挂载的死锁。',
    keyPoints: [
      '命名空间级对象，与 PV 形成一对一绑定',
      '处于 Pending 时首先检查 StorageClass 与配额',
      '删除仍被 Pod 使用的 PVC 会触发保护机制暂缓销毁',
      '支持在不停机情况下在线扩容（需底层驱动支持）',
    ],
    yamlSnippet: `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: web-data-pvc
spec:
  storageClassName: gp3-csi
  accessModes: ["ReadWriteOnce"]
  resources:
    requests:
      storage: 20Gi`,
  },
  {
    id: 'storageclass',
    name: 'StorageClass',
    englishName: 'StorageClass',
    aliases: ['sc', '存储类', '动态供应'],
    layer: 'storage-config',
    archetype: 'storage-blade',
    role: '定义不同性能等级的动态存储模板',
    summary: '声明底层 CSI 供应器与参数模板，使系统能在收到 PVC 时全自动按需创建对应 PV。',
    what: 'StorageClass（SC）是集群管理员用于描述不同“存储档位”的蓝图资源（如 `ssd-fast`、`standard-hdd`、`nfs-shared`）。它指定了 `provisioner`（通常是 CSI 驱动名称）、磁盘类型参数、回收策略、是否允许扩容及卷绑定模式。',
    why: '手工预先创建成百上千个 PV 根本无法匹配云原生弹性伸缩。StorageClass 结合动态供应机制，实现“提交 PVC → 自动向云盘/存储集群发盘 → 自动绑定 Pod”的全自动化流水线。',
    how: '推荐为不同等级的 StorageClass 开启 `allowVolumeExpansion: true`；对可用区敏感的块存储务必配置 `volumeBindingMode: WaitForFirstConsumer`，确保 PV 创建在最终运行 Pod 的那个可用区内。',
    keyPoints: [
      '消除手工预建静态 PV 的运维负担',
      'WaitForFirstConsumer 避免跨可用区挂载失败',
      '支持设置集群默认 StorageClass 注解',
    ],
    yamlSnippet: `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: gp3-csi
provisioner: ebs.csi.aws.com
volumeBindingMode: WaitForFirstConsumer
allowVolumeExpansion: true
reclaimPolicy: Retain
parameters:
  type: gp3`,
  },
  {
    id: 'csi',
    name: 'CSI 存储接口',
    englishName: 'Container Storage Interface (CSI)',
    aliases: ['csi', '存储驱动', 'snapshot'],
    layer: 'storage-config',
    archetype: 'extension-module',
    role: '解耦 K8s 与各类底层存储系统的标准规范',
    summary: '通过标准 gRPC 插件体系接入云盘、Ceph、NFS 等第三方存储，支持快照、克隆与在线扩容。',
    what: 'CSI（Container Storage Interface）是容器编排系统与存储厂商之间的跨平台标准接口。存储厂商只需开发一套 CSI 驱动插件（包含 Controller 插件与 Node DaemonSet 插件），即可在 Kubernetes 中提供卷创建、挂载、快照与扩容能力。',
    why: '早期 K8s 把各种存储驱动硬编码在核心代码（in-tree）里，任何存储 Bug 修复都得跟着 K8s 发大版本。CSI 将存储驱动彻底外置为独立容器化插件，极大提升了迭代速度与安全性。',
    how: '生命周期联动：PVC 触发 `external-provisioner` 调 CSI Controller 创建真实存储卷 → Pod 调度到某 Node 后 `external-attacher` 将卷附加到该 Node → 目标节点上的 kubelet 调用本机 CSI Node 插件完成格式化与 Mount 挂载。',
    keyPoints: [
      '全面替代早期 in-tree 存储代码',
      '通常由 Controller Deployment + Node DaemonSet 组成',
      '标准化支持卷快照（VolumeSnapshot）与动态扩容',
    ],
    yamlSnippet: `# 查看集群已注册的 CSI 驱动
kubectl get csidrivers`,
  },
  {
    id: 'configmap',
    name: 'ConfigMap',
    englishName: 'ConfigMap',
    aliases: ['cm', 'config', '配置字典'],
    layer: 'storage-config',
    archetype: 'config-capsule',
    role: '存储非敏感应用配置的键值对对象',
    summary: '将环境变量、配置文件与命令行参数从容器镜像中剥离，实现一份镜像多环境部署。',
    what: 'ConfigMap 是以键值对（支持多行文本与配置文件内容）保存非敏感配置数据的命名空间级资源对象。它可以通过环境变量（`env`/`envFrom`）或 Volume 文件挂载的形式注入到 Pod 容器中。',
    why: '如果把开发/测试/生产配置硬编码在容器镜像内，每修改一行配置就必须重新构建和推送镜像，严重违背十二要素应用原则。ConfigMap 实现“代码镜像与环境配置彻底解耦”。',
    how: '以 Volume 挂载时，kubelet 会定期自动同步 ConfigMap 更新到容器文件（注意使用 `subPath` 时不会自动热更新！）；而通过环境变量注入的配置在 Pod 启动后不会自动变化，需滚动重启 Deployment（或借助 Helm checksum 注解触发重启）。',
    keyPoints: [
      '严禁在 ConfigMap 中存放密码、私钥等敏感数据',
      '单个对象大小限制为 1MiB（受 etcd 限制）',
      '环境变量注入与 subPath 挂载不支持自动热更新',
      '可设置 immutable: true 提升大规模集群性能并防误改',
    ],
    yamlSnippet: `apiVersion: v1
kind: ConfigMap
metadata:
  name: app-config
data:
  LOG_LEVEL: "info"
  app.yaml: |
    port: 8080`,
  },
  {
    id: 'secret',
    name: 'Secret',
    englishName: 'Secret',
    aliases: ['sec', '密钥', 'tls', '密码'],
    layer: 'storage-config',
    archetype: 'config-capsule',
    role: '保存密码、Token、TLS 证书等敏感凭证',
    summary: '专门用于敏感数据的命名空间级对象，支持多种凭证类型、独立 RBAC 隔离与 etcd 静态加密。',
    what: 'Secret 用于存放少量敏感信息（如数据库密码、API Token、SSH 私钥、TLS 证书及镜像拉取凭证 `dockerconfigjson`）。默认仅作 Base64 编码存储（并非加密！），必须配合 RBAC 控制与静态加密保障安全。',
    why: '敏感凭证不应提交到 Git 仓库、镜像层或普通 ConfigMap 中。使用独立的 Secret 资源类型可以对其单独设置最小权限 RBAC、审计日志与内存文件系统（tmpfs）挂载，减少泄露风险。',
    how: '生产最佳实践：1）在 kube-apiserver 中开启 etcd 静态加密（EncryptionConfiguration）；2）通过 RBAC 限制仅必要服务账户可读；3）优先采用外部密钥管理（External Secrets Operator / Vault / KMS）同步注入；4）尽量通过只读 Volume 挂载而非环境变量防日志意外泄露。',
    keyPoints: [
      'Base64 只是编码，绝非加密！生产必开静态加密',
      '内置多种类型：Opaque、kubernetes.io/tls、dockerconfigjson',
      'Volume 挂载落于内存 tmpfs，不写入节点磁盘',
    ],
    yamlSnippet: `apiVersion: v1
kind: Secret
metadata:
  name: db-credentials
type: Opaque
stringData:
  username: app_user
  password: change-me-in-vault`,
  },

  // ======================== 安全、隔离与弹性 Security & Governance (7) ========================
  {
    id: 'namespace',
    name: 'Namespace',
    englishName: 'Namespace',
    aliases: ['ns', 'namespaces', '命名空间', '多租户'],
    layer: 'security-governance',
    archetype: 'policy-frame',
    isCore: true,
    role: '集群内部的逻辑隔离与资源命名边界',
    summary: '在同一物理集群中划分多个虚拟工作空间，用于团队隔离、名称防冲突、RBAC 授权与配额管控。',
    what: 'Namespace（命名空间）是 Kubernetes 中最基础的逻辑分区机制。大多数业务资源（Pod、Deployment、Service、ConfigMap、PVC）都归属于某个 Namespace；同一 Namespace 内同类资源名必须唯一，但不同 Namespace 间可重名。',
    why: '随着团队和微服务增多，把所有资源堆在 `default` 命名空间会导致命名冲突、误删灾难以及无法精细分配资源和权限。Namespace 提供了一个低成本的逻辑围栏。',
    how: '注意 Namespace **本身并不提供强网络隔离或强安全边界**！它通常必须与 RBAC（按命名空间授权）、ResourceQuota（按命名空间限额）及 NetworkPolicy（限制跨命名空间访问）组合使用。Node、PV、ClusterRole、StorageClass 等属于集群级资源，不在 Namespace 内。',
    keyPoints: [
      '划分资源命名作用域，避免重名与误操作',
      '自身不隔离网络流量，须配合 NetworkPolicy',
      '删除 Namespace 会级联删除其中全部资源对象',
      '配合 RBAC + ResourceQuota 构成多租户治理基线',
    ],
    yamlSnippet: `apiVersion: v1
kind: Namespace
metadata:
  name: payments-prod
  labels:
    env: prod`,
  },
  {
    id: 'service-account',
    name: 'ServiceAccount',
    englishName: 'ServiceAccount',
    aliases: ['sa', '服务账户', '身份'],
    layer: 'security-governance',
    archetype: 'policy-frame',
    role: '为 Pod 内运行的进程提供集群身份凭证',
    summary: '区别于人类用户的机器身份对象，通过投射短期自动轮转的 JWT Token 供 Pod 调用 API Server。',
    what: 'ServiceAccount（SA）是 Kubernetes 为运行在 Pod 里的应用程序、控制器和 Operator 提供的非人类身份。现代 K8s 会通过 Projected Volume 将具备过期时间与 Audience 绑定的短期 JWT Token 自动挂载到容器中。',
    why: '很多组件（如 Ingress Controller、Prometheus、Operator）需要向 API Server 查询资源状态。如果共享高权限管理员凭证，一旦单一 Pod 被入侵就会危及整个集群。ServiceAccount 为每个应用赋予最小权限的独立身份。',
    how: '生产安全基线：禁止所有业务共用默认的 `default` SA；无需访问 API Server 的业务 Pod 显式设置 `automountServiceAccountToken: false`；在公有云上结合 IRSA / Workload Identity 将 ServiceAccount 安全映射为云 IAM 角色。',
    keyPoints: [
      'ServiceAccount 代表应用/Pod 身份，绑定 RBAC 授权',
      '现代版本自动轮转短期 Bound Token',
      '不调 K8s API 的业务建议关闭 automountServiceAccountToken',
    ],
    yamlSnippet: `apiVersion: v1
kind: ServiceAccount
metadata:
  name: metrics-reader
automountServiceAccountToken: true`,
  },
  {
    id: 'rbac',
    name: 'RBAC 权限控制',
    englishName: 'RBAC',
    aliases: ['role', 'clusterrole', 'rolebinding', 'clusterrolebinding', '权限'],
    layer: 'security-governance',
    archetype: 'policy-frame',
    isCore: true,
    role: '基于角色的最小权限 API 访问控制',
    summary: '通过 Role/ClusterRole 定义“能对哪些资源做什么动作”，再经 Binding 授予用户或 ServiceAccount。',
    what: 'RBAC（Role-Based Access Control）是 Kubernetes 默认的鉴权机制，由四类对象构成：`Role`（命名空间内权限集）、`ClusterRole`（集群级或可跨命名空间复用的权限集）、`RoleBinding` 与 `ClusterRoleBinding`（将角色绑定给主体 Subject）。',
    why: '没有细粒度权限控制，任何拿到 kubeconfig 或 Pod Token 的进程都可以读取全集群 Secret 或删除生产 Deployment。RBAC 采用“默认拒绝、纯白名单叠加”原则，保障运维与业务最小权限安全。',
    how: '排查权限报错时，最实用命令是 `kubectl auth can-i <verb> <resource> --as=system:serviceaccount:<ns>:<sa>`。切忌随手把业务绑定到 `cluster-admin`，也避免在 Role 中使用通配符 `*` 和随意放开 `secrets`/`pods/exec` 权限。',
    keyPoints: [
      'Role = 命名空间权限；ClusterRole = 集群权限/复用模板',
      '纯白名单机制（Additive），默认拒绝一切请求',
      'RoleBinding 可引用 ClusterRole 但作用域限缩在本 NS',
      '善用 `kubectl auth can-i` 快速验证权限',
    ],
    yamlSnippet: `apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: pod-reader
rules:
  - apiGroups: [""]
    resources: ["pods"]
    verbs: ["get", "list", "watch"]`,
  },
  {
    id: 'resource-quota',
    name: 'ResourceQuota',
    englishName: 'ResourceQuota',
    aliases: ['quota', 'rq', '资源配额'],
    layer: 'security-governance',
    archetype: 'policy-frame',
    role: '限制单个 Namespace 的资源消耗总量上限',
    summary: '约束命名空间内所有 Pod 的 CPU/内存总请求、PVC 总容量以及对象数量上限，防吵闹邻居。',
    what: 'ResourceQuota 作用于 Namespace 层面，用来限制该租户可以消耗的集群资源总量，包括计算资源（`requests.cpu`、`limits.memory`）、存储总量（`requests.storage`）以及各类 K8s 对象计数（如最多 50 个 Pod、10 个 LoadBalancer）。',
    why: '在多团队共享集群中，某个失控的压测任务或内存配置错误可能瞬间吃光整集群算力，导致核心线上业务被驱逐（Noisy Neighbor 问题）。ResourceQuota 为每个命名空间划出硬性资源预算。',
    how: '一旦 Namespace 启用了 CPU/内存配额，所有新建 Pod 必须显式指定 `requests`/`limits`（否则会被准入控制器拒绝）。因此通常必须与 `LimitRange` 搭配使用，由后者为未声明的容器自动填补默认值。',
    keyPoints: [
      'Namespace 级资源预算硬上限',
      '启用计算配额后 Pod 必须声明 requests/limits',
      '通常与 LimitRange 成对部署',
    ],
    yamlSnippet: `apiVersion: v1
kind: ResourceQuota
metadata:
  name: team-a-quota
spec:
  hard:
    requests.cpu: "16"
    requests.memory: 32Gi
    pods: "50"`,
  },
  {
    id: 'limit-range',
    name: 'LimitRange',
    englishName: 'LimitRange',
    aliases: ['lr', 'limitrange', '默认限额'],
    layer: 'security-governance',
    archetype: 'policy-frame',
    role: '为单容器/Pod 设置默认与极值资源约束',
    summary: '防止出现无限制“裸奔”容器或单容器申请超大资源，并为缺省值自动填充默认 requests/limits。',
    what: 'LimitRange 属于命名空间级策略对象，在准入阶段约束**单个** Container、Pod 或 PVC 的最小/最大资源值，并为未显式填报资源的容器自动注入默认 `defaultRequest` 与 `default`。',
    why: 'ResourceQuota 管的是“团队总和”，却无法防止单个容器填错单位（比如把 `2Gi` 写成 `200Gi`）或漏填字段导致调度器无法合理规划装箱密度。LimitRange 补齐了单对象维度的防呆与默认基线。',
    how: '修改 LimitRange 仅对后续新建或更新的 Pod 生效，不会影响已经在运行的旧 Pod。配合 Namespace 初始化模板一起下发，是企业级多租户平台的标准动作。',
    keyPoints: [
      '约束单个容器/Pod/PVC 的 min / max / default',
      '在 Mutating 准入阶段自动补齐缺省资源配置',
      '变更不追溯影响已运行的存量 Pod',
    ],
    yamlSnippet: `apiVersion: v1
kind: LimitRange
metadata:
  name: default-limits
spec:
  limits:
    - type: Container
      default: { cpu: 500m, memory: 512Mi }
      defaultRequest: { cpu: 100m, memory: 128Mi }`,
  },
  {
    id: 'hpa',
    name: 'HPA 自动扩缩容',
    englishName: 'HorizontalPodAutoscaler',
    aliases: ['hpa', 'autoscaler', '弹性伸缩'],
    layer: 'security-governance',
    archetype: 'scale-ring',
    role: '根据负载指标自动增减工作负载副本数',
    summary: '周期性拉取 CPU/内存或自定义业务指标（如 QPS），动态调整 Deployment/StatefulSet 的 replicas。',
    what: 'HorizontalPodAutoscaler（HPA）是一个内置弹性控制器，每隔同步周期（默认 15 秒）从 `metrics-server` 或自定义指标适配器读取负载，按公式 `期望副本数 = ceil(当前副本数 × 当前指标 / 目标指标)` 动态伸缩目标工作负载。',
    why: '业务流量具有明显的波峰波谷：按峰值常备机器浪费大量云成本，按平时备量则在突发流量时雪崩宕机。HPA 把扩容响应从人工分钟/小时级缩短到秒级闭环。',
    how: '使用前提：目标容器**必须配置 `resources.requests`**（否则无法计算 CPU/内存利用率百分比），且集群需运行 `metrics-server`（由 API 聚合层暴露）。生产建议开启 `behavior` 缩容稳定窗口（如 300s），避免流量毛刺引发抖动扩缩（Thrashing）。',
    keyPoints: [
      '目标容器必须声明 resources.requests',
      '基础指标依赖 metrics-server (API 聚合层)',
      '合理配置 scaleDown.stabilizationWindowSeconds 防抖动',
      '事件驱动（如队列长度）场景可结合 KEDA',
    ],
    yamlSnippet: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: web-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: web-api
  minReplicas: 2
  maxReplicas: 20
  metrics:
    - type: Resource
      resource:
        name: cpu
        target: { type: Utilization, averageUtilization: 70 }`,
  },
  {
    id: 'pdb',
    name: 'PodDisruptionBudget',
    englishName: 'PodDisruptionBudget',
    aliases: ['pdb', '中断预算', '可用性保护'],
    layer: 'security-governance',
    archetype: 'policy-frame',
    role: '限制节点维护等自愿中断时的同时不可用 Pod 数',
    summary: '在集群升级、节点 drain 排空等操作中，保证核心业务始终维持最低可用副本底线。',
    what: 'PodDisruptionBudget（PDB）是一种可用性保护策略对象。它通过 `minAvailable`（最少存活数）或 `maxUnavailable`（最多允许中断数）声明在发生“自愿中断”（如 `kubectl drain`、节点池轮换升级）时，业务能容忍的最小冗余度。',
    why: '在集群滚动升级或节点缩容时，如果没有 PDB 约束，自动化运维工具可能同时把某个服务的所有 3 个副本排空，造成本来完全可避免的线上停服。',
    how: '注意 PDB 仅拦截“自愿驱逐（Eviction API）”，**无法阻止**节点突发宕机、内核崩溃或人为 `kubectl delete pod` 等非自愿中断。特别警惕误配置陷阱：若 Deployment 仅 1 个副本却把 PDB 设为 `minAvailable: 1`，将永久卡死节点 drain！',
    keyPoints: [
      '仅保护自愿中断（drain/升级），不拦物理故障',
      '推荐对多副本无状态服务配置 maxUnavailable: 1 或 25%',
      '切忌对单副本服务误设 minAvailable: 1 导致升级阻塞',
    ],
    yamlSnippet: `apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: web-pdb
spec:
  minAvailable: 2
  selector:
    matchLabels: { app: web-api }`,
  },

  // ======================== 扩展与可观测运维 Extensibility & Ops (4) ========================
  {
    id: 'label-selector',
    name: 'Label 与 Selector',
    englishName: 'Labels & Selectors',
    aliases: ['label', 'selector', '标签', '选择器'],
    layer: 'extensibility',
    archetype: 'extension-module',
    isCore: true,
    role: '松耦合编织 K8s 全图谱关系的粘合剂',
    summary: '以自由键值对标记任意资源对象，让 Deployment、Service、NetworkPolicy、PDB 精准动态关联目标。',
    what: 'Label 是附着在任意 K8s 对象上的键值对元数据（如 `app: web-api`、`env: prod`、`version: v2`），Selector 则是基于等值或集合表达式筛选对象的查询谓词。',
    why: '在高度动态的集群中，如果靠资源名或 IP 硬编码关联组件，系统会脆弱不堪。Label 与 Selector 实现了“面向属性动态绑定”，让控制器、服务发现、网络策略与弹性预算完全解耦且可随时自由组合。',
    how: '建议统一遵循官方推荐标签规范（`app.kubernetes.io/name`、`instance`、`version`、`component`）。切记：区分用途不同的元数据——用于筛选查询和绑定的放 `labels`；用于记录长文本、构建链接或工具配置的放 `annotations`。',
    keyPoints: [
      'K8s 中“万物互联”的核心松耦合机制',
      'Service、ReplicaSet、NetworkPolicy、PDB 全依赖它绑定',
      'Labels 用于查询与选择；Annotations 用于非索引元数据',
    ],
    yamlSnippet: `metadata:
  labels:
    app.kubernetes.io/name: web-api
    app.kubernetes.io/version: "2.1.0"
    env: prod`,
  },
  {
    id: 'crd',
    name: 'CRD 自定义资源',
    englishName: 'CustomResourceDefinition',
    aliases: ['crd', 'cr', 'custom-resource', '自定义资源'],
    layer: 'extensibility',
    archetype: 'extension-module',
    role: '不改源码即可向 K8s API 注入新资源类型',
    summary: '向 kube-apiserver 注册全新的声明式对象 Schema（CR），让集群原生支持数据库、证书等领域概念。',
    what: 'CRD（CustomResourceDefinition）允许开发者在不重新编译 Kubernetes 的前提下，动态定义全新的 API 资源类型（如 `Certificate`、`Prometheus`、`KafkaCluster`）。提交 CRD 后，用户即可像操作 Pod 一样用 `kubectl get/apply` 管理自定义资源（CR），数据自动持久化到 etcd。',
    why: '内置原语（Deployment/Service）只覆盖通用容器编排，无法表达特定中间件的复杂领域语义（例如“一份高可用 MySQL 集群的备份窗口和主从延迟阈值”）。CRD 把领域知识一等化进声明式 API。',
    how: 'CRD 定义必须附带严谨的 OpenAPI v3 Schema 校验、可选的 `status` 子资源与打印列（`additionalPrinterColumns`）。注意：CRD 本身只解决“能存能查 Schema”，让它真正干活需要配合自定义控制器（Operator）。',
    keyPoints: [
      '无需修改 K8s 核心源码即可扩展声明式 API',
      '资源数据仍由 kube-apiserver 校验并存入 etcd',
      'CRD 定义 Schema，Operator 赋予运行时行为',
    ],
    yamlSnippet: `apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: databases.example.io
spec:
  group: example.io
  scope: Namespaced
  names: { kind: Database, plural: databases }`,
  },
  {
    id: 'operator',
    name: 'Operator 模式',
    englishName: 'Operator Pattern',
    aliases: ['operator', 'controller', '运维机器人', 'kubebuilder'],
    layer: 'extensibility',
    archetype: 'extension-module',
    role: 'CRD + 自定义控制器：将资深运维经验代码化',
    summary: '持续 Watch 自定义资源（CR），自动完成有状态中间件的部署、扩缩容、备份与故障转移闭环。',
    what: 'Operator 是“领域专属 CRD + 自定义控制器”的架构模式，常借助 Kubebuilder 或 Operator SDK 编写，并作为 Deployment 运行在集群中。它把人类 SRE 处理复杂系统的运维手册编码成永不疲倦的自动化调谐循环。',
    why: '通用 Deployment/StatefulSet 只懂拉起进程，不懂如何做 MySQL 主从切换、Kafka 分区重平衡或 TLS 证书提前续期。Operator 让中间件和基础设施真正具备了“云原生自动驾驶”能力。',
    how: '常见成熟案例：`cert-manager`（自动续期 TLS 证书）、`Prometheus Operator`（管理监控采集规则）、`CloudNativePG`（管理高可用 PostgreSQL）。开发关键是保证调谐函数（Reconcile）完全**幂等**并善用 Finalizer 做优雅清理。',
    keyPoints: [
      '公式：Operator = CRD（数据结构） + Controller（控制循环）',
      '核心原则：Reconcile 函数必须幂等且可重入',
      '用 Finalizer 在对象删除前完成外部资源安全回收',
    ],
    yamlSnippet: `# 典型 Operator 运行闭环
# Watch CR -> Compare Desired vs Actual -> Apply State -> Update .status`,
  },
  {
    id: 'helm',
    name: 'Helm 包管理器',
    englishName: 'Helm',
    aliases: ['helm', 'chart', '包管理', 'release'],
    layer: 'extensibility',
    archetype: 'extension-module',
    role: 'Kubernetes 的应用模板化打包与版本发布工具',
    summary: '将一组相关联的 YAML 清单打包为可复用 Chart，通过 values 参数化实现跨环境部署与一键回滚。',
    what: 'Helm 是 Kubernetes 生态最流行的包管理器，核心概念包括 `Chart`（模板与默认配置的打包单元）、`values.yaml`（环境差异覆盖参数）与 `Release`（某 Chart 在集群中的一次具体安装实例及其版本历史）。',
    why: '一个完整应用通常包含 Deployment、Service、Ingress、ConfigMap、RBAC、HPA、PDB 等十余个相互引用的 YAML 文件。纯手写复制粘贴维护多环境（dev/staging/prod）极其容易漂移出错且难以整体回滚。',
    how: 'Helm 本质上是无服务端的客户端渲染引擎（v3）：渲染 Go 模板 → 通过 kube-apiserver 下发资源 → 将每次 Release 元数据压缩保存在集群 Secret 中。生产推荐结合 GitOps（如 Argo CD / Flux）管理 Helm Chart 声明式漂移检测。',
    keyPoints: [
      'Chart = 安装包；Values = 参数；Release = 部署实例',
      'Helm v3 已移除 Tiller 服务端，直接依赖用户 kubeconfig',
      '发布历史保存在 Namespace 的 Secret 中支持一键回滚',
    ],
    yamlSnippet: `# 使用参数化 values 原子安装或升级 Release
helm upgrade --install web-api ./charts/web-api \\
  -n prod -f values-prod.yaml --atomic`,
  },
];
