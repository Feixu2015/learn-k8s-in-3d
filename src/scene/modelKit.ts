import * as THREE from 'three';

export interface BuiltConceptModel {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  emissiveMaterials: THREE.MeshStandardMaterial[];
  baseBodyMaterials: THREE.MeshStandardMaterial[];
  glassMaterials: THREE.MeshStandardMaterial[];
  selectionRing: THREE.Mesh;
  selectionBeacon: THREE.Mesh;
  baseScale: number;
  parts: Array<{ object: THREE.Object3D; basePos: THREE.Vector3; explodeOffset: THREE.Vector3 }>;
}

export interface SharedGeometries {
  box: THREE.BoxGeometry;
  cyl8: THREE.CylinderGeometry;
  cyl16: THREE.CylinderGeometry;
  cyl24: THREE.CylinderGeometry;
  hex: THREE.CylinderGeometry;
  oct: THREE.CylinderGeometry;
  triPrism: THREE.CylinderGeometry;
  cone6: THREE.ConeGeometry;
  cone16: THREE.ConeGeometry;
  sphere: THREE.SphereGeometry;
  octa: THREE.OctahedronGeometry;
  icosa: THREE.IcosahedronGeometry;
  capsule: THREE.CapsuleGeometry;
  torusThin: THREE.TorusGeometry;
  torusMed: THREE.TorusGeometry;
  torusThick: THREE.TorusGeometry;
  halfArch: THREE.TorusGeometry;
  hitSphere: THREE.SphereGeometry;
  selectionRing: THREE.TorusGeometry;
  beaconDisc: THREE.CircleGeometry;
}

let cachedGeos: SharedGeometries | null = null;

export function getSharedGeometries(): SharedGeometries {
  if (cachedGeos) return cachedGeos;
  cachedGeos = {
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl8: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    cyl16: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
    cyl24: new THREE.CylinderGeometry(0.5, 0.5, 1, 24),
    hex: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
    oct: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
    triPrism: new THREE.CylinderGeometry(0.5, 0.5, 1, 3),
    cone6: new THREE.ConeGeometry(0.5, 1, 6),
    cone16: new THREE.ConeGeometry(0.5, 1, 16),
    sphere: new THREE.SphereGeometry(0.5, 16, 12),
    octa: new THREE.OctahedronGeometry(0.5, 0),
    icosa: new THREE.IcosahedronGeometry(0.5, 1),
    capsule: new THREE.CapsuleGeometry(0.25, 0.5, 6, 12),
    torusThin: new THREE.TorusGeometry(0.5, 0.038, 10, 32),
    torusMed: new THREE.TorusGeometry(0.5, 0.068, 12, 32),
    torusThick: new THREE.TorusGeometry(0.5, 0.11, 12, 32),
    halfArch: new THREE.TorusGeometry(0.5, 0.085, 12, 24, Math.PI),
    hitSphere: new THREE.SphereGeometry(0.84, 10, 8),
    selectionRing: new THREE.TorusGeometry(0.88, 0.05, 12, 48),
    beaconDisc: new THREE.CircleGeometry(1.12, 48),
  };
  return cachedGeos;
}

export function disposeSharedGeometries(): void {
  if (!cachedGeos) return;
  Object.values(cachedGeos).forEach((g) => g.dispose());
  cachedGeos = null;
}

