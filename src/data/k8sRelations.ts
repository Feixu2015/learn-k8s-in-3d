import type { K8sRelation, RelationType } from '../types/k8s';

interface RawRelation {
  s: string;
  t: string;
  type: RelationType;
  label: string;
  explanation: string;
}

const RAW_RELATIONS: RawRelation[] = [
  // Control Plane core
  { s: 'kube-apiserver', t: 'etcd', type: 'persists', label: '持久化集群状态', explanation: 'kube-apiserver 是唯一直接读写 etcd 的组件，所有资源对象变更经校验后以 MVCC 事务写入 etcd。' },
  { s: 'kube-apiserver', t: 'admission-controller', type: 'secures', label: '调用准入插件链', explanation: '请求在通过认证鉴权后、写入 etcd 前，依次经过 Mutating 变更与 Validating 校验准入控制。' },
  { s: 'kube-apiserver', t: 'rbac', type: 'secures', label: '执行鉴权决策', explanation: '每次 API 请求都会由 kube-apiserver 依据 RBAC Role/ClusterRole 规则判断允许或拒绝。' },
  { s: 'kube-apiserver', t: 'api-aggregation', type: 'extends', label: '转发聚合 API', explanation: 'kube-apiserver 内置聚合层，将 APIService 注册的扩展路径透明代理至第三方 API Server。' },
  { s: 'kube-scheduler', t: 'kube-apiserver', type: 'observes', label: '监听未调度 Pod', explanation: '调度器持续 Watch API Server 中 nodeName 为空的 Pod，并将选定的绑定结果写回 API Server。' },
  { s: 'kube-scheduler', t: 'pod', type: 'schedules', label: '筛选节点并绑定 Pod', explanation: '通过 Filter 预选与 Score 优选算法，为新创建的 Pod 确定最合适的运行 Node。' },
  { s: 'kube-scheduler', t: 'node', type: 'observes', label: '评估节点容量与污点', explanation: '结合 Node 的 Allocatable 资源、标签、亲和性与污点容忍度执行放置决策。' },
  { s: 'kube-controller-manager', t: 'kube-apiserver', type: 'observes', label: '驱动调谐控制循环', explanation: '内置控制器通过 SharedInformer 监听 API Server 资源变化并提交期望状态收敛操作。' },
  { s: 'kube-controller-manager', t: 'deployment', type: 'manages', label: '运行 Deployment 控制器', explanation: '协调 Deployment 滚动更新与回滚，管理其下属多个版本的 ReplicaSet。' },
  { s: 'kube-controller-manager', t: 'replicaset', type: 'manages', label: '运行 ReplicaSet 控制器', explanation: '确保每个 ReplicaSet 匹配的 Pod 副本数始终等于期望值。' },
  { s: 'kube-controller-manager', t: 'statefulset', type: 'manages', label: '运行 StatefulSet 控制器', explanation: '维护有序编号、稳定 DNS 与独立 PVC 绑定的有状态 Pod 集合。' },
  { s: 'kube-controller-manager', t: 'daemonset', type: 'manages', label: '运行 DaemonSet 控制器', explanation: '监听节点增减，确保每台符合条件的 Node 上恰好运行一个守护 Pod。' },
  { s: 'kube-controller-manager', t: 'job', type: 'manages', label: '运行 Job 控制器', explanation: '追踪批处理任务的成功完成次数并按 backoffLimit 执行退避重试。' },
  { s: 'kube-controller-manager', t: 'cronjob', type: 'manages', label: '运行 CronJob 控制器', explanation: '根据 Cron 表达式与时区定期创建对应的 Job 对象。' },
  { s: 'kube-controller-manager', t: 'endpoints-slice', type: 'manages', label: '同步 EndpointSlice', explanation: '根据 Service 选择器与 Pod Readiness 状态实时更新后端端点切片。' },
  { s: 'kube-controller-manager', t: 'node', type: 'observes', label: '监控节点健康与驱逐', explanation: 'Node Controller 监控 kubelet 心跳租约，节点失联超时后标记 NotReady 并驱逐 Pod。' },
  { s: 'kube-controller-manager', t: 'hpa', type: 'manages', label: '运行 HPA 控制循环', explanation: '周期拉取指标计算期望副本数并更新工作负载的 scale 子资源。' },
  { s: 'kube-controller-manager', t: 'pdb', type: 'manages', label: '维护中断预算状态', explanation: '实时统计 PDB 保护范围内健康 Pod 数，供 Eviction API 判断是否允许驱逐。' },
  { s: 'cloud-controller-manager', t: 'kube-apiserver', type: 'observes', label: '同步云基础设施状态', explanation: '通过 API Server 监听 LoadBalancer Service 与节点生命周期事件，调用云厂商 API。' },
  { s: 'cloud-controller-manager', t: 'node', type: 'manages', label: '初始化云节点元数据', explanation: '为新加入云主机补充拓扑 Zone/Region 标签，并自动清理已销毁的云实例 Node 对象。' },
  { s: 'cloud-controller-manager', t: 'service', type: 'exposes', label: '供应云负载均衡器', explanation: '为 type: LoadBalancer 的 Service 自动创建并绑定云平台四层负载均衡器。' },
  { s: 'admission-controller', t: 'resource-quota', type: 'secures', label: '强制执行总量配额', explanation: '内置 ResourceQuota 准入插件在写入前拦截超出命名空间资源预算的请求。' },
  { s: 'admission-controller', t: 'limit-range', type: 'configures', label: '校验并注入默认限额', explanation: 'LimitRanger 准入插件检查单容器极值并自动补全缺失的 requests/limits。' },
  { s: 'admission-controller', t: 'namespace', type: 'secures', label: '拦截已终止命名空间', explanation: 'NamespaceLifecycle 准入插件防止向不存在或正在 Deleting 的命名空间写入资源。' },

  // Node & Runtime
  { s: 'node', t: 'kubelet', type: 'manages', label: '宿主运行节点代理', explanation: '每个 Node 上以系统服务形式运行 kubelet，负责该节点上全部 Pod 的执行与回报。' },
  { s: 'node', t: 'kube-proxy', type: 'manages', label: '宿主运行网络代理', explanation: 'kube-proxy 在每个 Node 上维护内核态 iptables/IPVS/nftables 转发规则。' },
  { s: 'node', t: 'container-runtime', type: 'depends_on', label: '提供底层容器引擎', explanation: '节点依托 containerd 或 CRI-O 执行镜像拉取与容器进程创建。' },
  { s: 'kubelet', t: 'kube-apiserver', type: 'observes', label: '上报心跳与 Pod 状态', explanation: 'kubelet Watch 绑定到本节点的 Pod，并持续向 API Server 同步运行状况和 Lease 心跳。' },
  { s: 'kubelet', t: 'pod', type: 'manages', label: '拉起并维护 Pod 生命周期', explanation: '协调 CRI、CNI 和 CSI 完成 Pod 沙箱创建、容器启动、镜像拉取与回收。' },
  { s: 'kubelet', t: 'container-runtime', type: 'depends_on', label: '经 CRI 接口调用运行时', explanation: '通过标准 gRPC CRI 协议指挥容器运行时启停容器并采集日志。' },
  { s: 'kubelet', t: 'cni', type: 'depends_on', label: '调用 CNI 配置 Pod 网络', explanation: '在创建 Pod 沙箱时调用节点 CNI 插件分配独立 IP 并接入集群网络。' },
  { s: 'kubelet', t: 'csi', type: 'depends_on', label: '调用 CSI 挂载存储卷', explanation: '将附加到节点的持久化存储块设备格式化并挂载进 Pod 容器目录。' },
  { s: 'kubelet', t: 'probe', type: 'observes', label: '定期执行健康探针', explanation: '执行 Startup、Readiness 与 Liveness 探测，决定容器重启或就绪状态上报。' },
  { s: 'kubelet', t: 'volume', type: 'persists', label: '投影并挂载各类卷', explanation: '将 ConfigMap、Secret、emptyDir 及 PVC 对应目录挂载到容器内部。' },
  { s: 'kube-proxy', t: 'service', type: 'exposes', label: '实现虚拟 IP 转发', explanation: '监听 Service 定义并在内核层生成 ClusterIP/NodePort 负载均衡规则。' },
  { s: 'kube-proxy', t: 'endpoints-slice', type: 'observes', label: '追踪健康后端 Pod IP', explanation: '根据 EndpointSlice 动态刷新 DNAT 目标地址池，确保只转发至就绪 Pod。' },
  { s: 'container-runtime', t: 'container', type: 'manages', label: '创建与销毁容器进程', explanation: '解压 OCI 镜像层并通过 runc 等底层引擎启动受隔离的容器进程。' },
  { s: 'container-runtime', t: 'cgroups-namespaces', type: 'depends_on', label: '应用内核隔离与限流', explanation: '将容器进程放入独立的 Namespaces 与按 limits 计算的 Cgroups 控制组中。' },
  { s: 'container', t: 'cgroups-namespaces', type: 'depends_on', label: '受限于资源配额与视图', explanation: '内存超限由内核 OOM Killer 终止（137），CPU 超限触发 CFS 节流限速。' },

  // Workloads
  { s: 'deployment', t: 'replicaset', type: 'manages', label: '编排多版本 ReplicaSet', explanation: '每次模板变更生成新 ReplicaSet，按 maxSurge/maxUnavailable 平滑调整副本数。' },
  { s: 'replicaset', t: 'pod', type: 'manages', label: '保活并扩缩 Pod 副本', explanation: '持续对比标签匹配的存活 Pod 数量与期望 replicas，不足即创建。' },
  { s: 'statefulset', t: 'pod', type: 'manages', label: '有序管理编号 Pod', explanation: '以固定序号（app-0, app-1）创建和重启 Pod，确保稳定网络与存储身份。' },
  { s: 'statefulset', t: 'headless-service', type: 'depends_on', label: '依赖稳定独立 DNS', explanation: '配合 Headless Service 为每个副本分配可预测的稳定 FQDN 地址。' },
  { s: 'statefulset', t: 'pvc', type: 'persists', label: '按模板自动申请独立 PVC', explanation: '通过 volumeClaimTemplates 为每个序号副本生成专属持久化卷声明。' },
  { s: 'daemonset', t: 'pod', type: 'manages', label: '按节点部署守护 Pod', explanation: '在每个符合调度条件的 Node 上自动维持且仅维持一个 Pod 副本。' },
  { s: 'daemonset', t: 'node', type: 'schedules', label: '随节点扩缩自动覆盖', explanation: '新节点加入自动拉起对应 Pod，如 kube-proxy、CNI 与日志采集 Agent。' },
  { s: 'cronjob', t: 'job', type: 'manages', label: '按计划周期创建 Job', explanation: '在每次 Cron 触发时刻生成一个新的 Job 实例并执行并发与历史限制策略。' },
  { s: 'job', t: 'pod', type: 'manages', label: '拉起一次性任务 Pod', explanation: '管理运行至 Exit 0 退出的批处理 Pod，失败按策略退避重试。' },
  { s: 'pod', t: 'container', type: 'manages', label: '封装协作业务容器', explanation: '一个 Pod 容纳一个或多个共享 Pause 网络栈与存储卷的容器。' },
  { s: 'pod', t: 'init-container', type: 'manages', label: '前置顺序运行初始化容器', explanation: '所有 Init Container 依次成功退出后，主业务容器才会被启动。' },
  { s: 'pod', t: 'volume', type: 'persists', label: '声明共享与持久存储卷', explanation: '在 Pod 级别声明 Volume 并由内部多个容器按需挂载共享。' },
  { s: 'pod', t: 'node', type: 'schedules', label: '最终落点运行于节点', explanation: '经调度器绑定后由目标 Node 上的 kubelet 实际拉起执行。' },
  { s: 'pod', t: 'service-account', type: 'secures', label: '绑定运行时身份凭证', explanation: 'Pod 使用指定 ServiceAccount 的短期 JWT Token 访问 API Server。' },
  { s: 'pod', t: 'probe', type: 'observes', label: '内置健康探测声明', explanation: '通过探针将应用真实的启动、就绪与存活状态暴露给 kubelet。' },
  { s: 'init-container', t: 'volume', type: 'configures', label: '预填共享初始化数据', explanation: '常见模式是在 Init Container 中下载配置或执行预处理写入 emptyDir 供主容器读取。' },
  { s: 'probe', t: 'endpoints-slice', type: 'exposes', label: '控制流量摘除与接入', explanation: 'Readiness 探针失败会令 Pod 在 EndpointSlice 中标记为未就绪，立即暂停接流。' },

  // Networking
  { s: 'ingress', t: 'service', type: 'exposes', label: '七层域名路径转发至 Service', explanation: '将外部 HTTP/HTTPS Host+Path 规则映射到集群内部目标 Service。' },
  { s: 'gateway-api', t: 'service', type: 'exposes', label: '标准权重路由至 Service', explanation: 'HTTPRoute/GRPCRoute 等路由资源按权重、Header 等规则将流量转发到后端 Service。' },
  { s: 'gateway-api', t: 'ingress', type: 'extends', label: '面向角色升级替代 Ingress', explanation: '以标准化的 GatewayClass/Gateway/Route 架构替代碎片化的 Ingress Annotations。' },
  { s: 'service', t: 'endpoints-slice', type: 'manages', label: '关联后端真实端点', explanation: '每个带 selector 的 Service 都对应一组动态维护的 EndpointSlice。' },
  { s: 'service', t: 'pod', type: 'exposes', label: '聚合动态 Pod 提供稳定入口', explanation: '利用标签选择器匹配健康 Pod，隐藏实例 IP 变化实现四层负载均衡。' },
  { s: 'headless-service', t: 'service', type: 'extends', label: '无虚拟 IP 的特化 Service', explanation: 'clusterIP 设为 None，跳过代理转发直接提供 Pod 级 DNS 记录。' },
  { s: 'headless-service', t: 'coredns', type: 'exposes', label: '直返 Pod 真实 IP 记录', explanation: 'CoreDNS 为 Headless Service 后端每个 Pod 直接生成独立 A 记录。' },
  { s: 'endpoints-slice', t: 'pod', type: 'observes', label: '记录就绪 Pod IP 与端口', explanation: '精准追踪每个匹配 Pod 的 IP、容器端口及 ready/terminating 状态。' },
  { s: 'coredns', t: 'service', type: 'observes', label: '解析集群服务域名', explanation: '监听 Service 与 EndpointSlice，响应 `*.svc.cluster.local` 域名查询。' },
  { s: 'coredns', t: 'pod', type: 'configures', label: '注入容器 DNS 解析服务', explanation: 'kubelet 将 CoreDNS 服务地址写入每个 Pod 的 `/etc/resolv.conf`。' },
  { s: 'network-policy', t: 'pod', type: 'secures', label: '实施东西向白名单隔离', explanation: '限制哪些源/目的 Pod、Namespace 或网段可访问目标 Pod 的指定端口。' },
  { s: 'network-policy', t: 'cni', type: 'depends_on', label: '依赖 CNI 强制执行规则', explanation: '策略对象本身只是声明，须由 Calico/Cilium 等支持策略的 CNI 在节点落地。' },
  { s: 'cni', t: 'pod', type: 'configures', label: '分配独立 IP 与虚拟网卡', explanation: '创建 veth pair 并打通跨节点路由，满足“一 Pod 一 IP”网络模型。' },
  { s: 'cni', t: 'daemonset', type: 'depends_on', label: '通常以 DaemonSet 部署', explanation: '网络插件组件需覆盖集群每台 Node 以管理本机网络栈与路由。' },

  // Storage & Config
  { s: 'volume', t: 'pvc', type: 'persists', label: '引用持久卷声明', explanation: 'Pod 通过 Volume 挂载命名空间内已绑定的 PVC 来获得持久化目录。' },
  { s: 'volume', t: 'configmap', type: 'configures', label: '以文件形式投影配置', explanation: '将 ConfigMap 键值映射为容器内文件并支持定期热更新同步。' },
  { s: 'volume', t: 'secret', type: 'secures', label: '内存 tmpfs 挂载密钥', explanation: '以只读内存文件系统挂载 Secret 凭证，避免明文落入宿主机磁盘。' },
  { s: 'pvc', t: 'pv', type: 'persists', label: '一对一绑定底层 PV', explanation: '按容量与访问模式匹配可用 PV 或触发动态供应生成新 PV 并进入 Bound 状态。' },
  { s: 'pvc', t: 'storageclass', type: 'depends_on', label: '按档位请求动态发盘', explanation: '指定 storageClassName 后自动按模板参数调用供应器创建 PV。' },
  { s: 'storageclass', t: 'pv', type: 'manages', label: '动态自动供应 PV', explanation: '收到 PVC 请求时按规则向底层存储申请卷并自动创建对应 PV 对象。' },
  { s: 'storageclass', t: 'csi', type: 'depends_on', label: '指定 CSI 供应器驱动', explanation: 'provisioner 字段指向集群内已注册的 CSI 插件以执行真实存储操作。' },
  { s: 'pv', t: 'csi', type: 'depends_on', label: '依托 CSI 实现挂载与扩容', explanation: 'PV 的创建、Attach、Mount、快照及在线扩容均通过标准 CSI 接口调用存储系统。' },
  { s: 'csi', t: 'daemonset', type: 'depends_on', label: '节点插件以 DaemonSet 运行', explanation: 'CSI Node Driver 需运行在每台 Node 上执行本地磁盘格式化与挂载。' },
  { s: 'configmap', t: 'pod', type: 'configures', label: '注入环境变量或配置文件', explanation: '通过 envFrom 或 Volume 让一份镜像无缝适配多套运行环境。' },
  { s: 'secret', t: 'pod', type: 'configures', label: '安全注入凭证与证书', explanation: '为业务容器提供数据库口令、API 令牌及镜像拉取密钥。' },
  { s: 'secret', t: 'ingress', type: 'secures', label: '提供 TLS HTTPS 证书', explanation: 'Ingress 引用 `kubernetes.io/tls` 类型 Secret 在入口网关卸载 HTTPS。' },
  { s: 'secret', t: 'etcd', type: 'persists', label: '需开启静态加密存储', explanation: 'Secret 默认仅 Base64 编码存入 etcd，生产务必启用 EncryptionConfiguration。' },

  // Security & Governance
  { s: 'namespace', t: 'pod', type: 'secures', label: '提供逻辑命名空间边界', explanation: '将 Pod、Service、Deployment 等工作负载按团队或环境划分隔离。' },
  { s: 'namespace', t: 'resource-quota', type: 'manages', label: '承载命名空间资源预算', explanation: 'ResourceQuota 作用于特定 Namespace，约束该空间消耗的总算力与对象数。' },
  { s: 'namespace', t: 'limit-range', type: 'manages', label: '承载默认容器限额策略', explanation: 'LimitRange 为该 Namespace 内新建容器统一设置默认值和极值边界。' },
  { s: 'namespace', t: 'network-policy', type: 'secures', label: '配合实现租户网络隔离', explanation: 'NetworkPolicy 可通过 namespaceSelector 控制跨命名空间的流量放行。' },
  { s: 'resource-quota', t: 'pvc', type: 'secures', label: '限制存储申请总量', explanation: '可通过 `requests.storage` 和 `persistentvolumeclaims` 计数防止存储滥用。' },
  { s: 'limit-range', t: 'container', type: 'configures', label: '自动填充默认 requests/limits', explanation: '在准入阶段为未声明资源的容器补全默认配额，保障调度装箱秩序。' },
  { s: 'rbac', t: 'service-account', type: 'secures', label: '授予最小 API 访问权限', explanation: '通过 RoleBinding/ClusterRoleBinding 将具体权限集绑定到应用 ServiceAccount。' },
  { s: 'rbac', t: 'secret', type: 'secures', label: '收紧敏感密钥读取范围', explanation: '严格限制仅必要主体能 get/list/watch Secret 对象，防止横向窃密。' },
  { s: 'hpa', t: 'deployment', type: 'manages', label: '动态调整副本数量', explanation: '依据 CPU/内存或自定义业务指标自动伸缩 Deployment 的 replicas。' },
  { s: 'hpa', t: 'statefulset', type: 'manages', label: '弹性扩缩有状态副本', explanation: '同样支持通过 scale 子资源对 StatefulSet 执行可控伸缩。' },
  { s: 'hpa', t: 'api-aggregation', type: 'observes', label: '查询 metrics.k8s.io 指标', explanation: '从通过聚合层接入的 metrics-server 或自定义指标适配器读取实时负载。' },
  { s: 'pdb', t: 'pod', type: 'secures', label: '保障自愿中断最低存活数', explanation: '在节点 drain 或升级期间拦截会跌破 minAvailable 的驱逐请求。' },
  { s: 'pdb', t: 'deployment', type: 'secures', label: '守护多副本服务高可用', explanation: '与 Deployment 共享相同选择器，防止维护窗口引发全部副本同时离线。' },

  // Extensibility & Ops
  { s: 'label-selector', t: 'service', type: 'configures', label: '动态绑定 Service 后端', explanation: 'Service 通过 selector 匹配带指定 label 的健康 Pod。' },
  { s: 'label-selector', t: 'replicaset', type: 'configures', label: '认领并管理目标 Pod', explanation: 'ReplicaSet 与 Deployment 依赖标签选择器追踪自己托管的副本集合。' },
  { s: 'label-selector', t: 'network-policy', type: 'configures', label: '精准圈定策略作用对象', explanation: '使用 podSelector 和 namespaceSelector 描述防火墙规则的源与目标。' },
  { s: 'label-selector', t: 'pdb', type: 'configures', label: '圈定受保护的 Pod 集合', explanation: 'PDB 通过标签选择器统计并保护目标服务的最小可用副本。' },
  { s: 'crd', t: 'kube-apiserver', type: 'extends', label: '注册全新声明式 API 资源', explanation: '向 kube-apiserver 注入自定义 Schema，使 CR 对象原生支持 kubectl 与 RBAC。' },
  { s: 'crd', t: 'etcd', type: 'persists', label: '复用 etcd 持久化 CR 对象', explanation: '自定义资源实例与内置资源一样校验后安全存储于集群 etcd 中。' },
  { s: 'operator', t: 'crd', type: 'manages', label: '监听并调谐自定义资源', explanation: 'Operator 核心模式就是用自定义控制器持续驱动 CRD 实例收敛至期望状态。' },
  { s: 'operator', t: 'kube-apiserver', type: 'observes', label: '基于 Informer 响应变更', explanation: '作为普通 Deployment 运行在集群内，通过 ServiceAccount 调用 API Server。' },
  { s: 'operator', t: 'statefulset', type: 'manages', label: '自动化编排复杂中间件', explanation: '常见数据库 Operator 会在底层托管 StatefulSet、PVC 与备份 Job。' },
  { s: 'helm', t: 'kube-apiserver', type: 'configures', label: '批量渲染并下发 YAML 清单', explanation: '将模板化 Chart 结合 values 渲染后提交至 API Server 执行原子安装升级。' },
  { s: 'helm', t: 'deployment', type: 'manages', label: '统一打包发布应用组件', explanation: '将应用的 Deployment、Service、Ingress、ConfigMap、RBAC 等作为整体版本管理。' },
  { s: 'helm', t: 'secret', type: 'persists', label: '保存 Release 版本历史', explanation: 'Helm v3 将每次部署的 Release 元数据与历史快照存为 Namespace 内的 Secret。' },
  { s: 'helm', t: 'crd', type: 'configures', label: '安装扩展资源定义', explanation: '部署 Operator 类 Chart 时一并安装或升级其配套的 CRD 定义。' },
];

export const RELATIONS: K8sRelation[] = RAW_RELATIONS.map((r, index) => ({
  id: `rel-${index}-${r.s}-${r.t}`,
  source: r.s,
  target: r.t,
  type: r.type,
  label: r.label,
  explanation: r.explanation,
}));
