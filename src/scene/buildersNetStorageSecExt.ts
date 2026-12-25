import type { ModelKit } from './modelKit';

/**
 * Bespoke Precision Cloud Hardware models for:
 * Networking (8), Storage & Config (7), Security & Governance (7), and Extensibility (4) = 26 concepts.
 */
export function buildNetStorageSecExtModel(conceptId: string, k: ModelKit): boolean {
  const { g, hull, metal, copper, accent, glow, glass, add, addBox, addCyl, addHex } = k;

  switch (conceptId) {
    // ================= NETWORKING (8) =================
    case 'service': {
      // Balanced traffic distributor hub: 1 glowing front inlet splitting cleanly into 3 rear outlet ports
      addBox(hull, [0, -0.1, 0], [0.84, 0.36, 0.64], [0, 0, 0], [0, -0.12, 0]);
      addBox(copper, [0, 0.12, 0], [0.86, 0.06, 0.66], [0, 0, 0], [0, 0.22, 0]);
      // Front single Virtual IP inlet port
      addCyl(glow, [0, -0.1, 0.38], 0.13, 0.16, [Math.PI / 2, 0, 0], [0, -0.04, 0.36], 16);
      addCyl(copper, [0, -0.1, 0.32], 0.16, 0.06, [Math.PI / 2, 0, 0], [0, -0.04, 0.24], 16);
      // 3 rear fan-out backend outlets
      for (let i = -1; i <= 1; i++) {
        addCyl(accent, [i * 0.26, -0.1, -0.38], 0.09, 0.18, [Math.PI / 2, 0, 0], [i * 0.16, -0.04, -0.34], 16);
      }
      // Luminous routing prism cap
      add(g.octa, glow, [0, 0.32, 0], [0.3, 0.3, 0.3], [0, 0, 0], [0, 0.48, 0]);
      return true;
    }

    case 'headless-service': {
      // Direct patch-panel strip showing 3 un-proxied parallel pass-through rods
      addBox(hull, [0, -0.22, 0], [0.96, 0.14, 0.62], [0, 0, 0], [0, -0.24, 0]);
      for (let i = -1; i <= 1; i++) {
        addBox(metal, [i * 0.28, -0.02, -0.24], [0.16, 0.32, 0.12], [0, 0, 0], [i * 0.14, 0.04, -0.22]);
        addBox(metal, [i * 0.28, -0.02, 0.24], [0.16, 0.32, 0.12], [0, 0, 0], [i * 0.14, 0.04, 0.22]);
        // Direct glowing pass-through pipe (no ClusterIP middleman!)
        addCyl(i === 0 ? glow : accent, [i * 0.28, -0.02, 0], 0.048, 0.56, [Math.PI / 2, 0, 0], [i * 0.14, 0.24, 0], 16);
      }
      return true;
    }

    case 'endpoints-slice': {
      // Slanted dynamic rack address blade deck with 4 illuminated slice pin tiles
      addBox(hull, [0, -0.28, 0], [0.92, 0.12, 0.58], [0, 0, 0], [0, -0.24, 0]);
      addBox(metal, [0, 0.06, -0.04], [0.88, 0.5, 0.1], [-0.36, 0, 0], [0, 0.1, -0.14]);
      for (let i = 0; i < 4; i++) {
        const x = -0.28 + (i % 2) * 0.56;
        const y = i < 2 ? 0.16 : -0.02;
        addBox(i === 0 ? glow : accent, [x * 0.65, y, 0.05 + (i < 2 ? -0.04 : 0.02)], [0.28, 0.12, 0.04], [-0.36, 0, 0], [x * 0.3, 0.22, 0.26]);
      }
      return true;
    }

    case 'ingress': {
      // Sleek dual-arch highway toll gantry gate with glowing routing lane strips passing underneath!
      addBox(metal, [-0.46, 0.02, 0], [0.12, 0.62, 0.26], [0, 0, 0], [-0.28, 0.1, 0]);
      addBox(metal, [0, 0.02, 0], [0.11, 0.62, 0.26], [0, 0, 0], [0, 0.16, 0]);
      addBox(metal, [0.46, 0.02, 0], [0.12, 0.62, 0.26], [0, 0, 0], [0.28, 0.1, 0]);
      // Dual curved overhead gantry arches
      add(g.halfArch, metal, [-0.23, 0.3, 0], [0.46, 0.44, 0.8], [0, 0, 0], [-0.16, 0.38, 0]);
      add(g.halfArch, metal, [0.23, 0.3, 0], [0.46, 0.44, 0.8], [0, 0, 0], [0.16, 0.38, 0]);
      // Illuminated overhead route lane signal bars
      addBox(glow, [-0.23, 0.38, 0.13], [0.24, 0.05, 0.04], [0, 0, 0], [-0.16, 0.48, 0.16]);
      addBox(accent, [0.23, 0.38, 0.13], [0.24, 0.05, 0.04], [0, 0, 0], [0.16, 0.48, 0.16]);
      // Two glowing road lanes passing cleanly underneath the arches
      addBox(hull, [-0.23, -0.31, 0], [0.28, 0.04, 0.98], [0, 0, 0], [-0.16, -0.26, 0]);
      addBox(hull, [0.23, -0.31, 0], [0.28, 0.04, 0.98], [0, 0, 0], [0.16, -0.26, 0]);
      addBox(accent, [-0.23, -0.28, 0], [0.04, 0.02, 0.88], [0, 0, 0], [-0.16, -0.2, 0.14]);
      addBox(glow, [0.23, -0.28, 0], [0.04, 0.02, 0.88], [0, 0, 0], [0.16, -0.2, 0.14]);
      return true;
    }

    case 'gateway-api': {
      // Multi-tier stacked protocol portal tower (L4 / L7 / TLS layered arches)
      addBox(hull, [0, -0.34, 0], [0.98, 0.1, 0.68], [0, 0, 0], [0, -0.28, 0]);
      addBox(metal, [-0.36, 0.08, 0], [0.14, 0.78, 0.46], [0, 0, 0], [-0.3, 0.04, 0]);
      addBox(metal, [0.36, 0.08, 0], [0.14, 0.78, 0.46], [0, 0, 0], [0.3, 0.04, 0]);
      // Three stacked gateway crossbars representing GatewayClass / Gateway / HTTPRoute
      addBox(copper, [0, -0.02, 0], [0.84, 0.08, 0.36], [0, 0, 0], [0, -0.02, 0.18]);
      addBox(accent, [0, 0.22, 0], [0.84, 0.08, 0.36], [0, 0, 0], [0, 0.24, 0.22]);
      addBox(hull, [0, 0.48, 0], [0.98, 0.12, 0.52], [0, 0, 0], [0, 0.54, 0]);
      add(g.torusThin, glow, [0, 0.1, 0.24], [0.34, 0.34, 1], [0, 0, 0], [0, 0.14, 0.4]);
      return true;
    }

    case 'coredns': {
      // Rotary DNS switchboard tower with stepped ring index collars & radial pins
      addCyl(hull, [0, -0.32, 0], 0.48, 0.12, [0, 0, 0], [0, -0.26, 0], 24);
      addCyl(metal, [0, -0.06, 0], 0.34, 0.24, [0, 0, 0], [0, -0.02, 0], 24);
      add(g.torusThin, accent, [0, -0.06, 0], [0.78, 0.78, 1], [Math.PI / 2, 0, 0], [0, 0.06, 0]);
      addCyl(copper, [0, 0.18, 0], 0.24, 0.22, [0, 0, 0], [0, 0.24, 0], 24);
      add(g.torusThin, glow, [0, 0.18, 0], [0.58, 0.58, 1], [Math.PI / 2, 0, 0], [0, 0.34, 0]);
      addCyl(hull, [0, 0.38, 0], 0.14, 0.16, [0, 0, 0], [0, 0.48, 0], 16);
      add(g.sphere, glow, [0, 0.52, 0], [0.16, 0.16, 0.16], [0, 0, 0], [0, 0.66, 0]);
      return true;
    }

    case 'network-policy': {
      // Hexagonal electromagnetic firewall shield grate with interlocking energy slats
      addHex(hull, [0, 0.06, -0.14], 0.52, 0.14, [Math.PI / 2, 0, 0], [0, 0, -0.24]);
      add(g.torusMed, copper, [0, 0.06, -0.02], [0.92, 0.92, 0.8], [0, 0, 0], [0, 0.04, 0]);
      // Interlocking glass & glowing firewall grate bars
      addHex(glass, [0, 0.06, 0.04], 0.42, 0.06, [Math.PI / 2, 0, 0], [0, 0.08, 0.16]);
      for (let i = -1; i <= 1; i++) {
        addBox(accent, [i * 0.16, 0.06, 0.08], [0.05, 0.54, 0.04], [0, 0, 0], [i * 0.12, 0.1, 0.3]);
      }
      add(g.octa, glow, [0, 0.06, 0.16], [0.22, 0.22, 0.22], [0, 0, 0], [0, 0.12, 0.42]);
      return true;
    }

    case 'cni': {
      // Flat ribbon-bus cable manifold connector with twin glowing fiber plug arrays
      addBox(hull, [0, -0.14, 0], [0.92, 0.22, 0.62], [0, 0, 0], [0, -0.18, 0]);
      addBox(copper, [0, 0.02, 0], [0.76, 0.08, 0.48], [0, 0, 0], [0, 0.1, 0]);
      for (let i = -1; i <= 1; i++) {
        addBox(metal, [i * 0.24, 0.18, 0], [0.14, 0.24, 0.28], [0, 0, 0], [i * 0.2, 0.32, 0]);
        addBox(i === 0 ? glow : accent, [i * 0.24, 0.32, 0], [0.09, 0.06, 0.22], [0, 0, 0], [i * 0.2, 0.48, 0]);
      }
      return true;
    }

    // ================= STORAGE & CONFIG (7) =================
    case 'volume': {
      // Side-mounted external hard-drive caddy with exposed copper connector teeth
      addBox(hull, [0, -0.04, 0], [0.78, 0.42, 0.58], [0, 0, 0], [0, 0, 0]);
      addBox(metal, [0, -0.04, 0.3], [0.68, 0.32, 0.05], [0, 0, 0], [0, 0, 0.26]);
      addBox(copper, [0.42, -0.04, 0], [0.08, 0.26, 0.38], [0, 0, 0], [0.3, 0, 0]);
      addBox(accent, [-0.2, 0.02, 0.33], [0.22, 0.05, 0.02], [0, 0, 0], [0, 0.04, 0.34]);
      addBox(glow, [0.2, 0.02, 0.33], [0.08, 0.08, 0.02], [0, 0, 0], [0, 0.04, 0.34]);
      return true;
    }

    case 'pv': {
      // Heavy-duty 3-bay RAID disk enclosure with matte drive trays & status LEDs
      addBox(hull, [0, -0.04, 0], [0.92, 0.66, 0.72], [0, 0, 0], [0, 0, 0]);
      addBox(copper, [0, 0.31, 0], [0.94, 0.05, 0.74], [0, 0, 0], [0, 0.32, 0]);
      for (let i = -1; i <= 1; i++) {
        addBox(metal, [0, i * 0.2, 0.06], [0.8, 0.14, 0.66], [0, 0, 0], [0, i * 0.16, 0.28 + i * 0.08]);
        addBox(i === 1 ? glow : accent, [0.28, i * 0.2, 0.4], [0.14, 0.04, 0.02], [0, 0, 0], [0, i * 0.16, 0.4 + i * 0.08]);
      }
      return true;
    }

    case 'pvc': {
      // Iconic detachable smart storage keycard (with gold contact fingers!) hovering in a slim slot dock
      addBox(hull, [0, -0.28, 0], [0.86, 0.18, 0.54], [0, 0, 0], [0, -0.24, 0]);
      addBox(copper, [0, -0.18, 0], [0.58, 0.05, 0.16], [0, 0, 0], [0, -0.12, 0]);
      // Upright brushed-aluminum smart keycard body (unplugs dramatically upward on explode!)
      addBox(metal, [0, 0.18, 0], [0.54, 0.66, 0.09], [0, 0, 0], [0, 0.42, 0]);
      // Gold contact fingers along bottom edge
      for (let i = -2; i <= 2; i++) {
        addBox(copper, [i * 0.08, -0.06, 0.05], [0.05, 0.14, 0.02], [0, 0, 0], [0, 0.42, 0]);
      }
      // Corner chip + glowing claim status stripe
      addBox(accent, [0.16, 0.34, 0.052], [0.1, 0.16, 0.02], [0, 0, 0], [0, 0.42, 0]);
      addBox(glow, [-0.14, 0.3, 0.052], [0.14, 0.14, 0.02], [0, 0, 0], [0, 0.42, 0]);
      return true;
    }

    case 'storageclass': {
      // 3-tier calibration stepped template blocks (Standard / SSD / NVMe Ultra)
      addBox(hull, [0, -0.32, 0], [0.98, 0.1, 0.62], [0, 0, 0], [0, -0.24, 0]);
      const tiers = [
        { x: -0.28, h: 0.24, mat: hull },
        { x: 0, h: 0.44, mat: metal },
        { x: 0.28, h: 0.64, mat: accent },
      ];
      tiers.forEach((t, idx) => {
        addBox(t.mat, [t.x, -0.27 + t.h / 2, 0], [0.22, t.h, 0.42], [0, 0, 0], [t.x * 0.35, 0.1 + idx * 0.08, 0]);
        addBox(idx === 2 ? glow : copper, [t.x, -0.27 + t.h + 0.03, 0], [0.2, 0.05, 0.36], [0, 0, 0], [t.x * 0.35, 0.22 + idx * 0.1, 0]);
      });
      return true;
    }

    case 'csi': {
      // Universal mechanical quick-coupler locking collar with 4 radially clamping grip jaws
      addCyl(hull, [0, -0.26, 0], 0.44, 0.14, [0, 0, 0], [0, -0.24, 0], 24);
      add(g.torusThick, copper, [0, 0.02, 0], [0.76, 0.76, 1.3], [Math.PI / 2, 0, 0], [0, 0.06, 0]);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        addBox(metal, [Math.cos(a) * 0.34, 0.16, Math.sin(a) * 0.34], [0.12, 0.32, 0.18], [0, -a, 0], [Math.cos(a) * 0.32, 0.24, Math.sin(a) * 0.32]);
      }
      addCyl(glow, [0, 0.08, 0], 0.18, 0.26, [0, 0, 0], [0, 0.44, 0], 16);
      return true;
    }

    case 'configmap': {
      // Slotted DIP-switch configuration box with raised toggle rows
      addBox(hull, [0, -0.06, 0], [0.84, 0.48, 0.54], [0, 0, 0], [0, -0.1, 0]);
      addBox(metal, [0, 0.2, 0], [0.86, 0.05, 0.56], [0, 0, 0], [0, 0.24, 0]);
      for (let i = -2; i <= 2; i++) {
        const raised = i % 2 === 0;
        addBox(raised ? glow : accent, [i * 0.14, raised ? 0.29 : 0.25, 0], [0.08, 0.14, 0.24], [0, 0, 0], [i * 0.06, raised ? 0.44 : 0.34, 0]);
      }
      addBox(copper, [0, -0.06, 0.28], [0.64, 0.1, 0.03], [0, 0, 0], [0, -0.06, 0.26]);
      return true;
    }

    case 'secret': {
      // Armored combination-lock safe box with raised copper rotary dial wheel!
      addBox(hull, [0, 0.0, -0.06], [0.78, 0.72, 0.64], [0, 0, 0], [0, 0, -0.12]);
      addBox(metal, [0, 0.0, 0.29], [0.68, 0.62, 0.08], [0, 0, 0], [0, 0, 0.32]);
      // Copper safe vault dial wheel
      addCyl(copper, [0, 0.02, 0.36], 0.2, 0.07, [Math.PI / 2, 0, 0], [0, 0.02, 0.5], 24);
      add(g.torusThin, glow, [0, 0.02, 0.4], [0.28, 0.28, 1], [0, 0, 0], [0, 0.02, 0.58]);
      // Heavy vault hinge bolts on left side
      addCyl(copper, [-0.36, 0.18, 0.28], 0.045, 0.14, [0, 0, 0], [-0.3, 0.18, 0.32], 8);
      addCyl(copper, [-0.36, -0.18, 0.28], 0.045, 0.14, [0, 0, 0], [-0.3, -0.18, 0.32], 8);
      return true;
    }

    // ================= SECURITY & GOVERNANCE (7) =================
    case 'namespace': {
      // Framed translucent glass room divider boundary box
      addBox(hull, [0, -0.32, 0], [0.96, 0.08, 0.96], [0, 0, 0], [0, -0.24, 0]);
      const corners: Array<[number, number]> = [
        [-0.44, -0.44],
        [0.44, -0.44],
        [-0.44, 0.44],
        [0.44, 0.44],
      ];
      corners.forEach(([x, z]) => {
        addCyl(metal, [x, 0.02, z], 0.032, 0.64, [0, 0, 0], [x * 0.45, 0.08, z * 0.45], 8);
      });
      addBox(glass, [0, 0.02, 0], [0.84, 0.56, 0.84], [0, 0, 0], [0, 0.16, 0]);
      addBox(accent, [0, 0.35, 0], [0.96, 0.05, 0.96], [0, 0, 0], [0, 0.48, 0]);
      return true;
    }

    case 'service-account': {
      // Upright electronic ID badge card standing in a metallic reader cradle
      addBox(hull, [0, -0.28, 0], [0.76, 0.18, 0.46], [0, 0, 0], [0, -0.22, 0]);
      addBox(metal, [0, 0.16, 0], [0.54, 0.68, 0.07], [0, 0, 0], [0, 0.36, 0]);
      // Avatar bust icon + badge bar inside ID card
      add(g.sphere, glow, [0, 0.28, 0.045], [0.18, 0.18, 0.06], [0, 0, 0], [0, 0.36, 0]);
      addBox(accent, [0, 0.04, 0.045], [0.34, 0.12, 0.02], [0, 0, 0], [0, 0.36, 0]);
      addBox(copper, [0, 0.5, 0], [0.22, 0.06, 0.09], [0, 0, 0], [0, 0.52, 0]);
      return true;
    }

    case 'rbac': {
      // Crossed twin-key authorization lock console inside a shield disc
      addCyl(hull, [0, 0.04, -0.08], 0.48, 0.14, [Math.PI / 2, 0, 0], [0, 0, -0.2], 24);
      add(g.torusMed, copper, [0, 0.04, 0.02], [0.96, 0.96, 0.8], [0, 0, 0], [0, 0.04, 0.06]);
      // Two crossed metallic keys representing Role + RoleBinding
      addBox(metal, [0, 0.04, 0.08], [0.68, 0.09, 0.05], [0, 0, Math.PI / 4], [-0.14, 0.14, 0.28]);
      addBox(accent, [0, 0.04, 0.08], [0.68, 0.09, 0.05], [0, 0, -Math.PI / 4], [0.14, 0.14, 0.28]);
      add(g.torusThin, glow, [0, 0.04, 0.14], [0.24, 0.24, 1], [0, 0, 0], [0, 0.08, 0.44]);
      return true;
    }

    case 'resource-quota': {
      // Precision graduated cylindrical capacity chamber with glowing fill column & tick rings
      addCyl(hull, [0, -0.32, 0], 0.44, 0.12, [0, 0, 0], [0, -0.26, 0], 24);
      addCyl(glass, [0, 0.06, 0], 0.32, 0.66, [0, 0, 0], [0, 0.12, 0], 24);
      // Glowing fill level inside chamber
      addCyl(accent, [0, -0.06, 0], 0.25, 0.4, [0, 0, 0], [0, 0.08, 0], 24);
      // Horizontal capacity limit tick rings
      for (const y of [-0.14, 0.06, 0.26]) {
        add(g.torusThin, y === 0.26 ? copper : metal, [0, y, 0], [0.68, 0.68, 1], [Math.PI / 2, 0, 0], [0, y * 0.5 + 0.12, 0]);
      }
      addCyl(hull, [0, 0.42, 0], 0.38, 0.09, [0, 0, 0], [0, 0.54, 0], 24);
      return true;
    }

    case 'limit-range': {
      // Industrial vernier caliper / dual-bound clamp gauge (Min floor / Max ceiling)
      addBox(hull, [-0.34, 0.04, 0], [0.12, 0.88, 0.24], [0, 0, 0], [-0.24, 0, 0]);
      // Upper Max ceiling jaw
      addBox(copper, [0.06, 0.36, 0], [0.76, 0.11, 0.28], [0, 0, 0], [0.12, 0.34, 0]);
      // Lower Min floor jaw
      addBox(metal, [0.06, -0.28, 0], [0.76, 0.11, 0.28], [0, 0, 0], [0.12, -0.26, 0]);
      // Clamped glowing payload target sitting squarely between Min and Max
      addBox(glow, [0.14, 0.04, 0], [0.36, 0.26, 0.22], [0, 0, 0], [0.22, 0.06, 0.16]);
      return true;
    }

    case 'hpa': {
      // Expandable accordion finned chassis module with twin telescoping rails
      addCyl(metal, [0, -0.26, -0.24], 0.04, 0.84, [0, 0, Math.PI / 2], [0, -0.2, -0.22], 8);
      addCyl(metal, [0, -0.26, 0.24], 0.04, 0.84, [0, 0, Math.PI / 2], [0, -0.2, 0.22], 8);
      // 4 expandable replica fins sliding outward cleanly on explode!
      for (let i = 0; i < 4; i++) {
        const x = -0.3 + i * 0.2;
        const h = 0.34 + i * 0.1;
        addBox(i === 3 ? glow : i >= 2 ? accent : hull, [x, -0.24 + h / 2, 0], [0.11, h, 0.48], [0, 0, 0], [x * 1.1, 0.1, 0]);
      }
      addBox(copper, [0, 0.34, -0.22], [0.78, 0.05, 0.06], [0, 0, -0.28], [0, 0.48, -0.2]);
      return true;
    }

    case 'pdb': {
      // Shock-absorber damper protection cradle guarding twin inner pods
      addBox(hull, [-0.42, 0.02, 0], [0.14, 0.68, 0.54], [0, 0, 0], [-0.34, 0, 0]);
      addBox(hull, [0.42, 0.02, 0], [0.14, 0.68, 0.54], [0, 0, 0], [0.34, 0, 0]);
      // Copper damper spring rings on both sides
      add(g.torusMed, copper, [-0.28, 0.02, 0], [0.4, 0.4, 1], [0, Math.PI / 2, 0], [-0.22, 0, 0]);
      add(g.torusMed, copper, [0.28, 0.02, 0], [0.4, 0.4, 1], [0, Math.PI / 2, 0], [0.22, 0, 0]);
      // Protected glowing inner pod cluster
      addCyl(glow, [-0.12, 0.02, 0], 0.11, 0.38, [0, 0, 0], [-0.06, 0.24, 0], 16);
      addCyl(accent, [0.12, 0.02, 0], 0.11, 0.38, [0, 0, 0], [0.06, 0.24, 0], 16);
      addBox(metal, [0, -0.32, 0], [0.98, 0.08, 0.56], [0, 0, 0], [0, -0.26, 0]);
      return true;
    }

    // ================= EXTENSIBILITY (4) =================
    case 'label-selector': {
      // Angled industrial barcode tag plate clamped by glowing magnetic selector bar
      addBox(metal, [0, 0.06, 0], [0.84, 0.52, 0.08], [0, 0.1, 0.18], [0, 0.06, 0]);
      // Key-value tag color stripes
      addBox(copper, [-0.22, 0.14, 0.05], [0.26, 0.12, 0.03], [0, 0.1, 0.18], [-0.16, 0.18, 0.22]);
      addBox(accent, [0.14, 0.14, 0.05], [0.34, 0.12, 0.03], [0, 0.1, 0.18], [0.16, 0.18, 0.22]);
      addBox(glow, [-0.08, -0.06, 0.05], [0.54, 0.09, 0.03], [0, 0.1, 0.18], [0, -0.04, 0.24]);
      // Selector clamp jaws gripping the tag top
      addCyl(hull, [-0.36, 0.28, 0], 0.08, 0.16, [0, 0, 0], [-0.24, 0.42, 0], 16);
      return true;
    }

    case 'crd': {
      // Open gold-pin expansion socket with hovering blank programmable module cartridge!
      addBox(hull, [0, -0.26, 0], [0.84, 0.18, 0.84], [0, 0, 0], [0, -0.24, 0]);
      addBox(copper, [0, -0.15, 0], [0.64, 0.06, 0.64], [0, 0, 0], [0, -0.1, 0]);
      // Glowing gold pin grid inside open socket
      for (const x of [-0.16, 0.16]) {
        for (const z of [-0.16, 0.16]) {
          addCyl(glow, [x, -0.08, z], 0.04, 0.12, [0, 0, 0], [0, 0.04, 0], 8);
        }
      }
      // Blank customizable cartridge floating above socket ready to plug in
      addBox(glass, [0, 0.26, 0], [0.64, 0.34, 0.64], [0, Math.PI / 12, 0], [0, 0.5, 0]);
      addBox(accent, [0, 0.26, 0], [0.4, 0.16, 0.4], [0, Math.PI / 12, 0], [0, 0.5, 0]);
      return true;
    }

    case 'operator': {
      // Automated robotic inspection arm pedestal tending a glowing custom-resource cube
      addCyl(hull, [-0.24, -0.28, 0], 0.3, 0.16, [0, 0, 0], [-0.18, -0.22, 0], 16);
      addCyl(metal, [-0.24, -0.02, 0], 0.1, 0.42, [0, 0, -0.25], [-0.18, 0.06, 0], 16);
      // Articulated forearm + copper elbow joint
      add(g.sphere, copper, [-0.18, 0.22, 0], [0.16, 0.16, 0.16], [0, 0, 0], [-0.14, 0.3, 0]);
      addBox(metal, [0.06, 0.28, 0], [0.48, 0.09, 0.09], [0, 0, -0.18], [0.08, 0.38, 0]);
      add(g.octa, glow, [0.3, 0.16, 0], [0.16, 0.16, 0.16], [0, 0, 0], [0.28, 0.3, 0]);
      // Managed resource cube sitting under the robotic arm
      addBox(accent, [0.3, -0.2, 0], [0.34, 0.32, 0.34], [0, 0.2, 0], [0.22, -0.12, 0]);
      return true;
    }

    case 'helm': {
      // Engineer's compact bundled deployment toolbox / crate with hinged lid, carry handle & stacked release discs
      addBox(hull, [0, -0.14, 0], [0.88, 0.42, 0.62], [0, 0, 0], [0, -0.2, 0]);
      // Front copper latch buckles
      addBox(copper, [-0.24, 0.0, 0.32], [0.1, 0.16, 0.04], [0, 0, 0], [-0.16, 0.08, 0.32]);
      addBox(copper, [0.24, 0.0, 0.32], [0.1, 0.16, 0.04], [0, 0, 0], [0.16, 0.08, 0.32]);
      // Stacked Helm Chart release discs nestled inside the crate (revealed on explode!)
      addCyl(accent, [0, -0.02, 0], 0.28, 0.1, [0, 0, 0], [0, 0.14, 0], 24);
      addCyl(glow, [0, 0.08, 0], 0.22, 0.08, [0, 0, 0], [0, 0.3, 0], 24);
      // Hinged toolbox lid + arched carry handle lifting smoothly upward
      addBox(metal, [0, 0.14, 0], [0.9, 0.12, 0.64], [0, 0, 0], [0, 0.48, 0]);
      add(g.halfArch, copper, [0, 0.2, 0], [0.44, 0.32, 0.8], [0, 0, 0], [0, 0.66, 0]);
      return true;
    }

    default:
      return false;
  }
}
