import type { ModelKit } from './modelKit';

/**
 * Bespoke Precision Cloud Hardware models for:
 * Control Plane (7), Node & Runtime (6), and Workloads (9) = 22 concepts.
 */
export function buildControlNodeWorkloadModel(conceptId: string, k: ModelKit): boolean {
  const { g, hull, metal, copper, accent, glow, glass, add, addBox, addCyl, addHex, addMiniContainer, addHelmCrown } = k;

  switch (conceptId) {
    // ================= CONTROL PLANE (7) =================
    case 'kube-apiserver': {
      // Octagonal checkpoint hub tower with radial docking ports, glass atrium & helm wheel crown
      add(g.oct, hull, [0, -0.34, 0], [1.14, 0.14, 1.14], [0, 0, 0], [0, -0.26, 0]);
      add(g.oct, metal, [0, -0.06, 0], [0.82, 0.42, 0.82], [0, 0, 0], [0, -0.04, 0]);
      // Frosted glass atrium chamber with glowing central core
      addCyl(glass, [0, 0.25, 0], 0.34, 0.28, [0, 0, 0], [0, 0.22, 0], 16);
      addCyl(glow, [0, 0.25, 0], 0.14, 0.22, [0, 0, 0], [0, 0.22, 0], 16);
      add(g.torusThin, copper, [0, 0.12, 0], [0.74, 0.74, 1], [Math.PI / 2, 0, 0], [0, 0.1, 0]);
      add(g.oct, hull, [0, 0.45, 0], [0.88, 0.12, 0.88], [0, 0, 0], [0, 0.42, 0]);
      // Iconic Kubernetes helm wheel crown emblem on roof
      addHelmCrown([0, 0.56, 0], [0, 0.62, 0], 0.92);
      // 4 radial cylindrical docking ports (REST/gRPC/Watch entry valves)
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const dx = Math.cos(a);
        const dz = Math.sin(a);
        addCyl(hull, [dx * 0.46, -0.02, dz * 0.46], 0.13, 0.24, [0, -a, Math.PI / 2], [dx * 0.34, 0, dz * 0.34], 16);
        addCyl(copper, [dx * 0.57, -0.02, dz * 0.57], 0.14, 0.04, [0, -a, Math.PI / 2], [dx * 0.42, 0, dz * 0.42], 16);
        addCyl(accent, [dx * 0.59, -0.02, dz * 0.59], 0.09, 0.03, [0, -a, Math.PI / 2], [dx * 0.48, 0, dz * 0.48], 16);
      }
      return true;
    }

    case 'etcd': {
      // Three synchronized brushed-steel Raft vault cylinders + triangular consensus lock & vault wheel
      addHex(hull, [0, -0.34, 0], 0.58, 0.1, [0, 0, 0], [0, -0.26, 0]);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
        const x = Math.cos(a) * 0.26;
        const z = Math.sin(a) * 0.26;
        addCyl(metal, [x, 0.06, z], 0.21, 0.72, [0, 0, 0], [x * 1.15, 0.08, z * 1.15], 24);
        addCyl(hull, [x, 0.43, z], 0.22, 0.06, [0, 0, 0], [x * 1.15, 0.34, z * 1.15], 24);
        addCyl(copper, [x, -0.26, z], 0.22, 0.05, [0, 0, 0], [x * 1.15, -0.1, z * 1.15], 24);
        addCyl(glow, [x, 0.47, z], 0.07, 0.03, [0, 0, 0], [x * 1.15, 0.44, z * 1.15], 16);
      }
      // Front vault locking wheel & triangular consensus frame
      add(g.triPrism, hull, [0, 0.08, 0.44], [0.58, 0.08, 0.58], [Math.PI / 2, 0, Math.PI], [0, 0.08, 0.34]);
      add(g.torusThin, glow, [0, 0.08, 0.49], [0.34, 0.34, 1], [0, 0, 0], [0, 0.08, 0.42]);
      add(g.torusThin, copper, [0, 0.08, 0.52], [0.2, 0.2, 1], [0, 0, 0], [0, 0.08, 0.48]);
      // Top consensus ring connecting all 3 cylinders
      add(g.torusMed, accent, [0, 0.56, 0], [0.68, 0.68, 0.7], [Math.PI / 2, 0, 0], [0, 0.56, 0]);
      return true;
    }

    case 'kube-scheduler': {
      // Precision scoring turntable with radar/scoring arm & candidate node target pads
      addCyl(hull, [0, -0.32, 0], 0.54, 0.14, [0, 0, 0], [0, -0.24, 0], 24);
      add(g.torusThin, copper, [0, -0.22, 0], [0.96, 0.96, 1], [Math.PI / 2, 0, 0], [0, -0.1, 0]);
      // 3 candidate node scoring pads on the turntable
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        addBox(i === 0 ? accent : metal, [Math.cos(a) * 0.34, -0.14, Math.sin(a) * 0.34], [0.2, 0.12, 0.2], [0, -a, 0], [Math.cos(a) * 0.28, 0.04, Math.sin(a) * 0.28]);
      }
      // Central pivot mast + sweeping radar/scoring crane arm
      addCyl(metal, [0, 0.08, 0], 0.14, 0.58, [0, 0, 0], [0, 0.14, 0], 16);
      addBox(hull, [0.18, 0.34, 0], [0.62, 0.1, 0.14], [0, 0.25, 0], [0.16, 0.42, 0]);
      add(g.octa, glow, [0.46, 0.2, 0], [0.18, 0.18, 0.18], [0, 0, 0], [0.4, 0.34, 0]);
      addCyl(copper, [0, 0.42, 0], 0.12, 0.08, [0, 0, 0], [0, 0.56, 0], 16);
      return true;
    }

    case 'kube-controller-manager': {
      // Quad-gauge control console cabinet with 4 recessed glowing dials & rear cooling fins
      addBox(hull, [0, -0.02, 0], [0.84, 0.66, 0.52], [0, 0, 0], [0, 0, 0]);
      addBox(metal, [0, -0.35, 0], [0.92, 0.1, 0.6], [0, 0, 0], [0, -0.24, 0]);
      // 4 glowing control-loop dials on front face (Deployment, RS, Node, Endpoint loops)
      const dialPos: Array<[number, number]> = [
        [-0.2, 0.14],
        [0.2, 0.14],
        [-0.2, -0.14],
        [0.2, -0.14],
      ];
      dialPos.forEach(([x, y], idx) => {
        addCyl(copper, [x, y, 0.27], 0.13, 0.05, [Math.PI / 2, 0, 0], [x * 0.4, y * 0.2, 0.34], 16);
        addCyl(idx === 0 ? glow : accent, [x, y, 0.295], 0.09, 0.03, [Math.PI / 2, 0, 0], [x * 0.4, y * 0.2, 0.42], 16);
      });
      // Rear heatsink fins
      for (let i = -2; i <= 2; i++) {
        addBox(metal, [i * 0.15, 0, -0.3], [0.05, 0.54, 0.1], [0, 0, 0], [i * 0.08, 0, -0.28]);
      }
      // Top loop feedback ring bar
      addBox(accent, [0, 0.36, 0], [0.68, 0.06, 0.22], [0, 0, 0], [0, 0.38, 0]);
      return true;
    }

    case 'cloud-controller-manager': {
      // Fiber uplink pedestal with arched parabolic cloud dish & dual port bridges
      addBox(hull, [0, -0.3, 0], [0.76, 0.14, 0.64], [0, 0, 0], [0, -0.24, 0]);
      addCyl(metal, [0, -0.04, 0], 0.16, 0.4, [0, 0, 0], [0, 0.04, 0], 16);
      // Angled satellite/cloud uplink dish
      addCyl(metal, [0, 0.24, 0.08], 0.42, 0.06, [0.58, 0, 0], [0, 0.32, 0.1], 24);
      add(g.torusThin, copper, [0, 0.25, 0.08], [0.84, 0.84, 1], [0.58 + Math.PI / 2, 0, 0], [0, 0.36, 0.12]);
      addCyl(glow, [0, 0.38, 0.22], 0.08, 0.24, [0.58, 0, 0], [0, 0.52, 0.28], 16);
      // Dual cloud-provider uplink cards on base
      addBox(accent, [-0.26, -0.18, 0], [0.16, 0.14, 0.34], [0, 0, 0], [-0.28, -0.06, 0]);
      addBox(copper, [0.26, -0.18, 0], [0.16, 0.14, 0.34], [0, 0, 0], [0.28, -0.06, 0]);
      return true;
    }

    case 'admission-controller': {
      // Dual-stage security turnstile gatehouse with optical scanning barrier bars
      addBox(hull, [0, -0.32, 0], [0.98, 0.1, 0.68], [0, 0, 0], [0, -0.24, 0]);
      // Side pillars
      addBox(metal, [-0.38, 0.06, 0], [0.16, 0.68, 0.54], [0, 0, 0], [-0.34, 0.02, 0]);
      addBox(metal, [0.38, 0.06, 0], [0.16, 0.68, 0.54], [0, 0, 0], [0.34, 0.02, 0]);
      // Overhead header scanner beam
      addBox(hull, [0, 0.42, 0], [0.96, 0.14, 0.58], [0, 0, 0], [0, 0.42, 0]);
      // Dual optical laser scan glass panes (Mutating + Validating stages!)
      addBox(glass, [0, 0.06, -0.12], [0.6, 0.54, 0.04], [0, 0, 0], [0, 0.12, -0.28]);
      addBox(accent, [0, 0.06, 0.12], [0.6, 0.06, 0.05], [0, 0, 0], [0, 0.1, 0.28]);
      addBox(glow, [0, 0.24, 0.12], [0.6, 0.05, 0.05], [0, 0, 0], [0, 0.26, 0.28]);
      addBox(copper, [0, 0.48, 0.2], [0.32, 0.06, 0.08], [0, 0, 0], [0, 0.52, 0.22]);
      return true;
    }

    case 'api-aggregation': {
      // Multi-slot modular extension backplane with 4 plug-in vertical API blade cards
      addBox(hull, [0, -0.28, -0.06], [0.94, 0.16, 0.66], [0, 0, 0], [0, -0.24, 0]);
      addBox(metal, [0, 0.04, -0.28], [0.9, 0.58, 0.1], [0, 0, 0], [0, 0.04, -0.3]);
      for (let i = 0; i < 4; i++) {
        const x = -0.3 + i * 0.2;
        const isExt = i >= 2;
        addBox(isExt ? accent : hull, [x, 0.04, 0.04], [0.12, 0.52, 0.44], [0, 0, 0], [0, 0.18 + i * 0.06, isExt ? 0.34 : 0.14]);
        addBox(copper, [x, 0.28, 0.26], [0.06, 0.06, 0.05], [0, 0, 0], [0, 0.26 + i * 0.06, isExt ? 0.44 : 0.22]);
      }
      addBox(glow, [0, 0.36, -0.26], [0.76, 0.05, 0.08], [0, 0, 0], [0, 0.4, -0.28]);
      return true;
    }

    // ================= NODE & RUNTIME (6) =================
    case 'node': {
      // Industrial full-width blade server chassis with rails, drive bays & status strip
      addBox(hull, [0, 0, 0], [1.06, 0.56, 0.72], [0, 0, 0], [0, 0, 0]);
      addBox(metal, [-0.55, 0, 0], [0.08, 0.6, 0.74], [0, 0, 0], [-0.36, 0, 0]);
      addBox(metal, [0.55, 0, 0], [0.08, 0.6, 0.74], [0, 0, 0], [0.36, 0, 0]);
      // 3 front hot-swap compute sleds
      for (let i = -1; i <= 1; i++) {
        addBox(metal, [0, i * 0.17, 0.37], [0.88, 0.12, 0.06], [0, 0, 0], [0, i * 0.12, 0.36]);
        addBox(i === 1 ? glow : accent, [-0.3, i * 0.17, 0.405], [0.22, 0.04, 0.02], [0, 0, 0], [0, i * 0.12, 0.44]);
      }
      // Copper top latch bar
      addBox(copper, [0, 0.31, 0], [0.88, 0.06, 0.58], [0, 0, 0], [0, 0.38, 0]);
      return true;
    }

    case 'kubelet': {
      // Compact node supervisor terminal console with angled screen & twin antenna stubs
      addBox(hull, [0, -0.2, 0], [0.68, 0.3, 0.54], [0, 0, 0], [0, -0.2, 0]);
      // Angled diagnostic monitor head
      addBox(metal, [0, 0.12, -0.04], [0.64, 0.4, 0.12], [-0.32, 0, 0], [0, 0.22, 0]);
      addBox(glow, [0, 0.13, 0.025], [0.52, 0.28, 0.02], [-0.32, 0, 0], [0, 0.26, 0.1]);
      // Twin telemetry antennas (reporting heartbeats to API Server)
      addCyl(copper, [-0.24, 0.34, -0.2], 0.025, 0.34, [0, 0, 0], [-0.14, 0.46, -0.14], 8);
      addCyl(copper, [0.24, 0.34, -0.2], 0.025, 0.34, [0, 0, 0], [0.14, 0.46, -0.14], 8);
      add(g.sphere, accent, [-0.24, 0.52, -0.2], [0.09, 0.09, 0.09], [0, 0, 0], [-0.14, 0.62, -0.14]);
      add(g.sphere, accent, [0.24, 0.52, -0.2], [0.09, 0.09, 0.09], [0, 0, 0], [0.14, 0.62, -0.14]);
      return true;
    }

    case 'kube-proxy': {
      // High-density network switch matrix box with 6 front fiber ports & arched jumper bridge
      addBox(hull, [0, -0.08, 0], [0.96, 0.34, 0.56], [0, 0, 0], [0, -0.12, 0]);
      addBox(copper, [0, 0.12, 0], [0.98, 0.05, 0.58], [0, 0, 0], [0, 0.18, 0]);
      // 6 front RJ45/fiber ports in a neat row
      for (let i = 0; i < 6; i++) {
        const x = -0.35 + i * 0.14;
        addBox(i % 2 === 0 ? accent : glow, [x, -0.08, 0.29], [0.09, 0.14, 0.04], [0, 0, 0], [x * 0.25, 0, 0.3]);
      }
      // Twin overhead patch-cable routing arches
      add(g.halfArch, metal, [-0.14, 0.14, 0], [0.46, 0.46, 0.6], [0, 0, 0], [-0.12, 0.4, 0]);
      add(g.halfArch, accent, [0.14, 0.14, 0], [0.36, 0.36, 0.6], [0, Math.PI / 4, 0], [0.12, 0.48, 0]);
      return true;
    }

    case 'container-runtime': {
      // Precision turbine drive engine (CRI engine spinning containers up)
      addCyl(hull, [0, -0.26, 0], 0.5, 0.12, [0, 0, 0], [0, -0.26, 0], 24);
      add(g.torusThick, metal, [0, 0.04, 0], [0.84, 0.84, 1.4], [Math.PI / 2, 0, 0], [0, 0.04, 0]);
      addCyl(glass, [0, 0.04, 0], 0.38, 0.34, [0, 0, 0], [0, 0.16, 0], 24);
      // Central luminous rotor spindle
      addCyl(glow, [0, 0.06, 0], 0.14, 0.48, [0, 0, 0], [0, 0.32, 0], 16);
      // 4 angled copper turbine blades
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        addBox(copper, [Math.cos(a) * 0.24, 0.04, Math.sin(a) * 0.24], [0.24, 0.22, 0.05], [0, -a + 0.4, 0.2], [Math.cos(a) * 0.34, 0.14, Math.sin(a) * 0.34]);
      }
      addCyl(accent, [0, 0.36, 0], 0.24, 0.08, [0, 0, 0], [0, 0.52, 0], 16);
      return true;
    }

    case 'container': {
      // Classic corrugated steel container cartridge with framed corner castings & glowing status bar
      addMiniContainer([0, -0.02, 0], hull, metal, accent, [0.58, 0.44, 0.86], [0, 0, 0], 0.25);
      // Internal luminous compute core revealed when exploded
      addCyl(glow, [0, -0.02, 0], 0.14, 0.34, [0, 0, Math.PI / 2], [0, 0.42, 0], 16);
      addBox(copper, [0, 0.23, 0], [0.52, 0.05, 0.78], [0, 0.25, 0], [0, 0.58, 0]);
      return true;
    }

    case 'cgroups-namespaces': {
      // Precision rectangular laser isolation cage (open posts) + top resource meter bar
      addBox(hull, [0, -0.32, 0], [0.84, 0.08, 0.84], [0, 0, 0], [0, -0.26, 0]);
      // 4 slender vertical isolation cage posts
      const corners: Array<[number, number]> = [
        [-0.36, -0.36],
        [0.36, -0.36],
        [-0.36, 0.36],
        [0.36, 0.36],
      ];
      corners.forEach(([x, z]) => {
        addCyl(metal, [x, 0.02, z], 0.032, 0.68, [0, 0, 0], [x * 0.55, 0.04, z * 0.55], 8);
      });
      // Translucent glass side walls (Namespace boundary view isolation!)
      addBox(glass, [0, 0.02, 0.36], [0.7, 0.56, 0.02], [0, 0, 0], [0, 0.04, 0.36]);
      addBox(glass, [0, 0.02, -0.36], [0.7, 0.56, 0.02], [0, 0, 0], [0, 0.04, -0.36]);
      // Top frame + glowing resource meter fill bar (Cgroups CPU/MEM cap!)
      addBox(copper, [0, 0.36, 0], [0.84, 0.07, 0.84], [0, 0, 0], [0, 0.42, 0]);
      addCyl(accent, [0, -0.02, 0], 0.16, 0.44, [0, 0, 0], [0, 0.12, 0], 16);
      addBox(glow, [-0.1, 0.44, 0], [0.44, 0.06, 0.14], [0, 0, 0], [0, 0.58, 0]);
      return true;
    }

    // ================= WORKLOADS (9) =================
    case 'pod': {
      // Iconic hexagonal glass cutaway capsule housing TWO glowing vertical container cartridges
      addHex(hull, [0, -0.34, 0], 0.58, 0.12, [0, 0, 0], [0, -0.32, 0]);
      addHex(copper, [0, -0.26, 0], 0.54, 0.04, [0, 0, 0], [0, -0.22, 0]);
      // Shared Pod network ring halo inside
      add(g.torusThin, glow, [0, -0.18, 0], [0.88, 0.88, 1], [Math.PI / 2, 0, 0], [0, -0.1, 0]);
      // Translucent hex glass enclosure
      addHex(glass, [0, 0.08, 0], 0.52, 0.62, [0, 0, 0], [0, 0.18, 0]);
      // 2 glowing vertical container cartridges (clearly separate when exploded!)
      addCyl(metal, [-0.18, 0.06, 0.04], 0.12, 0.46, [0, 0, 0], [-0.34, 0.14, 0.18], 16);
      addCyl(glow, [-0.18, 0.06, 0.04], 0.075, 0.32, [0, 0, 0], [-0.34, 0.14, 0.18], 16);
      addCyl(metal, [0.18, 0.06, -0.04], 0.12, 0.46, [0, 0, 0], [0.34, 0.14, -0.18], 16);
      addCyl(accent, [0.18, 0.06, -0.04], 0.075, 0.32, [0, 0, 0], [0.34, 0.14, -0.18], 16);
      // Dark anodized top hex lid
      addHex(hull, [0, 0.42, 0], 0.58, 0.12, [0, 0, 0], [0, 0.62, 0]);
      return true;
    }

    case 'init-container': {
      // Pre-flight ignition launch cartridge seated on starter dock
      addHex(hull, [0, -0.32, 0], 0.46, 0.12, [0, 0, 0], [0, -0.24, 0]);
      addCyl(copper, [0, -0.16, 0], 0.24, 0.2, [0, 0, 0], [0, -0.06, 0], 16);
      addCyl(metal, [0, 0.12, 0], 0.18, 0.38, [0, 0, 0], [0, 0.24, 0], 16);
      add(g.cone16, glow, [0, 0.42, 0], [0.36, 0.28, 0.36], [0, 0, 0], [0, 0.58, 0]);
      add(g.torusThin, accent, [0, 0.04, 0], [0.56, 0.56, 1], [Math.PI / 2, 0, 0], [0, 0.22, 0]);
      return true;
    }

    case 'replicaset': {
      // Symmetric 3-slot replica tray holding three identical mini-container units
      addBox(hull, [0, -0.28, 0], [1.06, 0.1, 0.68], [0, 0, 0], [0, -0.24, 0]);
      addBox(copper, [0, -0.21, 0.32], [1.02, 0.05, 0.05], [0, 0, 0], [0, -0.16, 0.22]);
      for (let i = -1; i <= 1; i++) {
        addMiniContainer([i * 0.32, 0.02, 0], metal, hull, i === 0 ? glow : accent, [0.24, 0.32, 0.46], [i * 0.26, 0.22, 0]);
      }
      addBox(accent, [0, 0.28, -0.26], [0.96, 0.06, 0.1], [0, 0, 0], [0, 0.46, -0.2]);
      return true;
    }

    case 'deployment': {
      // Tall modular server cabinet with rolling replica trays sliding out sideways mid-rollout!
      addBox(hull, [0, 0.04, 0], [0.68, 0.88, 0.58], [0, 0, 0], [0, 0, 0]);
      addBox(metal, [-0.36, 0.04, 0], [0.07, 0.9, 0.6], [0, 0, 0], [-0.28, 0, 0]);
      addBox(metal, [0.36, 0.04, 0], [0.07, 0.9, 0.6], [0, 0, 0], [0.28, 0, 0]);
      // Top & bottom stable replica trays
      for (const y of [-0.26, 0.3]) {
        addBox(metal, [0, y, 0.04], [0.58, 0.12, 0.54], [0, 0, 0], [0, y * 0.6, 0.18]);
        addBox(accent, [0, y, 0.32], [0.46, 0.04, 0.03], [0, 0, 0], [0, y * 0.6, 0.32]);
      }
      // Mid rolling-update trays physically sliding out laterally in copper!
      addBox(copper, [0.28, 0.08, 0.02], [0.58, 0.1, 0.46], [0, 0, 0], [0.52, 0.08, 0.08]);
      addBox(glow, [0.57, 0.08, 0.02], [0.04, 0.04, 0.36], [0, 0, 0], [0.78, 0.08, 0.08]);
      addBox(metal, [-0.22, -0.06, 0.02], [0.56, 0.1, 0.46], [0, 0, 0], [-0.48, -0.06, 0.08]);
      addBox(accent, [-0.5, -0.06, 0.02], [0.04, 0.04, 0.36], [0, 0, 0], [-0.74, -0.06, 0.08]);
      return true;
    }

    case 'statefulset': {
      // Three numbered height-stepped persistent towers (0 / 1 / 2) locked to a rail with attached disk modules
      addBox(hull, [0, -0.32, 0], [1.06, 0.1, 0.68], [0, 0, 0], [0, -0.26, 0]);
      addBox(copper, [0, -0.25, 0.24], [1.02, 0.05, 0.08], [0, 0, 0], [0, -0.14, 0.24]);
      const heights = [0.34, 0.5, 0.66];
      heights.forEach((h, idx) => {
        const x = -0.32 + idx * 0.32;
        addBox(metal, [x, -0.26 + h / 2, 0.06], [0.24, h, 0.28], [0, 0, 0], [x * 0.5, 0.16, 0.14]);
        addBox(idx === 2 ? glow : accent, [x, -0.26 + h + 0.03, 0.06], [0.2, 0.05, 0.22], [0, 0, 0], [x * 0.5, 0.34, 0.14]);
        // Dedicated sticky persistent volume puck behind each ordered pod
        addCyl(copper, [x, -0.12, -0.24], 0.11, 0.26, [0, 0, 0], [x * 0.5, -0.04, -0.34], 16);
      });
      return true;
    }

    case 'daemonset': {
      // Square perimeter frame carrying 4 identical edge sentinel beacons (one per node!)
      addBox(hull, [0, -0.3, 0], [0.96, 0.1, 0.96], [0, 0, 0], [0, -0.26, 0]);
      add(g.torusThin, copper, [0, -0.22, 0], [0.88, 0.88, 1], [Math.PI / 2, 0, 0], [0, -0.1, 0]);
      const corners: Array<[number, number]> = [
        [-0.32, -0.32],
        [0.32, -0.32],
        [-0.32, 0.32],
        [0.32, 0.32],
      ];
      corners.forEach(([x, z]) => {
        addCyl(metal, [x, -0.02, z], 0.12, 0.44, [0, 0, 0], [x * 0.65, 0.24, z * 0.65], 16);
        add(g.sphere, glow, [x, 0.26, z], [0.16, 0.16, 0.16], [0, 0, 0], [x * 0.65, 0.46, z * 0.65]);
      });
      addBox(accent, [0, -0.12, 0], [0.34, 0.12, 0.34], [0, Math.PI / 4, 0], [0, 0.16, 0]);
      return true;
    }

    case 'job': {
      // Single-shot pulse execution capsule on a discharge pad with completion cap
      addCyl(hull, [0, -0.3, 0], 0.44, 0.12, [0, 0, 0], [0, -0.24, 0], 24);
      addCyl(glass, [0, 0.04, 0], 0.26, 0.5, [0, 0, 0], [0, 0.14, 0], 16);
      addCyl(glow, [0, 0.04, 0], 0.15, 0.34, [0, 0, 0], [0, 0.14, 0], 16);
      addBox(metal, [0, 0.34, 0], [0.46, 0.08, 0.46], [0, 0, 0], [0, 0.46, 0]);
      add(g.cone6, copper, [0, 0.46, 0], [0.24, 0.18, 0.24], [0, 0, 0], [0, 0.64, 0]);
      return true;
    }

    case 'cronjob': {
      // Precision circular clockwork dial with sweeping clock hands + mounted Job cartridge
      addCyl(hull, [0, -0.02, 0], 0.46, 0.18, [Math.PI / 2, 0, 0], [0, 0, -0.1], 24);
      add(g.torusMed, copper, [0, -0.02, 0.08], [0.92, 0.92, 0.9], [0, 0, 0], [0, 0, 0.12]);
      // Clock face dial plate
      addCyl(metal, [0, -0.02, 0.09], 0.38, 0.03, [Math.PI / 2, 0, 0], [0, 0, 0.18], 24);
      // Hour + minute hands in luminous accent
      addBox(glow, [0, 0.1, 0.12], [0.05, 0.24, 0.03], [0, 0, 0], [0, 0.12, 0.28]);
      addBox(accent, [0.1, -0.02, 0.12], [0.22, 0.05, 0.03], [0, 0, -0.35], [0.1, 0, 0.32]);
      // Attached mini Job pod on top crown
      addCyl(copper, [0, 0.5, -0.02], 0.12, 0.16, [0, 0, 0], [0, 0.46, 0], 16);
      return true;
    }

    case 'probe': {
      // Medical/sonar health beacon tower with twin orthogonal scanning rings & heartbeat dome
      addHex(hull, [0, -0.32, 0], 0.44, 0.12, [0, 0, 0], [0, -0.24, 0]);
      addCyl(metal, [0, 0.0, 0], 0.1, 0.52, [0, 0, 0], [0, 0.06, 0], 16);
      add(g.sphere, glow, [0, 0.32, 0], [0.28, 0.28, 0.28], [0, 0, 0], [0, 0.36, 0]);
      add(g.torusThin, accent, [0, 0.32, 0], [0.64, 0.64, 1], [Math.PI / 2, 0, 0], [0, 0.46, 0]);
      add(g.torusThin, copper, [0, 0.32, 0], [0.56, 0.56, 1], [Math.PI / 3, Math.PI / 4, 0], [0, 0.56, 0]);
      return true;
    }

    default:
      return false;
  }
}
