import * as THREE from "three";

export interface Vec2 {
  x: number;
  y: number;
}

export interface CellPolygon {
  id: "A" | "B" | "C" | "D" | "E";
  /** Vertices in panel-local CSS pixel coords (x: 0..panelW right, y: 0..panelH down) */
  points: Vec2[];
}

export interface BuiltShardGeometry {
  glassGeometry: THREE.ExtrudeGeometry;
  contentGeometry: THREE.ShapeGeometry;
  /** Center of shard in panel-local CSS px (x right, y down) */
  centerPx: Vec2;
  /** Half-extents for normalized hover tipping */
  halfSize: Vec2;
}

/**
 * 5-cell pattern control points in panel-normalized coordinates (u right 0..1, v down 0..1)
 * - Top edge: .22, .515, .84
 * - Bottom edge: .34, .865
 * - Inner junctions: J0 (.385, .72), J1 (.48, .62), J2 (.716, .49)
 */
interface PointDef {
  id: string;
  x: number;
  y: number;
  driftX: number;
  driftY: number;
  periodX: number;
  periodY: number;
  phaseX: number;
  phaseY: number;
  /** Boundary edges stay locked on x=0/1 or y=0/1 */
  lockX?: boolean;
  lockY?: boolean;
}

const BASE_POINTS: Record<string, PointDef> = {
  TL: { id: "TL", x: 0, y: 0, driftX: 0, driftY: 0, periodX: 1, periodY: 1, phaseX: 0, phaseY: 0, lockX: true, lockY: true },
  TR: { id: "TR", x: 1, y: 0, driftX: 0, driftY: 0, periodX: 1, periodY: 1, phaseX: 0, phaseY: 0, lockX: true, lockY: true },
  BR: { id: "BR", x: 1, y: 1, driftX: 0, driftY: 0, periodX: 1, periodY: 1, phaseX: 0, phaseY: 0, lockX: true, lockY: true },
  BL: { id: "BL", x: 0, y: 1, driftX: 0, driftY: 0, periodX: 1, periodY: 1, phaseX: 0, phaseY: 0, lockX: true, lockY: true },

  tAB: { id: "tAB", x: 0.22, y: 0, driftX: 0.03, driftY: 0, periodX: 13.7, periodY: 1, phaseX: 0.4, phaseY: 0, lockY: true },
  tBC: { id: "tBC", x: 0.515, y: 0, driftX: 0.03, driftY: 0, periodX: 16.3, periodY: 1, phaseX: 2.1, phaseY: 0, lockY: true },
  tCE: { id: "tCE", x: 0.84, y: 0, driftX: 0.028, driftY: 0, periodX: 11.9, periodY: 1, phaseX: 4.0, phaseY: 0, lockY: true },

  bAD: { id: "bAD", x: 0.34, y: 1, driftX: 0.03, driftY: 0, periodX: 15.1, periodY: 1, phaseX: 1.5, phaseY: 0, lockY: true },
  bDE: { id: "bDE", x: 0.865, y: 1, driftX: 0.028, driftY: 0, periodX: 18.4, periodY: 1, phaseX: 3.3, phaseY: 0, lockY: true },

  J0: { id: "J0", x: 0.385, y: 0.72, driftX: 0.03, driftY: 0.05, periodX: 12.4, periodY: 17.2, phaseX: 0.9, phaseY: 2.4 },
  J1: { id: "J1", x: 0.48, y: 0.62, driftX: 0.03, driftY: 0.05, periodX: 14.8, periodY: 11.6, phaseX: 2.8, phaseY: 0.7 },
  J2: { id: "J2", x: 0.716, y: 0.49, driftX: 0.03, driftY: 0.05, periodX: 19.1, periodY: 13.9, phaseX: 4.6, phaseY: 3.8 },
};

const CELL_DEFINITIONS: Array<{ id: "A" | "B" | "C" | "D" | "E"; keys: string[] }> = [
  { id: "A", keys: ["TL", "tAB", "J0", "bAD", "BL"] },
  { id: "B", keys: ["tAB", "tBC", "J1", "J0"] },
  { id: "C", keys: ["tBC", "tCE", "J2", "J1"] },
  { id: "D", keys: ["J0", "J1", "J2", "bDE", "bAD"] },
  { id: "E", keys: ["tCE", "TR", "BR", "bDE", "J2"] },
];

/**
 * Evaluate live animated cut vertices in panel-local CSS pixel coordinates.
 * Includes slow sinusoidal breathing + smooth cursor repulsion push + portrait transpose.
 */
