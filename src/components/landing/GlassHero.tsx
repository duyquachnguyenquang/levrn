"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useAuth } from "@/contexts/AuthContext";
import {
  Vec2,
  SpringState,
  evaluateLiveCells,
  buildShardGeometries,
  buildBackSliverGeometry,
  computeHomographyMatrix3d,
  easeInCubic,
  easeOutBack,
  stepSpring,
} from "./glassGeometry";
import {
  NavLayoutMetrics,
  PanelLayoutMetrics,
  NavHoverState,
  PanelHoverState,
  computeNavLayout,
  computePanelLayout,
  drawNavCanvas,
  drawPanelCanvas,
} from "./glassCanvas";

type ViewPhase = "entering" | "idle" | "shattering" | "terms" | "reassembling";

interface PieceFlight {
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  axis: THREE.Vector3;
  angle: number;
  startZ: number;
  startRotX: number;
  startRotY: number;
}

interface ShardPiece {
  id: string;
  isNav: boolean;
  index: number;
  group: THREE.Group;
  glassMesh: THREE.Mesh;
  contentMesh: THREE.Mesh;
  glassMat: THREE.MeshPhysicalMaterial;
  baseWorldX: number;
  baseWorldY: number;
  halfW: number;
  halfH: number;
  zSpring: SpringState;
  rxSpring: SpringState;
  rySpring: SpringState;
  hoverFactor: number;
  flight: PieceFlight;
}

const LEVRN_FIVE_TERMS = [
  {
    term: "Môn học & Lịch học",
    body: "Quản lý học kỳ, thời khóa biểu theo tuần, tài liệu LMS, Google Drive và bản đồ phòng học đồng bộ trực tiếp Google Calendar.",
  },
  {
    term: "Kế hoạch & Timeblock",
    body: "Tổ chức bài tập dạng danh sách, bảng Kanban kéo thả và phân bổ khung giờ tự học mỗi ngày rõ ràng, trực diện.",
  },
  {
    term: "Điểm danh chuyên cần",
    body: "Check-in nhanh từng buổi học, tự động thống kê tỷ lệ chuyên cần theo môn và cảnh báo sớm khi gần chạm ngưỡng vắng.",
  },
  {
    term: "Bảng điểm & GPA 4.0",
    body: "Tính điểm thành phần theo đúng trọng số, mô phỏng điểm mục tiêu và theo dõi GPA từng kỳ lẫn tích lũy toàn khóa.",
  },
  {
    term: "Pomodoro & Đồ án nhóm",
    body: "Đồng hồ tập trung gắn liền Flashcards, câu hỏi trắc nghiệm và không gian chia việc, liên kết điểm thành phần nhóm.",
  },
];

// Viewport-fraction outline of the 3D "← Quay lại" dark smoked-glass sliver
const BACK_SLIVER_FRACTIONS_DESKTOP: Vec2[] = [
  { x: 0.147, y: 0.243 },
  { x: 0.252, y: 0.169 },
  { x: 0.287, y: 0.277 },
  { x: 0.151, y: 0.258 },
];

const BACK_SLIVER_FRACTIONS_MOBILE: Vec2[] = [
  { x: 0.06, y: 0.075 },
  { x: 0.42, y: 0.055 },
  { x: 0.46, y: 0.125 },
  { x: 0.07, y: 0.115 },
];