export interface ModelKit {
  g: SharedGeometries;
  group: THREE.Group;
  hull: THREE.MeshStandardMaterial; // matte dark anodized slate chassis
  metal: THREE.MeshStandardMaterial; // brushed silver aluminum
  copper: THREE.MeshStandardMaterial; // warm brass/copper hardware fittings
  accent: THREE.MeshStandardMaterial; // layer-colored anodized/LED indicator
  glow: THREE.MeshStandardMaterial; // bright emissive luminous core
  glass: THREE.MeshStandardMaterial; // frosted cutaway transparent enclosure
  add: (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number],
    scale?: [number, number, number],
    rot?: [number, number, number],
    explode?: [number, number, number],
  ) => THREE.Mesh;
  addBox: (
    mat: THREE.Material,
    pos: [number, number, number],
    size: [number, number, number],
    rot?: [number, number, number],
    explode?: [number, number, number],
  ) => THREE.Mesh;
  addCyl: (
    mat: THREE.Material,
    pos: [number, number, number],
    radius: number,
    height: number,
    rot?: [number, number, number],
    explode?: [number, number, number],
    segs?: 8 | 16 | 24,
  ) => THREE.Mesh;
  addHex: (
    mat: THREE.Material,
    pos: [number, number, number],
    radius: number,
    height: number,
    rot?: [number, number, number],
    explode?: [number, number, number],
  ) => THREE.Mesh;
  addMiniContainer: (
    pos: [number, number, number],
    bodyMat: THREE.Material,
    trimMat: THREE.Material,
    stripMat: THREE.Material,
    size?: [number, number, number],
    explode?: [number, number, number],
    rotY?: number,
  ) => void;
  addHelmCrown: (pos: [number, number, number], explode?: [number, number, number], scale?: number) => void;
}