export function evaluateLiveCells(
  timeSec: number,
  panelW: number,
  panelH: number,
  pointerNorm: Vec2 | null,
  pointerWeight: number,
  isPortrait: boolean
): CellPolygon[] {
  const pts: Record<string, Vec2> = {};

  // Pointer in un-transposed pattern space
  const pNorm: Vec2 | null = pointerNorm
    ? isPortrait
      ? { x: pointerNorm.y, y: pointerNorm.x }
      : { x: pointerNorm.x, y: pointerNorm.y }
    : null;

  for (const key in BASE_POINTS) {
    const def = BASE_POINTS[key];
    let x = def.x;
    let y = def.y;

    // 1. Slow breathing sine drift
    if (!def.lockX && def.driftX > 0) {
      x += Math.sin((timeSec * Math.PI * 2) / def.periodX + def.phaseX) * def.driftX;
    }
    if (!def.lockY && def.driftY > 0) {
      y += Math.sin((timeSec * Math.PI * 2) / def.periodY + def.phaseY) * def.driftY;
    }

    // 2. Cursor repulsion push (points within 0.6 of pointer pushed away by up to 0.05)
    if (pNorm && pointerWeight > 0.001 && !(def.lockX && def.lockY)) {
      const dx = x - pNorm.x;
      const dy = y - pNorm.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.0001 && dist < 0.6) {
        const t = 1 - dist / 0.6;
        const push = 0.05 * t * t * pointerWeight;
        if (!def.lockX) x += (dx / dist) * push;
        if (!def.lockY) y += (dy / dist) * push;
      }
    }

    // Safe clamps so polygons never invert
    if (!def.lockX) x = Math.max(0.08, Math.min(0.92, x));
    if (!def.lockY) y = Math.max(0.12, Math.min(0.88, y));

    pts[key] = { x, y };
  }

  // Enforce strict ordering along top and bottom boundaries
  if (pts.tAB.x > pts.tBC.x - 0.1) pts.tAB.x = pts.tBC.x - 0.1;
  if (pts.tBC.x > pts.tCE.x - 0.1) pts.tBC.x = pts.tCE.x - 0.1;
  if (pts.bAD.x > pts.bDE.x - 0.14) pts.bAD.x = pts.bDE.x - 0.14;

  return CELL_DEFINITIONS.map((cell) => {
    let raw = cell.keys.map((k) => {
      const p = pts[k];
      if (isPortrait) {
        // Transpose (u, v) -> (v, u) so Hero cell A sits cleanly across the top
        return { x: p.y * panelW, y: p.x * panelH };
      }
      return { x: p.x * panelW, y: p.y * panelH };
    });

    // Transposing flips orientation; reverse to restore clockwise (screen) / CCW (Three.js)
    if (isPortrait) {
      raw = raw.reverse();
    }

    return { id: cell.id, points: raw };
  });
}

function isBoundaryEdge(a: Vec2, b: Vec2, w: number, h: number): boolean {
  const eps = 1.5;
  if (Math.abs(a.x) < eps && Math.abs(b.x) < eps) return true;
  if (Math.abs(a.x - w) < eps && Math.abs(b.x - w) < eps) return true;
  if (Math.abs(a.y) < eps && Math.abs(b.y) < eps) return true;
  if (Math.abs(a.y - h) < eps && Math.abs(b.y - h) < eps) return true;
  return false;
}

/**
 * Inset a clockwise polygon in screen space (+x right, +y down).
 * Internal cut edges are inset by `internalInset`, outer edges by `outerInset`.
 */
export function insetPolygonScreen(
  pts: Vec2[],
  internalInset: number,
  outerInset: number,
  panelW: number,
  panelH: number
): Vec2[] {
  const n = pts.length;
  const shiftedLines: Array<{ px: number; py: number; dx: number; dy: number }> = [];

  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const ex = b.x - a.x;
    const ey = b.y - a.y;
    const len = Math.hypot(ex, ey) || 1;
    const dx = ex / len;
    const dy = ey / len;
    // For clockwise polygon in screen space (+x right, +y down), inward normal is (-dy, dx)
    const nx = -dy;
    const ny = dx;
    const inset = isBoundaryEdge(a, b, panelW, panelH) ? outerInset : internalInset;
    shiftedLines.push({
      px: a.x + nx * inset,
      py: a.y + ny * inset,
      dx,
      dy,
    });
  }

  const out: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    const l1 = shiftedLines[(i - 1 + n) % n];
    const l2 = shiftedLines[i];
    const denom = l1.dx * l2.dy - l1.dy * l2.dx;
    if (Math.abs(denom) < 1e-5) {
      out.push({ x: l2.px, y: l2.py });
    } else {
      const rx = l2.px - l1.px;
      const ry = l2.py - l1.py;
      const t = (rx * l2.dy - ry * l2.dx) / denom;
      out.push({
        x: l1.px + l1.dx * t,
        y: l1.py + l1.dy * t,
      });
    }
  }
  return out;
}

