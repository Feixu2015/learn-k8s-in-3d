import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CONCEPT_MAP, CONCEPTS, LAYER_MAP, LAYERS, RELATIONS } from '../data';
import {
  buildConceptModel,
  disposeSharedGeometries,
  type BuiltConceptModel,
} from '../scene/models';
import { createBlueprintPlateTexture, createBrushedMetalBumpTexture } from '../scene/textures';
import type { CameraPreset, LayerId, LayoutMode } from '../types/k8s';
import { computeLayerPlateY, computeNodePosition, getLayerPlateRadius } from '../utils/layout3d';

export interface HighlightState {
  selectedId: string | null;
  prioritizeSelected?: boolean;
  querySelectedIds: string[];
  queryBridgeIds: string[];
  queryDirectEdgeIds: string[];
  queryIndirectEdgeIds: string[];
  tourHighlightIds: string[];
  activeLayerFilter: LayerId | 'all';
}

export interface CameraPresetRequest {
  preset: CameraPreset;
  layerId?: LayerId;
  conceptId?: string;
  drawerOffset?: boolean;
  tourOffset?: boolean;
  seq: number;
}

interface CosmosCanvasProps {
  layoutMode: LayoutMode;
  explodeFactor: number;
  showLabels: boolean;
  cameraPresetRequest: CameraPresetRequest | null;
  highlight: HighlightState;
  onSelectConcept: (conceptId: string) => void;
  onClearSelection?: () => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3Mid = new THREE.Vector3();
const _vec3Proj = new THREE.Vector3();
const _curve = new THREE.QuadraticBezierCurve3();

const SHORT_3D_LABELS: Record<string, string> = {
  persistentvolumeclaim: 'PVC',
  pvc: 'PVC',
  pv: 'PV',
  pdb: 'PDB',
  hpa: 'HPA',
  'cgroups-namespaces': 'Cgroups/NS',
  'cloud-controller-manager': 'CCM',
  'kube-controller-manager': 'ControllerMgr',
  'admission-controller': 'Admission',
  'api-aggregation': 'APIAggregator',
  'container-runtime': 'CRI 运行时',
  'network-policy': 'NetPolicy',
  'headless-service': 'Headless Svc',
  'label-selector': 'Label/Selector',
  crd: 'CRD',
  helm: 'Helm',
  csi: 'CSI',
  cni: 'CNI',
};

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function CosmosCanvas({
  layoutMode,
  explodeFactor,
  showLabels,
  cameraPresetRequest,
  highlight,
  onSelectConcept,
  onClearSelection,
}: CosmosCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelContainerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // Store reactive props in refs so the WebGL scene mounts once and never tears down
  const layoutRef = useRef(layoutMode);
  const explodeRef = useRef(explodeFactor);
  const showLabelsRef = useRef(showLabels);
  const highlightRef = useRef(highlight);
  const cameraRequestRef = useRef(cameraPresetRequest);
  const onSelectRef = useRef(onSelectConcept);
  const onClearRef = useRef(onClearSelection);
  const triggerRenderRef = useRef<(() => void) | null>(null);
  const triggerCameraRef = useRef<((req: CameraPresetRequest) => void) | null>(null);
  const updateVisualStateRef = useRef<(() => void) | null>(null);
  const lastPresetSeqRef = useRef<number>(0);

  layoutRef.current = layoutMode;
  explodeRef.current = explodeFactor;
  showLabelsRef.current = showLabels;
  highlightRef.current = highlight;
  cameraRequestRef.current = cameraPresetRequest;
  onSelectRef.current = onSelectConcept;
  onClearRef.current = onClearSelection;

  // Trigger scene updates whenever props change
  useEffect(() => {
    updateVisualStateRef.current?.();
    triggerRenderRef.current?.();
  }, [layoutMode, explodeFactor, showLabels, highlight]);

  useEffect(() => {
    if (!cameraPresetRequest) return;
    if (!triggerCameraRef.current) return;
    if (cameraPresetRequest.seq === lastPresetSeqRef.current) return;
    lastPresetSeqRef.current = cameraPresetRequest.seq;
    triggerCameraRef.current(cameraPresetRequest);
  }, [cameraPresetRequest]);

  useEffect(() => {
    const container = mountRef.current;
    const labelContainer = labelContainerRef.current;
    if (!container || !labelContainer) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(
        '当前浏览器环境暂不支持 WebGL 3D 渲染，请切换到“体系索引”或“关系查询”视图继续浏览全部内容。',
      );
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b111c);
    scene.fog = new THREE.FogExp2(0x0b111c, 0.011);

    // Studio PBR environment reflections (works identically on GPU & software GL)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 180);
    camera.position.set(20.5, 13.0, 26.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.autoRotate = false;
    controls.minDistance = 4.5;
    controls.maxDistance = 62;
    controls.target.set(0, 0, 0);
    controls.update();

    // Balanced warm/cool 3-point studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.88);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.9);
    keyLight.position.set(18, 28, 16);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 70;
      keyLight.shadow.camera.left = -20;
      keyLight.shadow.camera.right = 20;
      keyLight.shadow.camera.top = 20;
      keyLight.shadow.camera.bottom = -20;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.85);
    rimLight.position.set(-18, -6, -20);
    scene.add(rimLight);

    // Subtle procedural ambient coordinate field (InstancedMesh > 20 items)
    const starCount = 240;
    const starGeo = new THREE.OctahedronGeometry(0.06, 0);
    const starMat = new THREE.MeshBasicMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.42,
    });
    const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
    const dummy = new THREE.Object3D();
    let seed = 1337;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const starColor = new THREE.Color();
    for (let i = 0; i < starCount; i++) {
      const r = 24 + nextRand() * 34;
      const theta = nextRand() * Math.PI * 2;
      const phi = Math.acos(2 * nextRand() - 1);
      dummy.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) * 0.72,
        r * Math.sin(phi) * Math.sin(theta),
      );
      const s = 0.6 + nextRand() * 1.1;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      stars.setMatrixAt(i, dummy.matrix);
      starColor.setHSL(0.58 + nextRand() * 0.08, 0.25, 0.55 + nextRand() * 0.25);
      stars.setColorAt(i, starColor);
    }
    stars.instanceMatrix.needsUpdate = true;
    if (stars.instanceColor) stars.instanceColor.needsUpdate = true;
    stars.computeBoundingSphere();
    scene.add(stars);

    // Procedural brushed metal bump texture shared across composite node models
    const bumpTex = createBrushedMetalBumpTexture(maxAnisotropy);

    // Architectural etched layer plates + dedicated focus translucent disc & bright outer ring
    const platesGroup = new THREE.Group();
    const plateEntries: Array<{
      layerId: LayerId;
      mesh: THREE.Mesh;
      material: THREE.MeshBasicMaterial;
      targetPlateOpacity: number;
      focusFillMesh: THREE.Mesh;
      focusFillMat: THREE.MeshBasicMaterial;
      targetFillOpacity: number;
      focusRingMesh: THREE.Mesh;
      focusRingMat: THREE.MeshBasicMaterial;
      targetRingOpacity: number;
      texture: THREE.CanvasTexture;
    }> = [];
    const plateGeo = new THREE.PlaneGeometry(1, 1);
    const focusFillGeo = new THREE.CircleGeometry(1, 72);
    const focusRingGeo = new THREE.RingGeometry(0.975, 1.015, 96);

    for (const layer of LAYERS) {
      const radius = getLayerPlateRadius(layer.id);
      const baseY = computeLayerPlateY(layer.id, explodeRef.current) - 0.52;
      const tex = createBlueprintPlateTexture(
        layer.color,
        layer.name,
        layer.englishName,
        maxAnisotropy,
      );
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const mesh = new THREE.Mesh(plateGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.scale.set(radius * 2, radius * 2, 1);
      mesh.position.y = baseY;
      mesh.renderOrder = 0;
      platesGroup.add(mesh);

      // Dedicated tinted circle disc: transparent by default -> visibly opaque when layer focused
      const focusFillMat = new THREE.MeshBasicMaterial({
        color: layer.hex,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const focusFillMesh = new THREE.Mesh(focusFillGeo, focusFillMat);
      focusFillMesh.rotation.x = -Math.PI / 2;
      focusFillMesh.scale.set(radius, radius, 1);
      focusFillMesh.position.y = baseY - 0.02;
      focusFillMesh.renderOrder = -1;
      platesGroup.add(focusFillMesh);

      // Dedicated bright outer ring framing focused layer circle cleanly
      const focusRingMat = new THREE.MeshBasicMaterial({
        color: layer.hex,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const focusRingMesh = new THREE.Mesh(focusRingGeo, focusRingMat);
      focusRingMesh.rotation.x = -Math.PI / 2;
      focusRingMesh.scale.set(radius, radius, 1);
      focusRingMesh.position.y = baseY + 0.01;
      focusRingMesh.renderOrder = 1;
      platesGroup.add(focusRingMesh);

      plateEntries.push({
        layerId: layer.id,
        mesh,
        material: mat,
        targetPlateOpacity: 0.72,
        focusFillMesh,
        focusFillMat,
        targetFillOpacity: 0.0,
        focusRingMesh,
        focusRingMat,
        targetRingOpacity: 0.12,
        texture: tex,
      });
    }
    scene.add(platesGroup);

    // Vertical CAD alignment axis guide line in center
    const axisPoints = [new THREE.Vector3(0, -16, 0), new THREE.Vector3(0, 16, 0)];
    const axisGeo = new THREE.BufferGeometry().setFromPoints(axisPoints);
    const axisMat = new THREE.LineDashedMaterial({
      color: 0x475569,
      dashSize: 0.38,
      gapSize: 0.28,
      transparent: true,
      opacity: 0.52,
    });
    const axisLine = new THREE.Line(axisGeo, axisMat);
    axisLine.computeLineDistances();
    scene.add(axisLine);

    // Build all 48 composite 3-12 part PBR concept assemblies
    const modelsMap = new Map<string, BuiltConceptModel>();
    const hitMeshes: THREE.Object3D[] = [];
    const nodeCurrentPos = new Map<string, THREE.Vector3>();
    const nodeTargetPos = new Map<string, THREE.Vector3>();
    const nodeTargetScale = new Map<string, number>();
    const labelEls = new Map<string, HTMLDivElement>();

    labelContainer.innerHTML = '';

    for (const c of CONCEPTS) {
      const layerMeta = LAYER_MAP[c.layer];
      const built = buildConceptModel(c.id, c.archetype, layerMeta.hex, Boolean(c.isCore), bumpTex);
      const initialPos = computeNodePosition(c.id, layoutRef.current, explodeRef.current);
      built.group.position.set(initialPos.x, initialPos.y, initialPos.z);
      scene.add(built.group);
      modelsMap.set(c.id, built);
      hitMeshes.push(built.hitMesh);
      nodeCurrentPos.set(c.id, new THREE.Vector3(initialPos.x, initialPos.y, initialPos.z));
      nodeTargetPos.set(c.id, new THREE.Vector3(initialPos.x, initialPos.y, initialPos.z));
      nodeTargetScale.set(c.id, built.baseScale);

      // Projected crisp HTML label
      const el = document.createElement('div');
      el.className =
        'absolute top-0 left-0 pointer-events-none select-none whitespace-nowrap px-1.5 py-0.5 rounded text-[11px] font-medium leading-none tracking-wide transition-opacity duration-150';
      el.style.backgroundColor = 'rgba(11, 17, 28, 0.84)';
      el.style.color = '#e6edf7';
      el.style.border = `1px solid ${layerMeta.color}55`;
      el.style.willChange = 'transform, opacity';
      el.textContent = SHORT_3D_LABELS[c.id] ?? c.name;
      labelContainer.appendChild(el);
      labelEls.set(c.id, el);
    }

    // Create relationship curve lines
    const ARC_SEGMENTS = 18;
    const edgeEntries: Array<{
      id: string;
      source: string;
      target: string;
      line: THREE.Line;
      geometry: THREE.BufferGeometry;
      material: THREE.LineBasicMaterial;
      positions: Float32Array;
    }> = [];

    for (const rel of RELATIONS) {
      const positions = new Float32Array((ARC_SEGMENTS + 1) * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0x475569,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      });
      const line = new THREE.Line(geo, mat);
      line.renderOrder = 1;
      scene.add(line);
      edgeEntries.push({
        id: rel.id,
        source: rel.source,
        target: rel.target,
        line,
        geometry: geo,
        material: mat,
        positions,
      });
    }

    let currentExplode = explodeRef.current;
    let hoveredId: string | null = null;
    let camTargetGoal: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    let lastLayout = layoutRef.current;

    const recomputeNodeTargets = () => {
      const mode = layoutRef.current;
      const exp = explodeRef.current;
      for (const c of CONCEPTS) {
        const t = computeNodePosition(c.id, mode, exp);
        nodeTargetPos.get(c.id)?.set(t.x, t.y, t.z);
      }
      if (mode !== lastLayout) {
        lastLayout = mode;
      }
    };

    const updateEdgesGeometry = () => {
      for (const edge of edgeEntries) {
        const a = nodeCurrentPos.get(edge.source);
        const b = nodeCurrentPos.get(edge.target);
        if (!a || !b) continue;

        _vec3A.copy(a);
        _vec3B.copy(b);
        _vec3Mid.addVectors(_vec3A, _vec3B).multiplyScalar(0.5);
        const dist = _vec3A.distanceTo(_vec3B);
        const radialLen = Math.hypot(_vec3Mid.x, _vec3Mid.z);
        if (radialLen > 0.2) {
          const push = Math.min(2.4, dist * 0.14);
          _vec3Mid.x += (_vec3Mid.x / radialLen) * push;
          _vec3Mid.z += (_vec3Mid.z / radialLen) * push;
        } else {
          _vec3Mid.y += Math.min(1.6, dist * 0.15);
        }

        _curve.v0.copy(_vec3A);
        _curve.v1.copy(_vec3Mid);
        _curve.v2.copy(_vec3B);

        const attr = edge.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i <= ARC_SEGMENTS; i++) {
          const t = i / ARC_SEGMENTS;
          const pt = _curve.getPoint(t, _vec3Proj);
          edge.positions[i * 3] = pt.x;
          edge.positions[i * 3 + 1] = pt.y;
          edge.positions[i * 3 + 2] = pt.z;
        }
        attr.needsUpdate = true;
      }
    };

    const applyVisualHighlight = () => {
      const h = highlightRef.current;
      const tourActive = h.tourHighlightIds.length > 0;
      const tourSet = new Set(h.tourHighlightIds);
      const conceptOverrideQuery = Boolean(h.selectedId && h.prioritizeSelected);
      const queryActive = !tourActive && !conceptOverrideQuery && h.querySelectedIds.length > 0;
      const selectedSet = new Set(queryActive ? h.querySelectedIds : []);
      const bridgeSet = new Set(queryActive ? h.queryBridgeIds : []);
      const directEdgeSet = new Set(queryActive ? h.queryDirectEdgeIds : []);
      const indirectEdgeSet = new Set(queryActive ? h.queryIndirectEdgeIds : []);
      const layerFilterActive = h.activeLayerFilter !== 'all';
      const activeFocusId = hoveredId ?? h.selectedId;
      const singleConceptFocus = !queryActive && Boolean(activeFocusId);

      const directNeighborIds = new Set<string>();
      if (activeFocusId && singleConceptFocus) {
        directNeighborIds.add(activeFocusId);
        for (const r of RELATIONS) {
          if (r.source === activeFocusId) directNeighborIds.add(r.target);
          if (r.target === activeFocusId) directNeighborIds.add(r.source);
        }
      }

      for (const c of CONCEPTS) {
        const model = modelsMap.get(c.id);
        if (!model) continue;
        const layerMatch = !layerFilterActive || c.layer === h.activeLayerFilter;
        const isQueryAnchor = selectedSet.has(c.id);
        const isBridge = bridgeSet.has(c.id);
        const isSelected = h.selectedId === c.id;
        const isHovered = hoveredId === c.id;
        const isTourHighlight = tourActive && tourSet.has(c.id);
        const isNeighbor = singleConceptFocus && directNeighborIds.has(c.id);

        let opacity = 1.0;
        let emissiveBoost = c.isCore ? 0.58 : 0.36;
        let targetScale = model.baseScale;

        if (isSelected || isHovered) {
          // Strongest unambiguous spotlight for selected / 3D-located concept
          opacity = 1.0;
          emissiveBoost = 1.65;
          targetScale = model.baseScale * 1.18;
        } else if (isTourHighlight) {
          opacity = 1.0;
          emissiveBoost = 1.28;
          targetScale = model.baseScale * 1.1;
        } else if (queryActive) {
          if (isQueryAnchor) {
            opacity = 1.0;
            emissiveBoost = 1.38;
            targetScale = model.baseScale * 1.12;
          } else if (isBridge) {
            opacity = 1.0;
            emissiveBoost = 1.02;
            targetScale = model.baseScale * 1.06;
          } else {
            opacity = layerMatch ? 0.14 : 0.08;
            emissiveBoost = 0.02;
          }
        } else if (singleConceptFocus) {
          if (isNeighbor && (layerMatch || conceptOverrideQuery)) {
            opacity = 0.84;
            emissiveBoost = 0.45;
          } else {
            // Sharply dim non-connected concepts so located concept pops immediately
            opacity = layerMatch ? 0.14 : 0.08;
            emissiveBoost = 0.02;
          }
        } else if (tourActive) {
          // Unhighlighted concepts during tour weaken strongly so core concepts lead the eye
          opacity = layerMatch ? 0.38 : 0.09;
          emissiveBoost = layerMatch ? 0.18 : 0.02;
        } else if (!layerMatch) {
          // Non-focused layers weaken strongly when a layer is selected on the left rail
          opacity = 0.1;
          emissiveBoost = 0.02;
        }

        nodeTargetScale.set(c.id, targetScale);

        const transparent = opacity < 0.99;
        model.emissiveMaterials.forEach((m) => {
          m.emissiveIntensity = emissiveBoost;
          m.opacity = opacity;
          if (m.transparent !== transparent) {
            m.transparent = transparent;
            m.depthWrite = !transparent;
            m.needsUpdate = true;
          }
        });
        model.baseBodyMaterials.forEach((m) => {
          m.opacity = opacity;
          if (m.transparent !== transparent) {
            m.transparent = transparent;
            m.depthWrite = !transparent;
            m.needsUpdate = true;
          }
        });
        model.glassMaterials.forEach((m) => {
          m.opacity = opacity * 0.28;
          m.emissiveIntensity = emissiveBoost * 0.24;
        });

        // Selection ring + soft beacon disc
        const ringMat = model.selectionRing.material as THREE.MeshBasicMaterial;
        const beaconMat = model.selectionBeacon.material as THREE.MeshBasicMaterial;
        if (isSelected || isHovered) {
          model.selectionRing.visible = true;
          model.selectionRing.scale.setScalar(1.24);
          ringMat.color.setHex(isSelected ? 0xe0f2fe : LAYER_MAP[c.layer].hex);
          ringMat.opacity = 0.98;

          model.selectionBeacon.visible = true;
          model.selectionBeacon.scale.setScalar(isSelected ? 1.28 : 1.06);
          beaconMat.color.setHex(LAYER_MAP[c.layer].hex);
          beaconMat.opacity = isSelected ? 0.42 : 0.28;
        } else if (isQueryAnchor) {
          model.selectionRing.visible = true;
          model.selectionRing.scale.setScalar(1.08);
          ringMat.color.setHex(0x60a5fa);
          ringMat.opacity = 0.95;

          model.selectionBeacon.visible = true;
          model.selectionBeacon.scale.setScalar(1.0);
          beaconMat.color.setHex(0x60a5fa);
          beaconMat.opacity = 0.26;
        } else if (isTourHighlight) {
          model.selectionRing.visible = true;
          model.selectionRing.scale.setScalar(1.08);
          ringMat.color.setHex(LAYER_MAP[c.layer].hex);
          ringMat.opacity = 0.94;

          model.selectionBeacon.visible = true;
          model.selectionBeacon.scale.setScalar(1.02);
          beaconMat.color.setHex(LAYER_MAP[c.layer].hex);
          beaconMat.opacity = 0.28;
        } else if (isBridge) {
          model.selectionRing.visible = true;
          model.selectionRing.scale.setScalar(1.02);
          ringMat.color.setHex(0xfbbf24);
          ringMat.opacity = 0.9;
          model.selectionBeacon.visible = false;
        } else {
          model.selectionRing.visible = false;
          model.selectionBeacon.visible = false;
        }
      }

      // Edges visual state
      for (const edge of edgeEntries) {
        const srcConcept = CONCEPT_MAP[edge.source];
        const dstConcept = CONCEPT_MAP[edge.target];
        const bothInLayer =
          !layerFilterActive ||
          (srcConcept?.layer === h.activeLayerFilter && dstConcept?.layer === h.activeLayerFilter);
        const touchesLayer =
          !layerFilterActive ||
          srcConcept?.layer === h.activeLayerFilter ||
          dstConcept?.layer === h.activeLayerFilter;

        if (queryActive) {
          if (directEdgeSet.has(edge.id)) {
            edge.material.color.setHex(0x60a5fa);
            edge.material.opacity = 0.92;
          } else if (indirectEdgeSet.has(edge.id)) {
            edge.material.color.setHex(0xfbbf24);
            edge.material.opacity = 0.85;
          } else {
            edge.material.color.setHex(0x334155);
            edge.material.opacity = 0.02;
          }
        } else if (singleConceptFocus && activeFocusId) {
          const touches = edge.source === activeFocusId || edge.target === activeFocusId;
          if (touches) {
            const colorHex = srcConcept ? LAYER_MAP[srcConcept.layer].hex : 0x60a5fa;
            edge.material.color.setHex(colorHex);
            edge.material.opacity = 0.94;
          } else {
            edge.material.color.setHex(0x334155);
            edge.material.opacity = 0.025;
          }
        } else if (tourActive) {
          const bothTour = tourSet.has(edge.source) && tourSet.has(edge.target);
          if (bothTour) {
            edge.material.color.setHex(0x93c5fd);
            edge.material.opacity = 0.88;
          } else if (layerFilterActive && bothInLayer) {
            const layerHex = LAYER_MAP[h.activeLayerFilter as LayerId].hex;
            edge.material.color.setHex(layerHex);
            edge.material.opacity = 0.34;
          } else {
            edge.material.color.setHex(0x334155);
            edge.material.opacity = 0.025;
          }
        } else if (layerFilterActive) {
          if (bothInLayer) {
            edge.material.color.setHex(LAYER_MAP[h.activeLayerFilter as LayerId].hex);
            edge.material.opacity = 0.48;
          } else if (touchesLayer) {
            edge.material.color.setHex(0x64748b);
            edge.material.opacity = 0.09;
          } else {
            edge.material.color.setHex(0x334155);
            edge.material.opacity = 0.02;
          }
        } else {
          edge.material.color.setHex(0x64748b);
          edge.material.opacity = 0.16;
        }
      }

      // Plates opacity + dedicated translucent focus disc + crisp outer ring
      const showPlates = layoutRef.current === 'layered';
      platesGroup.visible = showPlates;
      axisLine.visible = showPlates;
      for (const p of plateEntries) {
        const isFocusedLayer = layerFilterActive && p.layerId === h.activeLayerFilter;
        const isAllLayers = !layerFilterActive;
        if (isFocusedLayer) {
          p.targetPlateOpacity = 0.94;
          p.targetFillOpacity = 0.24; // noticeably opaque tinted circle for active layer!
          p.targetRingOpacity = 0.96;
        } else if (isAllLayers) {
          p.targetPlateOpacity = queryActive ? 0.28 : 0.68;
          p.targetFillOpacity = 0.0; // completely transparent when no single layer is focused
          p.targetRingOpacity = queryActive ? 0.08 : 0.12;
        } else {
          // Other layers strongly weakened
          p.targetPlateOpacity = 0.06;
          p.targetFillOpacity = 0.0;
          p.targetRingOpacity = 0.04;
        }
        if (isSoftwareGl) {
          p.material.opacity = p.targetPlateOpacity;
          p.focusFillMat.opacity = p.targetFillOpacity;
          p.focusRingMat.opacity = p.targetRingOpacity;
        }
      }
    };

    const updateProjectedLabels = () => {
      const w = renderer.domElement.clientWidth || window.innerWidth;
      const h = renderer.domElement.clientHeight || window.innerHeight;
      const hl = highlightRef.current;
      const tourActive = hl.tourHighlightIds.length > 0;
      const tourSet = new Set(hl.tourHighlightIds);
      const conceptOverrideQuery = Boolean(hl.selectedId && hl.prioritizeSelected);
      const queryActive = !tourActive && !conceptOverrideQuery && hl.querySelectedIds.length > 0;
      const selectedSet = new Set(queryActive ? hl.querySelectedIds : []);
      const bridgeSet = new Set(queryActive ? hl.queryBridgeIds : []);
      const labelsEnabled = showLabelsRef.current;
      const activeFocusId = hoveredId ?? hl.selectedId;
      const layerFilterActive = hl.activeLayerFilter !== 'all';

      const directNeighborIds = new Set<string>();
      if (activeFocusId && !queryActive) {
        directNeighborIds.add(activeFocusId);
        for (const r of RELATIONS) {
          if (r.source === activeFocusId) directNeighborIds.add(r.target);
          if (r.target === activeFocusId) directNeighborIds.add(r.source);
        }
      }

      const candidates: Array<{
        id: string;
        sx: number;
        sy: number;
        halfW: number;
        boxH: number;
        priority: number;
        opacity: string;
        isSelectedQuery: boolean;
        isBridge: boolean;
        isTour: boolean;
        isActive: boolean;
        isSelected: boolean;
        layerColor: string;
      }> = [];

      for (const c of CONCEPTS) {
        const el = labelEls.get(c.id);
        const pos = nodeCurrentPos.get(c.id);
        if (!el || !pos) continue;

        const isSelected = c.id === hl.selectedId;
        const isHovered = c.id === hoveredId;
        const isTour = tourActive && tourSet.has(c.id);
        const isPriority =
          isSelected || isHovered || selectedSet.has(c.id) || bridgeSet.has(c.id) || isTour;
        const isNeighbor = !queryActive && directNeighborIds.has(c.id);

        const layerMatch = !layerFilterActive || c.layer === hl.activeLayerFilter;
        const showDuringFocus =
          isPriority || (conceptOverrideQuery && isNeighbor) || (layerMatch && !queryActive);

        if ((!labelsEnabled && !isPriority) || !showDuringFocus) {
          el.style.opacity = '0';
          continue;
        }
        if (tourActive && !isTour && !isSelected && !isHovered && !layerMatch) {
          el.style.opacity = '0';
          continue;
        }

        _vec3Proj.set(pos.x, pos.y + (c.isCore ? 1.02 : 0.84), pos.z);
        const dist = camera.position.distanceTo(_vec3Proj);
        _vec3Proj.project(camera);

        if (_vec3Proj.z < -1 || _vec3Proj.z > 1) {
          el.style.opacity = '0';
          continue;
        }

        const sx = (_vec3Proj.x * 0.5 + 0.5) * w;
        const sy = (-_vec3Proj.y * 0.5 + 0.5) * h;
        const minLeft = w >= 768 ? 218 : 32;
        const maxBottom = tourActive ? h - 156 : h - 86;
        if (sx < minLeft || sx > w - 36 || sy < 72 || sy > maxBottom) {
          el.style.opacity = '0';
          continue;
        }

        const priority = isHovered
          ? 110
          : isSelected
            ? 105
            : selectedSet.has(c.id)
              ? 92
              : isTour
                ? 88
                : bridgeSet.has(c.id)
                  ? 80
                  : isNeighbor
                    ? 72
                    : c.isCore
                      ? 60
                      : 30 - dist * 0.2;

        const labelStr = SHORT_3D_LABELS[c.id] ?? c.name;
        const halfW = Math.max(28, labelStr.length * 4.8 + (isSelected ? 14 : 8));
        const boxH = isSelected ? 25 : 21;

        candidates.push({
          id: c.id,
          sx,
          sy,
          halfW,
          boxH,
          priority,
          opacity: isPriority
            ? '1'
            : activeFocusId
              ? isNeighbor
                ? '0.88'
                : '0.24'
              : tourActive
                ? '0.45'
                : c.isCore
                  ? '0.96'
                  : '0.84',
          isSelectedQuery: selectedSet.has(c.id),
          isBridge: bridgeSet.has(c.id),
          isTour,
          isActive: isSelected || isHovered,
          isSelected,
          layerColor: LAYER_MAP[c.layer].color,
        });
      }

      candidates.sort((a, b) => b.priority - a.priority);
      const placed: Array<{ l: number; r: number; t: number; b: number }> = [];

      for (const item of candidates) {
        const el = labelEls.get(item.id)!;
        const l = item.sx - item.halfW;
        const r = item.sx + item.halfW;
        const t = item.sy - item.boxH;
        const b = item.sy;

        const forceShow = item.priority >= 80;
        let collides = false;
        if (!forceShow) {
          for (const p of placed) {
            if (l < p.r + 4 && r > p.l - 4 && t < p.b + 4 && b > p.t - 4) {
              collides = true;
              break;
            }
          }
        }

        if (collides) {
          el.style.opacity = '0';
          continue;
        }

        placed.push({ l, r, t, b });
        el.style.transform = `translate3d(${item.sx.toFixed(1)}px, ${item.sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = item.opacity;

        if (item.isSelected) {
          el.style.backgroundColor = 'rgba(15, 23, 42, 0.96)';
          el.style.borderColor = '#e0f2fe';
          el.style.borderWidth = '1.5px';
          el.style.color = '#ffffff';
          el.style.fontWeight = '700';
          el.style.fontSize = '12px';
          el.style.padding = '3px 8px';
          el.style.boxShadow = `0 0 12px ${item.layerColor}aa`;
        } else if (item.isSelectedQuery) {
          el.style.backgroundColor = 'rgba(11, 17, 28, 0.92)';
          el.style.borderColor = '#60a5fa';
          el.style.borderWidth = '1px';
          el.style.color = '#f8fafc';
          el.style.fontWeight = '600';
          el.style.fontSize = '11px';
          el.style.padding = '2px 6px';
          el.style.boxShadow = 'none';
        } else if (item.isBridge) {
          el.style.backgroundColor = 'rgba(11, 17, 28, 0.92)';
          el.style.borderColor = '#fbbf24';
          el.style.borderWidth = '1px';
          el.style.color = '#fef3c7';
          el.style.fontWeight = '600';
          el.style.fontSize = '11px';
          el.style.padding = '2px 6px';
          el.style.boxShadow = 'none';
        } else if (item.isTour || item.isActive) {
          el.style.backgroundColor = 'rgba(11, 17, 28, 0.94)';
          el.style.borderColor = item.layerColor;
          el.style.borderWidth = '1px';
          el.style.color = '#ffffff';
          el.style.fontWeight = '600';
          el.style.fontSize = '11px';
          el.style.padding = '2px 6px';
          el.style.boxShadow = 'none';
        } else {
          el.style.backgroundColor = 'rgba(11, 17, 28, 0.84)';
          el.style.borderColor = `${item.layerColor}55`;
          el.style.borderWidth = '1px';
          el.style.color = '#dbeafe';
          el.style.fontWeight = '500';
          el.style.fontSize = '11px';
          el.style.padding = '2px 6px';
          el.style.boxShadow = 'none';
        }
      }
    };

    const applySafeViewportShift = (
      pos: THREE.Vector3,
      target: THREE.Vector3,
      shiftRightFactor: number,
      shiftUpFactor: number,
    ) => {
      const dist = pos.distanceTo(target);
      const forward = new THREE.Vector3().subVectors(target, pos).normalize();
      const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
      const up = new THREE.Vector3().crossVectors(right, forward).normalize();
      // Moving camera + lookTarget opposite to desired screen shift pushes the 3D subject into the clear area
      const offset = new THREE.Vector3()
        .addScaledVector(right, -dist * shiftRightFactor)
        .addScaledVector(up, -dist * shiftUpFactor);
      pos.add(offset);
      target.add(offset);
    };

    const setCameraPreset = (req: CameraPresetRequest) => {
      const exp = explodeRef.current;
      const isDesktop = (renderer.domElement.clientWidth || window.innerWidth) >= 768;
      switch (req.preset) {
        case 'layer': {
          const lid = req.layerId ?? 'workloads';
          const y = computeLayerPlateY(lid, exp);
          const radius = getLayerPlateRadius(lid);
          const baseDist = Math.max(15.5, radius * 2.05);
          const dist = req.tourOffset ? baseDist * 1.24 : baseDist;
          const pos = new THREE.Vector3(dist * 0.56, y + (req.tourOffset ? 8.2 : 6.4), dist * 0.86);
          const target = new THREE.Vector3(0, y - 0.15, 0);
          if (req.tourOffset) {
            applySafeViewportShift(pos, target, isDesktop ? 0.08 : 0, 0.14);
          } else if (isDesktop) {
            applySafeViewportShift(pos, target, 0.06, 0.02);
          }
          camTargetGoal = { pos, target };
          break;
        }
        case 'concept': {
          const cid = req.conceptId;
          const posObj = cid ? computeNodePosition(cid, layoutRef.current, exp) : null;
          if (cid && posObj && CONCEPT_MAP[cid]) {
            const p = new THREE.Vector3(posObj.x, posObj.y, posObj.z);
            const horizLen = Math.hypot(p.x, p.z);
            const dirX = horizLen > 0.4 ? p.x / horizLen : 0.55;
            const dirZ = horizLen > 0.4 ? p.z / horizLen : 0.84;
            const camDist = 9.2;
            const pos = new THREE.Vector3(
              p.x + dirX * camDist + (req.drawerOffset ? 1.8 : 0),
              p.y + 4.0,
              p.z + dirZ * camDist,
            );
            const target = new THREE.Vector3(p.x + (req.drawerOffset ? 1.8 : 0), p.y, p.z);
            camTargetGoal = { pos, target };
          }
          break;
        }
        case 'control':
          camTargetGoal = {
            pos: new THREE.Vector3(9.5, computeLayerPlateY('control-plane', exp) + 5.2, 13.0),
            target: new THREE.Vector3(0, computeLayerPlateY('control-plane', exp), 0),
          };
          break;
        case 'runtime':
          camTargetGoal = {
            pos: new THREE.Vector3(10.0, computeLayerPlateY('node-runtime', exp) + 4.2, 13.5),
            target: new THREE.Vector3(0, computeLayerPlateY('node-runtime', exp), 0),
          };
          break;
        case 'top':
          camTargetGoal = {
            pos: new THREE.Vector3(0.01, 28 + exp * 12, 0.01),
            target: new THREE.Vector3(0, 0, 0),
          };
          break;
        case 'reset':
        case 'overview':
        default: {
          const distScale = (1 + exp * 0.24) * (req.tourOffset ? 1.05 : 1);
          const pos = new THREE.Vector3(20.5 * distScale, 13.0 * distScale, 26.5 * distScale);
          const target = new THREE.Vector3(0, 0, 0);
          if (req.tourOffset) {
            applySafeViewportShift(pos, target, isDesktop ? 0.06 : 0, 0.09);
          }
          camTargetGoal = { pos, target };
          break;
        }
      }
      requestRender();
    };

    // On-demand coalesced rendering with software-WebGL afterDraw fence polling
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTickMs = performance.now();

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function stepSimulation(dt: number): boolean {
      let needsAnotherFrame = false;
      const dampLambda = isSoftwareGl ? 18 : 7.5;

      const prevExp = currentExplode;
      currentExplode = isSoftwareGl
        ? explodeRef.current
        : THREE.MathUtils.damp(currentExplode, explodeRef.current, dampLambda, dt);
      if (Math.abs(currentExplode - explodeRef.current) > 0.002) {
        needsAnotherFrame = true;
      } else {
        currentExplode = explodeRef.current;
      }

      // Smoothly damp layer plates Y and circle/ring opacities
      for (const p of plateEntries) {
        const targetY = computeLayerPlateY(p.layerId, currentExplode) - 0.52;
        if (isSoftwareGl) {
          p.mesh.position.y = targetY;
          p.focusFillMesh.position.y = targetY - 0.02;
          p.focusRingMesh.position.y = targetY + 0.01;
          p.material.opacity = p.targetPlateOpacity;
          p.focusFillMat.opacity = p.targetFillOpacity;
          p.focusRingMat.opacity = p.targetRingOpacity;
        } else {
          const nextY = THREE.MathUtils.damp(p.mesh.position.y, targetY, dampLambda, dt);
          p.mesh.position.y = nextY;
          p.focusFillMesh.position.y = nextY - 0.02;
          p.focusRingMesh.position.y = nextY + 0.01;
          if (Math.abs(nextY - targetY) > 0.01) needsAnotherFrame = true;

          const np = THREE.MathUtils.damp(p.material.opacity, p.targetPlateOpacity, 8.5, dt);
          const nf = THREE.MathUtils.damp(p.focusFillMat.opacity, p.targetFillOpacity, 8.5, dt);
          const nr = THREE.MathUtils.damp(p.focusRingMat.opacity, p.targetRingOpacity, 8.5, dt);
          p.material.opacity = np;
          p.focusFillMat.opacity = nf;
          p.focusRingMat.opacity = nr;
          if (
            Math.abs(np - p.targetPlateOpacity) > 0.006 ||
            Math.abs(nf - p.targetFillOpacity) > 0.006 ||
            Math.abs(nr - p.targetRingOpacity) > 0.006
          ) {
            needsAnotherFrame = true;
          }
        }
      }

      // Smoothly move nodes, scale focus pop, and separate internal exploded sub-parts
      let anyMoved = Math.abs(prevExp - currentExplode) > 0.0005;
      for (const c of CONCEPTS) {
        const cur = nodeCurrentPos.get(c.id)!;
        const tgt = nodeTargetPos.get(c.id)!;
        const tgtScale = nodeTargetScale.get(c.id) ?? 1;
        const model = modelsMap.get(c.id)!;

        if (isSoftwareGl) {
          if (cur.distanceToSquared(tgt) > 0.0001) {
            cur.copy(tgt);
            anyMoved = true;
          }
          model.group.scale.setScalar(tgtScale);
        } else {
          const dx = tgt.x - cur.x;
          const dy = tgt.y - cur.y;
          const dz = tgt.z - cur.z;
          if (dx * dx + dy * dy + dz * dz > 0.0002) {
            cur.x = THREE.MathUtils.damp(cur.x, tgt.x, dampLambda, dt);
            cur.y = THREE.MathUtils.damp(cur.y, tgt.y, dampLambda, dt);
            cur.z = THREE.MathUtils.damp(cur.z, tgt.z, dampLambda, dt);
            anyMoved = true;
            needsAnotherFrame = true;
          } else {
            cur.copy(tgt);
          }
          const nextS = THREE.MathUtils.damp(model.group.scale.x, tgtScale, 9.0, dt);
          if (Math.abs(nextS - tgtScale) > 0.005) needsAnotherFrame = true;
          model.group.scale.setScalar(nextS);
        }
        model.group.position.copy(cur);

        for (const part of model.parts) {
          part.object.position.set(
            part.basePos.x + part.explodeOffset.x * currentExplode,
            part.basePos.y + part.explodeOffset.y * currentExplode,
            part.basePos.z + part.explodeOffset.z * currentExplode,
          );
        }
      }

      if (anyMoved) {
        updateEdgesGeometry();
      }

      // Camera preset transition (cancelled immediately when user orbits)
      if (camTargetGoal) {
        if (isSoftwareGl) {
          camera.position.copy(camTargetGoal.pos);
          controls.target.copy(camTargetGoal.target);
          camTargetGoal = null;
        } else {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, camTargetGoal.pos.x, 5.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, camTargetGoal.pos.y, 5.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, camTargetGoal.pos.z, 5.5, dt);
          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            camTargetGoal.target.x,
            5.5,
            dt,
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            camTargetGoal.target.y,
            5.5,
            dt,
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            camTargetGoal.target.z,
            5.5,
            dt,
          );
          if (
            camera.position.distanceTo(camTargetGoal.pos) < 0.08 &&
            controls.target.distanceTo(camTargetGoal.target) < 0.05
          ) {
            camTargetGoal = null;
          } else {
            needsAnotherFrame = true;
          }
        }
      }

      return needsAnotherFrame;
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastTickMs) / 1000);
        lastTickMs = now;

        const keepGoing = stepSimulation(dt);
        controls.update();
        renderer.render(scene, camera);
        updateProjectedLabels();

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || keepGoing)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    // Initialize geometry & visuals cleanly once
    recomputeNodeTargets();
    updateEdgesGeometry();
    applyVisualHighlight();
    if (cameraRequestRef.current && cameraRequestRef.current.seq !== lastPresetSeqRef.current) {
      lastPresetSeqRef.current = cameraRequestRef.current.seq;
      setCameraPreset(cameraRequestRef.current);
    }
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();
    setReady(true);

    updateVisualStateRef.current = () => {
      recomputeNodeTargets();
      applyVisualHighlight();
    };
    triggerRenderRef.current = requestRender;
    triggerCameraRef.current = setCameraPreset;

    const onControlsStart = () => {
      camTargetGoal = null;
    };
    const onControlsChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('change', onControlsChange);

    // Raycasting on dedicated layer 1 (hit proxy spheres only)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverCheck = 0;

    const getHitConceptId = (event: PointerEvent): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length === 0) return null;
      return (hits[0].object.userData.conceptId as string) ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const hitId = getHitConceptId(e);
      if (hitId) {
        onSelectRef.current(hitId);
      } else if (onClearRef.current) {
        onClearRef.current();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 65) return;
      lastHoverCheck = now;
      const hitId = getHitConceptId(e);
      if (hitId !== hoveredId) {
        hoveredId = hitId;
        renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
        applyVisualHighlight();
        requestRender();
      }
    };

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D 渲染上下文已断开，正在尝试恢复...');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      modelsMap.forEach((model) => {
        model.emissiveMaterials.forEach((m) => m.dispose());
        model.baseBodyMaterials.forEach((m) => m.dispose());
        model.glassMaterials.forEach((m) => m.dispose());
        (model.selectionRing.material as THREE.Material).dispose();
        (model.selectionBeacon.material as THREE.Material).dispose();
        (model.hitMesh.material as THREE.Material).dispose();
      });
      disposeSharedGeometries();

      plateEntries.forEach((p) => {
        p.texture.dispose();
        p.material.dispose();
        p.focusFillMat.dispose();
        p.focusRingMat.dispose();
      });
      plateGeo.dispose();
      focusFillGeo.dispose();
      focusRingGeo.dispose();
      axisGeo.dispose();
      axisMat.dispose();
      bumpTex.dispose();
      starGeo.dispose();
      starMat.dispose();
      edgeEntries.forEach((e) => {
        e.geometry.dispose();
        e.material.dispose();
      });
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      labelContainer.innerHTML = '';
    };
  }, []);

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#0b111c]"
      data-testid="cosmos-viewport"
      data-ready={ready ? 'true' : 'false'}
      data-layout={layoutMode}
      data-explode={Math.round(explodeFactor * 100)}
      data-layer-focus={highlight.activeLayerFilter}
      data-selected-concept={highlight.selectedId ?? ''}
      data-selected-count={highlight.querySelectedIds.length}
    >
      <div ref={mountRef} className="w-full h-full" />
      <div
        ref={labelContainerRef}
        className="pointer-events-none absolute inset-0 overflow-hidden z-[5]"
        aria-hidden="true"
      />
      {webglError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0b111c] p-6">
          <div className="max-w-md rounded-xl border border-slate-700/60 bg-slate-900 p-6 text-center">
            <h2 className="text-lg font-semibold text-slate-100">3D 视图暂不可用</h2>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">{webglError}</p>
          </div>
        </div>
      )}
    </div>
  );
}