export function createModelContext(
  conceptId: string,
  accentHex: number,
  isCore: boolean,
  bumpMap: THREE.CanvasTexture,
): { kit: ModelKit; finalize: () => BuiltConceptModel } {
  const g = getSharedGeometries();
  const group = new THREE.Group();
  group.userData.conceptId = conceptId;

  const baseScale = isCore ? 1.24 : 1.0;
  group.scale.setScalar(baseScale);

  // Precision Cloud Hardware PBR palette (strong matte/brushed/copper/glass contrast)
  const hull = new THREE.MeshStandardMaterial({
    color: 0x263244,
    roughness: 0.72,
    metalness: 0.34,
    bumpMap,
    bumpScale: 0.012,
  });
  const metal = new THREE.MeshStandardMaterial({
    color: 0xb6c4d4,
    roughness: 0.28,
    metalness: 0.88,
  });
  const copper = new THREE.MeshStandardMaterial({
    color: 0xc98b55,
    roughness: 0.32,
    metalness: 0.84,
  });
  const accent = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: isCore ? 0.56 : 0.38,
    roughness: 0.24,
    metalness: 0.42,
  });
  const glow = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: accentHex,
    emissiveIntensity: 0.92,
    roughness: 0.14,
    metalness: 0.2,
  });
  const glass = new THREE.MeshStandardMaterial({
    color: 0xcde6ff,
    emissive: accentHex,
    emissiveIntensity: 0.16,
    roughness: 0.12,
    metalness: 0.14,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const parts: BuiltConceptModel['parts'] = [];

  const register = (obj: THREE.Object3D, explode: [number, number, number]) => {
    parts.push({
      object: obj,
      basePos: obj.position.clone(),
      explodeOffset: new THREE.Vector3(explode[0], explode[1], explode[2]),
    });
  };

  const add: ModelKit['add'] = (
    geo,
    mat,
    pos,
    scale = [1, 1, 1],
    rot = [0, 0, 0],
    explode = [0, 0, 0],
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.scale.set(scale[0], scale[1], scale[2]);
    m.rotation.set(rot[0], rot[1], rot[2]);
    const isGlass = mat === glass;
    m.castShadow = !isGlass;
    m.receiveShadow = !isGlass;
    if (isGlass) m.renderOrder = 2;
    group.add(m);
    register(m, explode);
    return m;
  };

  const addBox: ModelKit['addBox'] = (mat, pos, size, rot = [0, 0, 0], explode = [0, 0, 0]) =>
    add(g.box, mat, pos, size, rot, explode);

  const addCyl: ModelKit['addCyl'] = (
    mat,
    pos,
    radius,
    height,
    rot = [0, 0, 0],
    explode = [0, 0, 0],
    segs = 16,
  ) => {
    const geo = segs === 8 ? g.cyl8 : segs === 24 ? g.cyl24 : g.cyl16;
    return add(geo, mat, pos, [radius * 2, height, radius * 2], rot, explode);
  };

  const addHex: ModelKit['addHex'] = (
    mat,
    pos,
    radius,
    height,
    rot = [0, 0, 0],
    explode = [0, 0, 0],
  ) => add(g.hex, mat, pos, [radius * 2, height, radius * 2], rot, explode);

  // Reusable steel cargo container cartridge (with ribbed look + corner frame + status strip)
  const addMiniContainer: ModelKit['addMiniContainer'] = (
    pos,
    bodyMat,
    trimMat,
    stripMat,
    size = [0.28, 0.22, 0.44],
    explode = [0, 0, 0],
    rotY = 0,
  ) => {
    const cg = new THREE.Group();
    cg.position.set(pos[0], pos[1], pos[2]);
    cg.rotation.y = rotY;
    const [sx, sy, sz] = size;

    const body = new THREE.Mesh(g.box, bodyMat);
    body.scale.set(sx, sy, sz);
    body.castShadow = true;
    body.receiveShadow = true;
    cg.add(body);

    // End collar frames
    for (const side of [-1, 1]) {
      const cap = new THREE.Mesh(g.box, trimMat);
      cap.position.set(0, 0, side * (sz * 0.48));
      cap.scale.set(sx * 1.07, sy * 1.08, 0.025);
      cg.add(cap);
    }

    // Subtle side indicator rib
    const strip = new THREE.Mesh(g.box, stripMat);
    strip.position.set(sx * 0.505, 0, 0);
    strip.scale.set(0.015, sy * 0.26, sz * 0.72);
    cg.add(strip);
    const strip2 = new THREE.Mesh(g.box, stripMat);
    strip2.position.set(-sx * 0.505, 0, 0);
    strip2.scale.set(0.015, sy * 0.26, sz * 0.72);
    cg.add(strip2);

    group.add(cg);
    register(cg, explode);
  };

  // Classic Kubernetes helm-wheel crown emblem (subtle brass ring + 7 spokes)
  const addHelmCrown: ModelKit['addHelmCrown'] = (pos, explode = [0, 0, 0], scale = 1) => {
    const hg = new THREE.Group();
    hg.position.set(pos[0], pos[1], pos[2]);
    hg.scale.setScalar(scale);

    const rim = new THREE.Mesh(g.torusMed, copper);
    rim.rotation.x = Math.PI / 2;
    rim.scale.setScalar(0.42);
    hg.add(rim);

    const hub = new THREE.Mesh(g.cyl16, glow);
    hub.scale.set(0.14, 0.06, 0.14);
    hg.add(hub);

    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const spoke = new THREE.Mesh(g.box, copper);
      spoke.position.set(Math.cos(a) * 0.21, 0, Math.sin(a) * 0.21);
      spoke.rotation.y = -a;
      spoke.scale.set(0.32, 0.035, 0.038);
      hg.add(spoke);
    }

    group.add(hg);
    register(hg, explode);
  };

  const kit: ModelKit = {
    g,
    group,
    hull,
    metal,
    copper,
    accent,
    glow,
    glass,
    add,
    addBox,
    addCyl,
    addHex,
    addMiniContainer,
    addHelmCrown,
  };

  const finalize = (): BuiltConceptModel => {
    const hitMesh = new THREE.Mesh(
      g.hitSphere,
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitMesh.userData.conceptId = conceptId;
    hitMesh.layers.set(1);
    group.add(hitMesh);

    const selectionMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });
    const selectionRing = new THREE.Mesh(g.selectionRing, selectionMat);
    selectionRing.rotation.x = Math.PI / 2;
    selectionRing.position.y = -0.34;
    selectionRing.visible = false;
    group.add(selectionRing);

    const beaconMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const selectionBeacon = new THREE.Mesh(g.beaconDisc, beaconMat);
    selectionBeacon.rotation.x = -Math.PI / 2;
    selectionBeacon.position.y = -0.38;
    selectionBeacon.renderOrder = 2;
    selectionBeacon.visible = false;
    group.add(selectionBeacon);

    return {
      group,
      hitMesh,
      emissiveMaterials: [accent, glow],
      baseBodyMaterials: [hull, metal, copper],
      glassMaterials: [glass],
      selectionRing,
      selectionBeacon,
      baseScale,
      parts,
    };
  };

  return { kit, finalize };
}