/**
 * Create a Three.js Shape from local 2D vertices (Three.js CCW: +x right, +y up) with rounded corners.
 */
export function createRoundedPolygonShape(localPts: Vec2[], cornerRadius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const n = localPts.length;
  if (n < 3) return shape;

  const starts: Vec2[] = [];
  const ends: Vec2[] = [];

  for (let i = 0; i < n; i++) {
    const prev = localPts[(i - 1 + n) % n];
    const curr = localPts[i];
    const next = localPts[(i + 1) % n];

    const v1x = prev.x - curr.x;
    const v1y = prev.y - curr.y;
    const l1 = Math.hypot(v1x, v1y) || 1;

    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const l2 = Math.hypot(v2x, v2y) || 1;

    const r = Math.max(1, Math.min(cornerRadius, l1 * 0.42, l2 * 0.42));

    starts.push({
      x: curr.x + (v1x / l1) * r,
      y: curr.y + (v1y / l1) * r,
    });
    ends.push({
      x: curr.x + (v2x / l2) * r,
      y: curr.y + (v2y / l2) * r,
    });
  }

  shape.moveTo(starts[0].x, starts[0].y);
  for (let i = 0; i < n; i++) {
    const curr = localPts[i];
    shape.quadraticCurveTo(curr.x, curr.y, ends[i].x, ends[i].y);
    const nextStart = starts[(i + 1) % n];
    shape.lineTo(nextStart.x, nextStart.y);
  }
  shape.closePath();

  return shape;
}

/**
 * Build both the thick extruded glass geometry AND the front-face UV-mapped printed content geometry
 * for a single shard (or the nav slab).
 *
 * The front face sits at exact z = 0 in local space (extrusion extends into negative Z),
 * so world z = 0 aligns 1:1 with projected DOM homography corners!
 */
export function buildShardGeometries(
  screenPts: Vec2[],
  panelW: number,
  panelH: number,
  options: {
    internalInset: number;
    outerInset: number;
    cornerRadius: number;
    depth: number;
    bevelThickness: number;
    bevelSize: number;
    bevelSegments?: number;
    /** Optional fixed centroid override (useful for nav slab) */
    fixedCenter?: Vec2;
  }
): BuiltShardGeometry {
  const insetPts = insetPolygonScreen(
    screenPts,
    options.internalInset,
    options.outerInset,
    panelW,
    panelH
  );

  // Centroid & bounding half-size in panel-local CSS px
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let sumX = 0;
  let sumY = 0;

  for (const p of insetPts) {
    sumX += p.x;
    sumY += p.y;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const centerPx: Vec2 = options.fixedCenter ?? {
    x: sumX / insetPts.length,
    y: sumY / insetPts.length,
  };
  const halfSize: Vec2 = {
    x: Math.max(20, (maxX - minX) * 0.5),
    y: Math.max(20, (maxY - minY) * 0.5),
  };

  // Convert to Three.js local coordinates (+x right, +y up) centered at centerPx
  const localPts: Vec2[] = insetPts.map((p) => ({
    x: p.x - centerPx.x,
    y: -(p.y - centerPx.y),
  }));

  const shape = createRoundedPolygonShape(localPts, options.cornerRadius);

  const glassGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: options.depth,
    bevelEnabled: true,
    bevelThickness: options.bevelThickness,
    bevelSize: options.bevelSize,
    bevelSegments: options.bevelSegments ?? 3,
    curveSegments: 8,
  });

  // Shift so the flat front face sits cleanly at z = 0 (thickness goes backward into -Z)
  glassGeometry.translate(0, 0, -(options.depth + options.bevelThickness));

  // Content overlay geometry sitting just 0.45 units above the front face
  const contentGeometry = new THREE.ShapeGeometry(shape, 8);
  const posAttr = contentGeometry.getAttribute("position");
  const uvArr = new Float32Array(posAttr.count * 2);

  for (let i = 0; i < posAttr.count; i++) {
    const lx = posAttr.getX(i);
    const ly = posAttr.getY(i);
    // Recover original panel-local CSS coordinates
    const px = lx + centerPx.x;
    const py = centerPx.y - ly;
    uvArr[i * 2] = px / panelW;
    uvArr[i * 2 + 1] = 1 - py / panelH;
  }

  contentGeometry.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
  contentGeometry.translate(0, 0, 0.45);

  return {
    glassGeometry,
    contentGeometry,
    centerPx,
    halfSize,
  };
}