function createPieceFlight(
  index: number,
  isNav: boolean,
  baseX: number,
  baseY: number,
  S: number
): PieceFlight {
  // Deterministic seeded variation per piece so fly-in & shatter feel balanced and sculptural
  const seed = (index + 1) * 1.6180339;
  const rand = (offset: number) => {
    const x = Math.sin(seed * 12.9898 + offset * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  const dirLen = Math.hypot(baseX, baseY) || 1;
  const outX = isNav ? (rand(1) - 0.5) * 0.4 : baseX / dirLen;
  const outY = isNav ? 0.85 : baseY / dirLen;

  const speedXY = (isNav ? 480 : 520 + rand(2) * 380) * Math.max(0.65, S);
  const vz = (420 + rand(3) * 380) * Math.max(0.65, S);
  const gravity = -(540 + rand(4) * 260) * Math.max(0.65, S);

  const axis = new THREE.Vector3(
    (rand(5) - 0.5) * 2,
    (rand(6) - 0.5) * 2,
    (rand(7) - 0.5) * 1.4
  ).normalize();
  const angle = 2.0 + rand(8) * 1.6; // 2.0 - 3.6 rad

  return {
    vx: outX * speedXY,
    vy: outY * speedXY,
    vz,
    gravity,
    axis,
    angle,
    startZ: 0,
    startRotX: 0,
    startRotY: 0,
  };
}

function createSmokedGlassMaterial(
  sharedUniforms: {
    uCursorWorld: { value: THREE.Vector3 };
    uCursorActive: { value: number };
    uGlowRadius: { value: number };
  } | null,
  iridescence = 0.55
): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#17171b"),
    roughness: 0.36,
    metalness: 0.04,
    clearcoat: 0.72,
    clearcoatRoughness: 0.12,
    specularIntensity: 0.72,
    iridescence,
    iridescenceIOR: 1.3,
    iridescenceThicknessRange: [250, 650],
    envMapIntensity: 1.0,
  });

  if (sharedUniforms) {
    mat.customProgramCacheKey = () => "levrn-smoked-glass-cursor-glow-v1";
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uCursorWorld = sharedUniforms.uCursorWorld;
      shader.uniforms.uCursorActive = sharedUniforms.uCursorActive;
      shader.uniforms.uGlowRadius = sharedUniforms.uGlowRadius;

      shader.vertexShader = shader.vertexShader
        .replace(
          "void main() {",
          `varying vec3 vLevrnWorldPos;\nvoid main() {`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>\nvLevrnWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          "void main() {",
          `uniform vec3 uCursorWorld;\nuniform float uCursorActive;\nuniform float uGlowRadius;\nvarying vec3 vLevrnWorldPos;\nvoid main() {`
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          {
            float levrnD = distance(vLevrnWorldPos.xy, uCursorWorld.xy) / max(uGlowRadius, 1.0);
            float levrnGlow = exp(-1.6 * levrnD * levrnD) * uCursorActive;
            totalEmissiveRadiance += vec3(0.46, 0.35, 0.78) * 0.19 * levrnGlow;
          }`
        );
    };
  }

  return mat;
}

function checkWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function GlassHero() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const isLoggedIn = !authLoading && Boolean(user);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const navOverlayRef = useRef<HTMLDivElement | null>(null);
  const panelOverlayRef = useRef<HTMLDivElement | null>(null);
  const backButtonRef = useRef<HTMLButtonElement | null>(null);

  const [useStaticFallback, setUseStaticFallback] = useState(false);
  const [showTermsView, setShowTermsView] = useState(false);
  const [backHovered, setBackHovered] = useState(false);
  const [overlayReady, setOverlayReady] = useState(false);

  const [navMetrics, setNavMetrics] = useState<NavLayoutMetrics | null>(null);
  const [panelMetrics, setPanelMetrics] = useState<PanelLayoutMetrics | null>(null);

  // Refs synced into the Three.js loop without recreating the WebGL context
  const isLoggedInRef = useRef(isLoggedIn);
  const navHoverRef = useRef<NavHoverState>({ hoveredLink: null });
  const panelHoverRef = useRef<PanelHoverState>({ primaryCta: false, secondaryLink: false });
  const backHoverRef = useRef(false);
  const redrawNavRef = useRef<(() => void) | null>(null);
  const redrawPanelRef = useRef<(() => void) | null>(null);
  const triggerShatterRef = useRef<(() => void) | null>(null);
  const triggerBackRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    isLoggedInRef.current = isLoggedIn;
    redrawNavRef.current?.();
    redrawPanelRef.current?.();
  }, [isLoggedIn]);

  // Detect reduced motion or lack of WebGL once on client
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !checkWebGLSupport()) {
      setUseStaticFallback(true);
    }
  }, []);

  // Main Three.js WebGL lifecycle
  useEffect(() => {
    if (useStaticFallback) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    let rafId = 0;

    // 1. Renderer & Scene
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setClearColor(0x050507, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#050507");

    // 2. Studio PMREM RoomEnvironment + Soft White-Blue Key Light + LEVRN Violet Rim
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.44;
    roomEnv.dispose();
    pmrem.dispose();

    const keyLight = new THREE.DirectionalLight(0xe8f1ff, 2.15);
    keyLight.position.set(-760, 960, 1080);
    scene.add(keyLight);

    const topRimLight = new THREE.DirectionalLight(0xdce8ff, 0.72);
    topRimLight.position.set(40, 880, 260);
    scene.add(topRimLight);

    const violetRimLight = new THREE.DirectionalLight(0x8b52ff, 0.7);
    violetRimLight.position.set(820, -640, 480);
    scene.add(violetRimLight);

    // 3. Camera (fov 30°, 1 world unit = 1 CSS px at z = 0)
    const camera = new THREE.PerspectiveCamera(30, 1, 10, 12000);

    // 4. Shared Cursor Glow Uniforms
    const sharedGlowUniforms = {
      uCursorWorld: { value: new THREE.Vector3(0, 0, 0) },
      uCursorActive: { value: 0 },
      uGlowRadius: { value: 300 },
    };

    // 5. Tilting Root Group for Page Block (Nav + 5 Shards)
    const blockGroup = new THREE.Group();
    scene.add(blockGroup);

    // 6. Offscreen 2D Canvases & Textures (No images, drawn in code!)
    const navCanvas = document.createElement("canvas");
    const navCtx = navCanvas.getContext("2d")!;
    const navTexture = new THREE.CanvasTexture(navCanvas);
    navTexture.colorSpace = THREE.SRGBColorSpace;
    navTexture.minFilter = THREE.LinearFilter;
    navTexture.magFilter = THREE.LinearFilter;
    navTexture.generateMipmaps = false;

    const panelCanvas = document.createElement("canvas");
    const panelCtx = panelCanvas.getContext("2d")!;
    const panelTexture = new THREE.CanvasTexture(panelCanvas);
    panelTexture.colorSpace = THREE.SRGBColorSpace;
    panelTexture.minFilter = THREE.LinearFilter;
    panelTexture.magFilter = THREE.LinearFilter;
    panelTexture.generateMipmaps = false;

    const navContentMat = new THREE.MeshBasicMaterial({
      map: navTexture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });

    const panelContentMat = new THREE.MeshBasicMaterial({
      map: panelTexture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });

    // 7. Create the 6 pieces: index 0 = Nav Slab, indices 1..5 = Cells A..E
    const pieceIds = ["NAV", "A", "B", "C", "D", "E"];
    const pieces: ShardPiece[] = pieceIds.map((id, idx) => {
      const isNav = idx === 0;
      const group = new THREE.Group();
      const glassMat = createSmokedGlassMaterial(sharedGlowUniforms, 0.55);
      const glassMesh = new THREE.Mesh(new THREE.BufferGeometry(), glassMat);
      glassMesh.userData.pieceIndex = idx;

      const contentMesh = new THREE.Mesh(
        new THREE.BufferGeometry(),
        isNav ? navContentMat : panelContentMat
      );

      group.add(glassMesh);
      group.add(contentMesh);
      blockGroup.add(group);

      return {
        id,
        isNav,
        index: idx,
        group,
        glassMesh,
        contentMesh,
        glassMat,
        baseWorldX: 0,
        baseWorldY: 0,
        halfW: 100,
        halfH: 100,
        zSpring: { val: 0, vel: 0 },
        rxSpring: { val: 0, vel: 0 },
        rySpring: { val: 0, vel: 0 },
        hoverFactor: 0,
        flight: createPieceFlight(idx, isNav, 0, 0, 1),
      };
    });

    // 8. Floating 3D "← Quay lại" Smoked-Glass Sliver (no cursor glow, iridescence 0.35)
    const sliverGroup = new THREE.Group();
    const sliverMat = createSmokedGlassMaterial(null, 0.35);
    const sliverMesh = new THREE.Mesh(new THREE.BufferGeometry(), sliverMat);
    sliverGroup.add(sliverMesh);
    sliverGroup.visible = false;
    scene.add(sliverGroup);

    // Layout state
    let W = window.innerWidth;
    let H = window.innerHeight;
    let isPortrait = H > W * 1.05;
    let blockW = 0;
    let blockH = 0;
    let navW = 0;
    let navH = 0;
    let gapNav = 14;
    let panelW = 0;
    let panelH = 0;
    let navTopLocalY = 0; // world Y of nav top edge inside blockGroup
    let panelTopLocalY = 0; // world Y of panel top edge inside blockGroup
    let S = 1;
    let geoS = 1;
    let canvasDpr = 2;

    let currentNavLayout: NavLayoutMetrics | null = null;
    let currentPanelLayout: PanelLayoutMetrics | null = null;

    // Pointer & interaction state
    let pointerInside = false;
    let pointerNdcX = 0;
    let pointerNdcY = 0;
    let pointerScreenX = W * 0.5;
    let pointerScreenY = H * 0.5;
    let pointerWeight = 0; // smooth 0..1 when pointer is active
    let hoveredPieceIndex = -1;
    let sliverHovered = false;

    let tiltX = 0;
    let tiltY = 0;
    let sliverScale = 0;
    let sliverTargetScale = 0;
    let sliverTipX = 0;
    let sliverTipY = 0;

    // Animation phase state
    let phase: ViewPhase = "entering";
    let phaseStartTime = performance.now() * 0.001;
    let termsFadeTriggered = false;
    let sliverGrowTriggered = false;
    let lastRebuildMs = 0;

    const raycaster = new THREE.Raycaster();
    const pointerVec = new THREE.Vector2();
    const tmpVec3 = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpEuler = new THREE.Euler();
    const startQuat = new THREE.Quaternion();
    const glassMeshes = pieces.map((p) => p.glassMesh);

    const redrawNav = () => {
      if (!currentNavLayout) return;
      drawNavCanvas(navCtx, currentNavLayout, navHoverRef.current, canvasDpr);
      navTexture.needsUpdate = true;
    };

    const redrawPanel = () => {
      if (!currentPanelLayout) return;
      drawPanelCanvas(panelCtx, currentPanelLayout, panelHoverRef.current, canvasDpr);
      panelTexture.needsUpdate = true;
    };

    redrawNavRef.current = () => {
      currentNavLayout = computeNavLayout(navW, navH, S, isLoggedInRef.current);
      setNavMetrics(currentNavLayout);
      redrawNav();
    };

    redrawPanelRef.current = () => {
      currentPanelLayout = computePanelLayout(panelW, panelH, S, isPortrait, isLoggedInRef.current);
      setPanelMetrics(currentPanelLayout);
      redrawPanel();
    };

    const rebuildCells = (timeSec: number) => {
      // Compute pointer in panel-normalized coordinates (0..1, 0..1)
      const mx = (W - blockW) * 0.5;
      const my = (H - blockH) * 0.5;
      const panelLeftPx = mx;
      const panelTopPx = my + navH + gapNav;

      const pNorm: Vec2 | null =
        pointerWeight > 0.005
          ? {
              x: (pointerScreenX - panelLeftPx) / Math.max(1, panelW),
              y: (pointerScreenY - panelTopPx) / Math.max(1, panelH),
            }
          : null;

      const cells = evaluateLiveCells(timeSec, panelW, panelH, pNorm, pointerWeight, isPortrait);
      const halfGap = 7 * geoS;
      const bevel = 2.6 * geoS;
      const depth = 13 * geoS;
      const cornerR = 20 * geoS;

      for (let i = 0; i < cells.length; i++) {
        const piece = pieces[i + 1];
        const built = buildShardGeometries(cells[i].points, panelW, panelH, {
          internalInset: halfGap + bevel,
          outerInset: bevel,
          cornerRadius: cornerR,
          depth,
          bevelThickness: bevel,
          bevelSize: bevel,
          bevelSegments: 3,
        });

        piece.glassMesh.geometry.dispose();
        piece.contentMesh.geometry.dispose();
        piece.glassMesh.geometry = built.glassGeometry;
        piece.contentMesh.geometry = built.contentGeometry;

        piece.baseWorldX = -panelW * 0.5 + built.centerPx.x;
        piece.baseWorldY = panelTopLocalY - built.centerPx.y;
        piece.halfW = built.halfSize.x;
        piece.halfH = built.halfSize.y;
      }
    };

    const rebuildAllLayout = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      const isPhone = W < 640;
      isPortrait = H > W * 1.05;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasDpr = Math.max(1.5, dpr);
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);

      camera.aspect = W / H;
      const camZ = (H * 0.5) / Math.tan(THREE.MathUtils.degToRad(30 * 0.5));
      camera.position.set(0, 0, camZ);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();

      const mx = isPhone ? 16 : W * 0.055;
      const my = isPhone ? 16 : H * 0.085;
      blockW = Math.max(280, W - 2 * mx);
      blockH = Math.max(420, H - 2 * my);

      navH = Math.max(isPhone ? 52 : 46, blockH * 0.108);
      gapNav = isPhone ? 12 : 14;
      panelW = blockW;
      panelH = Math.max(260, blockH - navH - gapNav);
      navW = blockW;

      S = blockW / 1730;
      geoS = Math.max(0.52, S);
      sharedGlowUniforms.uGlowRadius.value = 300 * Math.max(0.65, S);

      // World Y of top edges inside blockGroup (centered vertically at y = 0)
      navTopLocalY = blockH * 0.5;
      panelTopLocalY = blockH * 0.5 - navH - gapNav;

      // Resize offscreen canvases
      navCanvas.width = Math.round(navW * canvasDpr);
      navCanvas.height = Math.round(navH * canvasDpr);
      panelCanvas.width = Math.round(panelW * canvasDpr);
      panelCanvas.height = Math.round(panelH * canvasDpr);

      currentNavLayout = computeNavLayout(navW, navH, S, isLoggedInRef.current);
      currentPanelLayout = computePanelLayout(panelW, panelH, S, isPortrait, isLoggedInRef.current);
      setNavMetrics(currentNavLayout);
      setPanelMetrics(currentPanelLayout);
      redrawNav();
      redrawPanel();

      // Build Nav Slab geometry (piece 0)
      const bevel = 2.6 * geoS;
      const depth = 13 * geoS;
      const cornerR = 20 * geoS;
      const navBuilt = buildShardGeometries(
        [
          { x: 0, y: 0 },
          { x: navW, y: 0 },
          { x: navW, y: navH },
          { x: 0, y: navH },
        ],
        navW,
        navH,
        {
          internalInset: bevel,
          outerInset: bevel,
          cornerRadius: cornerR,
          depth,
          bevelThickness: bevel,
          bevelSize: bevel,
          bevelSegments: 3,
          fixedCenter: { x: navW * 0.5, y: navH * 0.5 },
        }
      );
      const navPiece = pieces[0];
      navPiece.glassMesh.geometry.dispose();
      navPiece.contentMesh.geometry.dispose();
      navPiece.glassMesh.geometry = navBuilt.glassGeometry;
      navPiece.contentMesh.geometry = navBuilt.contentGeometry;
      navPiece.baseWorldX = 0;
      navPiece.baseWorldY = navTopLocalY - navH * 0.5;
      navPiece.halfW = navW * 0.5;
      navPiece.halfH = navH * 0.5;

      // Build 5 Shard Cells
      rebuildCells(performance.now() * 0.001);

      // Update flight trajectories for current scale
      for (const p of pieces) {
        p.flight = createPieceFlight(p.index, p.isNav, p.baseWorldX, p.baseWorldY, S);
      }

      // Build floating 3D "← Quay lại" sliver
      const sliverFractions = W < 768 ? BACK_SLIVER_FRACTIONS_MOBILE : BACK_SLIVER_FRACTIONS_DESKTOP;
      const sliverBuilt = buildBackSliverGeometry(sliverFractions, W, H);
      sliverMesh.geometry.dispose();
      sliverMesh.geometry = sliverBuilt.geometry;
      sliverGroup.position.set(sliverBuilt.centerWorld.x, sliverBuilt.centerWorld.y, 40);

      setOverlayReady(true);
    };

    const projectToScreen = (localX: number, localY: number, localZ: number, matrix: THREE.Matrix4): Vec2 => {
      tmpVec3.set(localX, localY, localZ).applyMatrix4(matrix).project(camera);
      return {
        x: (tmpVec3.x * 0.5 + 0.5) * W,
        y: (-tmpVec3.y * 0.5 + 0.5) * H,
      };
    };

    const syncHomographyOverlays = () => {
      blockGroup.updateMatrixWorld(true);
      const mw = blockGroup.matrixWorld;

      if (navOverlayRef.current) {
        const navDst: [Vec2, Vec2, Vec2, Vec2] = [
          projectToScreen(-navW * 0.5, navTopLocalY, 0, mw),
          projectToScreen(navW * 0.5, navTopLocalY, 0, mw),
          projectToScreen(navW * 0.5, navTopLocalY - navH, 0, mw),
          projectToScreen(-navW * 0.5, navTopLocalY - navH, 0, mw),
        ];
        navOverlayRef.current.style.transform = computeHomographyMatrix3d(navW, navH, navDst);
      }

      if (panelOverlayRef.current) {
        const panelDst: [Vec2, Vec2, Vec2, Vec2] = [
          projectToScreen(-panelW * 0.5, panelTopLocalY, 0, mw),
          projectToScreen(panelW * 0.5, panelTopLocalY, 0, mw),
          projectToScreen(panelW * 0.5, panelTopLocalY - panelH, 0, mw),
          projectToScreen(-panelW * 0.5, panelTopLocalY - panelH, 0, mw),
        ];
        panelOverlayRef.current.style.transform = computeHomographyMatrix3d(panelW, panelH, panelDst);
      }
    };

    // Public triggers exposed via refs
    triggerShatterRef.current = () => {
      if (phase === "shattering" || phase === "terms") return;
      phase = "shattering";
      phaseStartTime = performance.now() * 0.001;
      termsFadeTriggered = false;
      sliverGrowTriggered = false;
      hoveredPieceIndex = -1;

      for (const p of pieces) {
        p.flight = createPieceFlight(p.index, p.isNav, p.baseWorldX, p.baseWorldY, S);
        p.flight.startZ = p.zSpring.val;
        p.flight.startRotX = p.rxSpring.val;
        p.flight.startRotY = p.rySpring.val;
      }
    };

    triggerBackRef.current = () => {
      if (phase !== "terms" && phase !== "shattering") return;
      canvas.style.cursor = "default";
      setShowTermsView(false);
      sliverTargetScale = 0;
      phase = "reassembling";
      phaseStartTime = performance.now() * 0.001;

      for (const p of pieces) {
        p.group.visible = true;
        p.zSpring = { val: 0, vel: 0 };
        p.rxSpring = { val: 0, vel: 0 };
        p.rySpring = { val: 0, vel: 0 };
        p.hoverFactor = 0;
      }
    };

    // Initial build & wait for Be Vietnam Pro font to load
    rebuildAllLayout();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!disposed) {
          redrawNav();
          redrawPanel();
        }
      });
    }

    // Event listeners
    const onPointerMove = (e: PointerEvent) => {
      pointerInside = true;
      pointerScreenX = e.clientX;
      pointerScreenY = e.clientY;
      pointerNdcX = (e.clientX / W) * 2 - 1;
      pointerNdcY = -(e.clientY / H) * 2 + 1;
    };

    const onPointerLeave = () => {
      pointerInside = false;
      hoveredPieceIndex = -1;
      sliverHovered = false;
    };

    const onResize = () => {
      rebuildAllLayout();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && phase === "terms") {
        triggerBackRef.current?.();
      }
    };

    const onCanvasClick = (e: MouseEvent) => {
      if (phase !== "terms") return;
      const ndcX = (e.clientX / W) * 2 - 1;
      const ndcY = -(e.clientY / H) * 2 + 1;
      pointerVec.set(ndcX, ndcY);
      raycaster.setFromCamera(pointerVec, camera);
      if (raycaster.intersectObject(sliverMesh, false).length > 0) {
        triggerBackRef.current?.();
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("click", onCanvasClick);
    document.addEventListener("mouseleave", onPointerLeave);
    window.addEventListener("blur", onPointerLeave);
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKeyDown);

    // Main animation loop
    let prevTime = performance.now() * 0.001;

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const nowMs = performance.now();
      const now = nowMs * 0.001;
      const dt = Math.min(0.033, Math.max(0.001, now - prevTime));
      prevTime = now;

      // Smooth pointer activity & world cursor glow position
      const targetPointerActive = pointerInside && (phase === "idle" || phase === "entering") ? 1 : 0;
      pointerWeight += (targetPointerActive - pointerWeight) * (1 - Math.exp(-dt / 0.18));
      sharedGlowUniforms.uCursorActive.value = pointerWeight;
      sharedGlowUniforms.uCursorWorld.value.set(
        pointerScreenX - W * 0.5,
        H * 0.5 - pointerScreenY,
        0
      );

      // Smooth global block tilt (0.3s exponential) — tilts as if pressed at the pointer
      // pointerNdcX: -1 left .. +1 right; pointerNdcY: +1 top .. -1 bottom
      const targetTiltY = pointerInside ? THREE.MathUtils.degToRad(pointerNdcX * 7 - 1.2) : 0;
      const targetTiltX = pointerInside ? THREE.MathUtils.degToRad(-pointerNdcY * 5.5 + 0.8) : 0;
      const tiltAlpha = 1 - Math.exp(-dt / 0.3);
      tiltY += (targetTiltY - tiltY) * tiltAlpha;
      tiltX += (targetTiltX - tiltX) * tiltAlpha;

      blockGroup.rotation.y = tiltY;
      blockGroup.rotation.x = tiltX;

      // === PHASE 1: ENTRY FLY-IN / REASSEMBLING ===
      if (phase === "entering" || phase === "reassembling") {
        const elapsed = now - phaseStartTime;
        let allDone = true;
        const duration = 0.72;

        for (const p of pieces) {
          const stagger = p.isNav ? 0 : p.index * 0.03;
          const u = Math.max(0, Math.min(1, (elapsed - stagger) / duration));
          if (u < 1) allDone = false;

          const eased = easeOutBack(u, 1.05);
          const inv = 1 - eased;

          p.group.visible = true;
          p.group.position.set(
            p.baseWorldX + p.flight.vx * inv,
            p.baseWorldY + p.flight.vy * inv + 0.5 * p.flight.gravity * inv * inv,
            p.flight.vz * inv
          );
          tmpQuat.setFromAxisAngle(p.flight.axis, p.flight.angle * inv);
          p.group.quaternion.copy(tmpQuat);
        }

        if (allDone) {
          phase = "idle";
          for (const p of pieces) {
            p.group.position.set(p.baseWorldX, p.baseWorldY, 0);
            p.group.quaternion.identity();
          }
        }
      }

      // === PHASE 2: LIVE BREATHING + HOVER LIFT & TIP ===
      else if (phase === "idle") {
        // Rebuild geometry at ~45 Hz
        if (nowMs - lastRebuildMs >= 22) {
          lastRebuildMs = nowMs;
          rebuildCells(now);
        }

        // Raycast hovered shard
        hoveredPieceIndex = -1;
        if (pointerInside) {
          pointerVec.set(pointerNdcX, pointerNdcY);
          raycaster.setFromCamera(pointerVec, camera);
          const hits = raycaster.intersectObjects(glassMeshes, false);
          if (hits.length > 0) {
            hoveredPieceIndex = hits[0].object.userData.pieceIndex ?? -1;
          }
        }

        // Compute pointer in blockGroup local XY for piece tipping
        const cursorWorldX = pointerScreenX - W * 0.5;
        const cursorWorldY = H * 0.5 - pointerScreenY;

        for (const p of pieces) {
          const isHovered = p.index === hoveredPieceIndex;
          const targetZ = isHovered ? (p.isNav ? 32 : 50) * Math.max(0.65, S) : 0;

          let targetRx = 0;
          let targetRy = 0;
          if (isHovered) {
            const dx = Math.max(-1, Math.min(1, (cursorWorldX - p.baseWorldX) / p.halfW));
            const dy = Math.max(-1, Math.min(1, (cursorWorldY - p.baseWorldY) / p.halfH));
            // Edge nearest the pointer dips away (-Z): +rotY dips +X, -rotX dips +Y
            targetRy = dx * 0.24;
            targetRx = -dy * 0.24;
          }

          const z = stepSpring(p.zSpring, targetZ, dt, 170, 19);
          const rx = stepSpring(p.rxSpring, targetRx, dt, 170, 19);
          const ry = stepSpring(p.rySpring, targetRy, dt, 170, 19);

          p.group.position.set(p.baseWorldX, p.baseWorldY, z);
          tmpEuler.set(rx, ry, 0, "XYZ");
          p.group.quaternion.setFromEuler(tmpEuler);

          // Iridescence .55 -> 1.0 & envMapIntensity 1.0 -> 1.9 on hover
          const hTarget = isHovered ? 1 : 0;
          p.hoverFactor += (hTarget - p.hoverFactor) * (1 - Math.exp(-dt / 0.14));
          p.glassMat.iridescence = 0.55 + 0.45 * p.hoverFactor;
          p.glassMat.envMapIntensity = 1.0 + 0.9 * p.hoverFactor;
        }
      }

      // === PHASE 3: SHATTER ===
      else if (phase === "shattering") {
        const elapsed = now - phaseStartTime;
        const duration = 0.72;
        let allGone = true;

        if (!termsFadeTriggered && elapsed >= 0.28) {
          termsFadeTriggered = true;
          setShowTermsView(true);
        }
        if (!sliverGrowTriggered && elapsed >= 0.3) {
          sliverGrowTriggered = true;
          sliverTargetScale = 1;
          sliverGroup.visible = true;
        }

        for (const p of pieces) {
          const stagger = p.isNav ? 0 : p.index * 0.032;
          const u = Math.max(0, Math.min(1, (elapsed - stagger) / duration));
          if (u < 1) allGone = false;

          const e = easeInCubic(u);
          p.group.visible = u < 0.995;
          p.group.position.set(
            p.baseWorldX + p.flight.vx * e,
            p.baseWorldY + p.flight.vy * e + 0.5 * p.flight.gravity * e * e,
            p.flight.startZ + p.flight.vz * e
          );

          tmpEuler.set(p.flight.startRotX, p.flight.startRotY, 0, "XYZ");
          startQuat.setFromEuler(tmpEuler);
          tmpQuat.setFromAxisAngle(p.flight.axis, p.flight.angle * e);
          p.group.quaternion.copy(startQuat).multiply(tmpQuat);
        }

        if (allGone) {
          phase = "terms";
          for (const p of pieces) p.group.visible = false;
        }
      }

      // === FLOATING 3D "← QUAY LẠI" SLIVER ANIMATION ===
      const sliverLerp = 1 - Math.exp(-dt / (sliverTargetScale > sliverScale ? 0.16 : 0.09));
      sliverScale += (sliverTargetScale - sliverScale) * sliverLerp;
      if (sliverScale < 0.005 && sliverTargetScale === 0) {
        sliverScale = 0;
        sliverGroup.visible = false;
      } else if (sliverScale > 0.005) {
        sliverGroup.visible = true;
        sliverGroup.scale.setScalar(sliverScale);

        // Raycast sliver if in terms view
        if (phase === "terms" && pointerInside) {
          pointerVec.set(pointerNdcX, pointerNdcY);
          raycaster.setFromCamera(pointerVec, camera);
          const sHits = raycaster.intersectObject(sliverMesh, false);
          sliverHovered = sHits.length > 0 || backHoverRef.current;
        } else {
          sliverHovered = backHoverRef.current;
        }

        // Base lean: rotateY -0.16, rotateX +0.08 + slow idle wobble (~1 Hz) + hover tip up to 0.14 rad
        const wobbleY = Math.sin(now * Math.PI * 2 * 0.92) * 0.035;
        const wobbleX = Math.cos(now * Math.PI * 2 * 0.78) * 0.03;

        let targetSTipX = 0;
        let targetSTipY = 0;
        if (sliverHovered) {
          const sx = pointerScreenX - W * 0.5 - sliverGroup.position.x;
          const sy = H * 0.5 - pointerScreenY - sliverGroup.position.y;
          // Sliver tips TOWARD the pointer (+Z) up to 0.14 rad
          targetSTipY = Math.max(-0.14, Math.min(0.14, -(sx / 120) * 0.14));
          targetSTipX = Math.max(-0.14, Math.min(0.14, (sy / 90) * 0.14));
        }

        if (phase === "terms") {
          canvas.style.cursor = sliverHovered ? "pointer" : "default";
        }

        const tipAlpha = 1 - Math.exp(-dt / 0.14);
        sliverTipX += (targetSTipX - sliverTipX) * tipAlpha;
        sliverTipY += (targetSTipY - sliverTipY) * tipAlpha;

        sliverGroup.rotation.set(0.08 + wobbleX + sliverTipX, -0.16 + wobbleY + sliverTipY, 0);
        sliverMat.envMapIntensity = sliverHovered ? 1.55 : 1.0;

        // Pin the HTML "← Quay lại" label dead-center on the projected sliver
        if (backButtonRef.current) {
          sliverGroup.updateMatrixWorld(true);
          const centerScreen = projectToScreen(0, 0, 10, sliverGroup.matrixWorld);
          backButtonRef.current.style.transform = `translate3d(${centerScreen.x.toFixed(
            1
          )}px, ${centerScreen.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${sliverScale.toFixed(
            3
          )})`;
        }
      }

      // Sync DOM homography overlay when assembled
      if (phase === "idle" || phase === "entering" || phase === "reassembling") {
        syncHomographyOverlays();
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("click", onCanvasClick);
      document.removeEventListener("mouseleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);

      for (const p of pieces) {
        p.glassMesh.geometry.dispose();
        p.contentMesh.geometry.dispose();
        p.glassMat.dispose();
      }
      sliverMesh.geometry.dispose();
      sliverMat.dispose();
      navContentMat.dispose();
      panelContentMat.dispose();
      navTexture.dispose();
      panelTexture.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, [useStaticFallback]);

  const handlePrimaryCta = useCallback(() => {
    router.push(isLoggedIn ? "/dashboard" : "/login?mode=signup");
  }, [isLoggedIn, router]);

  const handleNavAction = useCallback(
    (key: "features" | "signup" | "dashboard" | "auth") => {
      if (key === "features") {
        triggerShatterRef.current?.();
      } else if (key === "signup") {
        router.push("/login?mode=signup");
      } else if (key === "dashboard") {
        router.push("/dashboard");
      } else if (key === "auth") {
        router.push(isLoggedIn ? "/dashboard" : "/login?mode=signin");
      }
    },
    [isLoggedIn, router]
  );

  // === REDUCED MOTION / NO-WEBGL STATIC FALLBACK ===
  if (useStaticFallback) {
    return (
      <div className="min-h-screen w-full bg-[#050507] text-[#F4F5F9] flex flex-col items-center justify-center p-4 sm:p-10">
        {!showTermsView ? (
          <div className="w-full max-w-6xl space-y-3.5">
            {/* Static Smoked Glass Nav Slab */}
            <header className="h-16 px-6 rounded-lg bg-[#13151B] border border-white/15 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-7 w-7 rounded-md bg-[#C6FF33] flex items-center justify-center">
                  <svg viewBox="0 0 512 512" className="h-5 w-5">
                    <polygon
                      points="120,227 199,227 231,313 243,313 310,133 391,133 295,378 179,378"
                      fill="#7D39EB"
                    />
                  </svg>
                </div>
                <span className="font-black tracking-wider text-sm">LEVRN</span>
              </div>

              <div className="hidden sm:flex items-center gap-8 text-xs font-medium text-white/60">
                <button
                  type="button"
                  onClick={() => setShowTermsView(true)}
                  className="hover:text-white transition-colors"
                >
                  Tính năng
                </button>
                <Link href="/login?mode=signup" className="hover:text-white transition-colors">
                  Đăng ký
                </Link>
                <Link href="/dashboard" className="hover:text-white transition-colors">
                  Không gian học
                </Link>
              </div>

              <Link
                href={isLoggedIn ? "/dashboard" : "/login?mode=signin"}
                className="h-9 px-4 rounded-md bg-white/10 hover:bg-[#7D39EB] border border-white/15 text-xs font-semibold flex items-center transition-colors"
              >
                {isLoggedIn ? "Vào Dashboard →" : "Đăng nhập"}
              </Link>
            </header>

            {/* Static Smoked Glass Hero Panel */}
            <main className="min-h-[68vh] p-8 sm:p-14 rounded-lg bg-[#13151B] border border-white/15 flex flex-col justify-between">
              <div className="space-y-6">
                <div className="flex items-center gap-2.5">
                  <span className="h-1.5 w-1.5 bg-[#C6FF33]" />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/45">
                    LEVRN · STUDY OS
                  </span>
                </div>

                <h1 className="text-4xl sm:text-6xl font-semibold tracking-[-0.04em] leading-[1.02] bg-gradient-to-b from-[#ECECF2] to-[#B6B6C2] bg-clip-text text-transparent">
                  Quản lý đại học
                  <br />
                  trên một màn hình.
                </h1>

                <p className="text-sm sm:text-base text-white/55 max-w-xl leading-relaxed">
                  Môn học, lịch học, điểm danh, GPA 4.0 và đồ án nhóm trên một nền tảng.
                  <br />
                  Đồng bộ thời gian thực, bảo mật riêng tư theo từng tài khoản.
                </p>

                <div className="flex flex-wrap items-center gap-5 pt-2">
                  <button
                    type="button"
                    onClick={handlePrimaryCta}
                    className="h-11 px-6 rounded-md bg-[#F0F1F5] hover:bg-[#C6FF33] text-[#0D0E12] text-xs font-bold transition-colors"
                  >
                    {isLoggedIn ? "Vào Dashboard" : "Bắt đầu ngay"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowTermsView(true)}
                    className="h-11 text-xs font-medium text-white/80 hover:text-white hover:underline underline-offset-4 decoration-[#C6FF33]"
                  >
                    Khám phá 5 phân hệ →
                  </button>
                </div>
              </div>

              <div className="pt-12 flex items-center justify-between text-[11px] text-white/35 font-medium">
                <span>© LEVRN Studio</span>
                <span>REAL-TIME ACADEMIC OS</span>
              </div>
            </main>
          </div>
        ) : (
          <div className="w-full max-w-2xl space-y-6 py-8">
            <button
              type="button"
              onClick={() => setShowTermsView(false)}
              className="h-10 px-4 rounded-md bg-[#13151B] border border-white/15 text-xs font-medium text-white hover:text-[#C4A7FF] transition-colors"
            >
              ← Quay lại
            </button>
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              LEVRN, trong năm phân hệ.
            </h2>
            <div className="space-y-4">
              {LEVRN_FIVE_TERMS.map((item) => (
                <p key={item.term} className="text-sm leading-relaxed text-white/60">
                  <strong className="text-white font-semibold">{item.term}</strong> — {item.body}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // === FULL INTERACTIVE 3D WEBGL SMOKED-GLASS HERO ===
  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#050507] select-none">
      {/* 1. Full-viewport WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 h-full w-full block"
        aria-label="LEVRN 3D Smoked Glass Interactive Hero"
      />

      {/* 2. Transparent DOM Homography Overlay: NAV SLAB */}
      {overlayReady && navMetrics && (
        <div
          ref={navOverlayRef}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: `${navMetrics.w}px`,
            height: `${navMetrics.h}px`,
            transformOrigin: "0 0",
            pointerEvents: showTermsView ? "none" : "auto",
            opacity: showTermsView ? 0 : 1,
            transition: "opacity 180ms ease",
          }}
          className="z-20"
        >
          {/* Brand Logo Click -> Home */}
          <Link
            href="/"
            aria-label="LEVRN Trang chủ"
            style={{
              position: "absolute",
              left: `${navMetrics.logoRect.x}px`,
              top: `${navMetrics.logoRect.y - 4}px`,
              width: `${navMetrics.logoRect.w + 90}px`,
              height: `${navMetrics.logoRect.h + 8}px`,
            }}
            className="block cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C6FF33] rounded-md"
          />

          {/* Center Nav Links */}
          {navMetrics.showCenterLinks &&
            navMetrics.links.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavAction(item.key)}
                onMouseEnter={() => {
                  navHoverRef.current = { hoveredLink: item.key };
                  redrawNavRef.current?.();
                }}
                onMouseLeave={() => {
                  navHoverRef.current = { hoveredLink: null };
                  redrawNavRef.current?.();
                }}
                style={{
                  position: "absolute",
                  left: `${item.rect.x}px`,
                  top: `${item.rect.y}px`,
                  width: `${item.rect.w}px`,
                  height: `${item.rect.h}px`,
                  fontSize: `${item.fontSize}px`,
                }}
                className="cursor-pointer bg-transparent text-transparent selection:bg-[#7D39EB]/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C6FF33] rounded-md"
              >
                {item.label}
              </button>
            ))}

          {/* Right Auth Action ("Đăng nhập" / "Vào Dashboard →") */}
          <button
            type="button"
            onClick={() => handleNavAction("auth")}
            onMouseEnter={() => {
              navHoverRef.current = { hoveredLink: "auth" };
              redrawNavRef.current?.();
            }}
            onMouseLeave={() => {
              navHoverRef.current = { hoveredLink: null };
              redrawNavRef.current?.();
            }}
            style={{
              position: "absolute",
              left: `${navMetrics.authRect.x}px`,
              top: `${navMetrics.authRect.y}px`,
              width: `${navMetrics.authRect.w}px`,
              height: `${navMetrics.authRect.h}px`,
              fontSize: `${navMetrics.authFontSize}px`,
            }}
            className="cursor-pointer bg-transparent text-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C6FF33] rounded-md"
          >
            {navMetrics.authLabel}
          </button>
        </div>
      )}

      {/* 3. Transparent DOM Homography Overlay: HERO SHARD PANEL (selectable text + real hit areas) */}
      {overlayReady && panelMetrics && (
        <div
          ref={panelOverlayRef}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: `${panelMetrics.w}px`,
            height: `${panelMetrics.h}px`,
            transformOrigin: "0 0",
            pointerEvents: showTermsView ? "none" : "auto",
            opacity: showTermsView ? 0 : 1,
            transition: "opacity 180ms ease",
          }}
          className="z-20 select-text"
        >
          {/* Selectable Eyebrow */}
          <div
            style={{
              position: "absolute",
              left: `${panelMetrics.padX + 14}px`,
              top: `${panelMetrics.eyebrowY - panelMetrics.eyebrowFontSize * 0.6}px`,
              fontSize: `${panelMetrics.eyebrowFontSize}px`,
              letterSpacing: "0.2em",
            }}
            className="text-transparent selection:bg-[#3b82f6]/45 font-semibold whitespace-nowrap"
          >
            LEVRN · STUDY OS
          </div>

          {/* Selectable Headline */}
          <h1
            style={{
              position: "absolute",
              left: `${panelMetrics.padX}px`,
              top: `${panelMetrics.headlineY}px`,
              fontSize: `${panelMetrics.headlineFontSize}px`,
              lineHeight: `${panelMetrics.headlineLineHeight}px`,
              letterSpacing: "-0.04em",
            }}
            className="text-transparent selection:bg-[#3b82f6]/45 font-semibold whitespace-pre"
          >
            {panelMetrics.headlineLines[0]}
            {"\n"}
            {panelMetrics.headlineLines[1]}
          </h1>

          {/* Selectable Sublines */}
          <p
            style={{
              position: "absolute",
              left: `${panelMetrics.padX}px`,
              top: `${panelMetrics.subY}px`,
              fontSize: `${panelMetrics.subFontSize}px`,
              lineHeight: `${panelMetrics.subLineHeight}px`,
            }}
            className="text-transparent selection:bg-[#3b82f6]/45 whitespace-pre"
          >
            {panelMetrics.subLines[0]}
            {"\n"}
            {panelMetrics.subLines[1]}
          </p>

          {/* Primary CTA Hit Area ("Bắt đầu ngay" / "Vào Dashboard") */}
          <button
            type="button"
            onClick={handlePrimaryCta}
            onMouseEnter={() => {
              panelHoverRef.current = { ...panelHoverRef.current, primaryCta: true };
              redrawPanelRef.current?.();
            }}
            onMouseLeave={() => {
              panelHoverRef.current = { ...panelHoverRef.current, primaryCta: false };
              redrawPanelRef.current?.();
            }}
            style={{
              position: "absolute",
              left: `${panelMetrics.primaryCtaRect.x}px`,
              top: `${panelMetrics.primaryCtaRect.y}px`,
              width: `${panelMetrics.primaryCtaRect.w}px`,
              height: `${panelMetrics.primaryCtaRect.h}px`,
              borderRadius: `${panelMetrics.primaryCtaRadius}px`,
            }}
            className="cursor-pointer bg-transparent text-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C6FF33]"
          >
            {panelMetrics.primaryCtaLabel}
          </button>

          {/* Secondary Shatter Link Hit Area ("Khám phá 5 phân hệ →") */}
          <button
            type="button"
            onClick={() => triggerShatterRef.current?.()}
            onMouseEnter={() => {
              panelHoverRef.current = { ...panelHoverRef.current, secondaryLink: true };
              redrawPanelRef.current?.();
            }}
            onMouseLeave={() => {
              panelHoverRef.current = { ...panelHoverRef.current, secondaryLink: false };
              redrawPanelRef.current?.();
            }}
            style={{
              position: "absolute",
              left: `${panelMetrics.secondaryLinkRect.x}px`,
              top: `${panelMetrics.secondaryLinkRect.y}px`,
              width: `${panelMetrics.secondaryLinkRect.w}px`,
              height: `${panelMetrics.secondaryLinkRect.h}px`,
            }}
            className="cursor-pointer bg-transparent text-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C6FF33] rounded-md"
          >
            {panelMetrics.secondaryLinkLabel}
          </button>
        </div>
      )}

      {/* 4. Second View: Five LEVRN Pillars (fades in on #050507 after shatter) */}
      <section
        aria-hidden={!showTermsView}
        className={`fixed inset-0 z-30 pointer-events-none transition-opacity ${
          showTermsView ? "opacity-100 duration-[400ms]" : "opacity-0 duration-[250ms]"
        }`}
      >
        {/* Floating 3D Sliver Click Hit Target ("← Quay lại") */}
        <button
          ref={backButtonRef}
          type="button"
          onClick={() => triggerBackRef.current?.()}
          onMouseEnter={() => {
            backHoverRef.current = true;
            setBackHovered(true);
          }}
          onMouseLeave={() => {
            backHoverRef.current = false;
            setBackHovered(false);
          }}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            pointerEvents: showTermsView ? "auto" : "none",
          }}
          className={`px-6 py-4 text-[13px] md:text-[clamp(11px,0.72vw,15px)] font-medium tracking-[-0.01em] whitespace-nowrap cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C6FF33] rounded-md ${
            backHovered ? "text-[#C4A7FF]" : "text-white"
          }`}
        >
          ← Quay lại
        </button>

        {/* Five-Term Editorial Column (32.4% W offset, 33.9% W wide on desktop; responsive on mobile) */}
        <div
          style={{
            pointerEvents: showTermsView ? "auto" : "none",
          }}
          className="fixed left-[7%] right-[7%] top-[17vh] md:left-[32.4%] md:right-auto md:w-[36%] lg:w-[34.5%] md:top-[26vh] select-text"
        >
          <h2 className="text-[20px] sm:text-[22px] md:text-[clamp(19px,1.42vw,28px)] font-semibold tracking-[-0.022em] text-white mb-5 md:mb-[1.45vw]">
            LEVRN, trong năm phân hệ.
          </h2>

          <div className="space-y-3.5 md:space-y-[1.05vw]">
            {LEVRN_FIVE_TERMS.map((item) => (
              <p
                key={item.term}
                className="text-[12.5px] sm:text-[13px] md:text-[clamp(11.5px,0.78vw,15px)] leading-[1.7] text-white/60"
              >
                <span className="font-semibold text-white">{item.term}</span>
                {" — "}
                {item.body}
              </p>
            ))}
          </div>

          <div className="pt-6 md:pt-[1.8vw] flex items-center gap-3">
            <button
              type="button"
              onClick={handlePrimaryCta}
              className="h-10 px-5 rounded-md bg-[#7D39EB] hover:bg-[#C6FF33] hover:text-[#0D0E12] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {isLoggedIn ? "Vào Dashboard" : "Tạo tài khoản miễn phí"}
            </button>
            {!isLoggedIn && (
              <Link
                href="/login?mode=signin"
                className="h-10 px-4 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 text-white/85 text-xs font-semibold flex items-center transition-colors"
              >
                Đăng nhập
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