/**
 * Build the floating 3D "← Quay lại" smoked-glass sliver from viewport-fraction vertices.
 */
export function buildBackSliverGeometry(
  viewportFractions: Vec2[],
  W: number,
  H: number
): { geometry: THREE.ExtrudeGeometry; centerWorld: Vec2 } {
  const k = Math.max(0.55, W / 1918);
  const ptsPx: Vec2[] = viewportFractions.map((f) => ({
    x: f.x * W,
    y: f.y * H,
  }));

  let sumX = 0;
  let sumY = 0;
  for (const p of ptsPx) {
    sumX += p.x;
    sumY += p.y;
  }
  const cx = sumX / ptsPx.length;
  const cy = sumY / ptsPx.length;

  const localPts: Vec2[] = ptsPx.map((p) => ({
    x: p.x - cx,
    y: -(p.y - cy),
  }));

  const shape = createRoundedPolygonShape(localPts, 14 * k);
  const depth = 11 * k;
  const bevel = 2.4 * k;

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geometry.translate(0, 0, -(depth * 0.5));

  return {
    geometry,
    centerWorld: {
      x: cx - W * 0.5,
      y: H * 0.5 - cy,
    },
  };
}

/**
 * Solve 8x8 linear system for exact CSS 3D homography mapping
 * (0,0), (w,0), (w,h), (0,h) -> dst[0..3] (TL, TR, BR, BL in screen px).
 */
export function computeHomographyMatrix3d(
  w: number,
  h: number,
  dst: [Vec2, Vec2, Vec2, Vec2]
): string {
  const src: [Vec2, Vec2, Vec2, Vec2] = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];

  // Build augmented matrix [A | b] (8x9)
  const M: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const sx = src[i].x;
    const sy = src[i].y;
    const dx = dst[i].x;
    const dy = dst[i].y;
    M.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy, dx]);
    M.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy, dy]);
  }

  // Gaussian elimination with partial pivoting
  for (let col = 0; col < 8; col++) {
    let pivot = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let row = col + 1; row < 8; row++) {
      const a = Math.abs(M[row][col]);
      if (a > maxAbs) {
        maxAbs = a;
        pivot = row;
      }
    }
    if (maxAbs < 1e-10) return "none";
    if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }

    const diag = M[col][col];
    for (let j = col; j <= 8; j++) M[col][j] /= diag;

    for (let row = 0; row < 8; row++) {
      if (row === col) continue;
      const factor = M[row][col];
      if (factor === 0) continue;
      for (let j = col; j <= 8; j++) {
        M[row][j] -= factor * M[col][j];
      }
    }
  }

  const H0 = M[0][8];
  const H1 = M[1][8];
  const H2 = M[2][8];
  const H3 = M[3][8];
  const H4 = M[4][8];
  const H5 = M[5][8];
  const H6 = M[6][8];
  const H7 = M[7][8];

  // Column-major CSS matrix3d
  return `matrix3d(${H0.toFixed(6)},${H3.toFixed(6)},0,${H6.toFixed(8)},${H1.toFixed(6)},${H4.toFixed(6)},0,${H7.toFixed(8)},0,0,1,0,${H2.toFixed(3)},${H5.toFixed(3)},0,1)`;
}

export function easeInCubic(t: number): number {
  return t * t * t;
}

export function easeOutCubic(t: number): number {
  const u = 1 - t;
  return 1 - u * u * u;
}

export function easeOutBack(t: number, s = 1.15): number {
  const u = t - 1;
  return 1 + (s + 1) * u * u * u + s * u * u;
}

export interface SpringState {
  val: number;
  vel: number;
}

export function stepSpring(state: SpringState, target: number, dt: number, k = 170, c = 19): number {
  const acc = k * (target - state.val) - c * state.vel;
  state.vel += acc * dt;
  state.val += state.vel * dt;
  return state.val;
}
