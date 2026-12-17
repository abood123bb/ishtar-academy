// Face-landmark geometry helpers. Coordinates are normalized image landmarks.
export const FACE_OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];

const EPS = 1e-8;
const finite = Number.isFinite;
const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const samePoint = (a, b, eps = 1e-7) => Math.abs(a.x - b.x) <= eps && Math.abs(a.y - b.y) <= eps;

function pointOnSegment(p, a, b) {
  return Math.abs(cross(a, b, p)) <= EPS &&
    p.x >= Math.min(a.x, b.x) - EPS && p.x <= Math.max(a.x, b.x) + EPS &&
    p.y >= Math.min(a.y, b.y) - EPS && p.y <= Math.max(a.y, b.y) + EPS;
}

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[j], b = polygon[i];
    if (pointOnSegment(point, a, b)) return true;
    if ((a.y > point.y) !== (b.y > point.y) &&
        point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

function properIntersection(a, b, c, d) {
  const abC = cross(a, b, c), abD = cross(a, b, d);
  const cdA = cross(c, d, a), cdB = cross(c, d, b);
  return ((abC > EPS && abD < -EPS) || (abC < -EPS && abD > EPS)) &&
    ((cdA > EPS && cdB < -EPS) || (cdA < -EPS && cdB > EPS));
}

function edgeCrossesBoundary(a, b, polygon) {
  for (let i = 0; i < polygon.length; i++) {
    const c = polygon[i], d = polygon[(i + 1) % polygon.length];
    // A triangle edge identical to an outline edge is valid.
    if ((samePoint(a, c) && samePoint(b, d)) || (samePoint(a, d) && samePoint(b, c))) continue;
    if (properIntersection(a, b, c, d)) return true;
    // Touching/overlapping at a non-shared endpoint is unsafe.
    if (pointOnSegment(c, a, b) && !samePoint(c, a) && !samePoint(c, b)) return true;
    if (pointOnSegment(d, a, b) && !samePoint(d, a) && !samePoint(d, b)) return true;
    if (pointOnSegment(a, c, d) && !samePoint(a, c) && !samePoint(a, d)) return true;
    if (pointOnSegment(b, c, d) && !samePoint(b, c) && !samePoint(b, d)) return true;
  }
  return false;
}

function validTriangle(indices, landmarks, polygon) {
  const [a, b, c] = indices.map((index) => ({ x: landmarks[index].x, y: landmarks[index].y }));
  if (Math.abs(cross(a, b, c)) <= EPS) return false;
  if (![a, b, c].every((p) => pointInPolygon(p, polygon))) return false;
  const samples = [
    { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 },
    { x: (c.x + a.x) / 2, y: (c.y + a.y) / 2 },
    { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 },
  ];
  if (!samples.every((p) => pointInPolygon(p, polygon))) return false;
  return !edgeCrossesBoundary(a, b, polygon) &&
    !edgeCrossesBoundary(b, c, polygon) && !edgeCrossesBoundary(c, a, polygon);
}

export function buildFaceVertices(lm, width, height, faceHeight = 1) {
  if (!Array.isArray(lm) || lm.length < 468 || !(width > 0) || !(height > 0) ||
      !(faceHeight > 0) || !finite(width) || !finite(height) || !finite(faceHeight) ||
      lm.some((l) => !l || !finite(l.x) || !finite(l.y) || !finite(l.z ?? 0))) {
    throw new Error('invalid face input');
  }
  const p = lm.map((l) => [l.x * width, -l.y * height, -(l.z || 0) * width]);
  const cx = FACE_OVAL.reduce((sum, i) => sum + p[i][0], 0) / FACE_OVAL.length;
  const cy = FACE_OVAL.reduce((sum, i) => sum + p[i][1], 0) / FACE_OVAL.length;
  // Level head roll using the outer eye corners.
  const angle = -Math.atan2(p[263][1] - p[33][1], p[263][0] - p[33][0]);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const rotated = p.map(([x, y, z]) => [
    (x - cx) * cos - (y - cy) * sin,
    (x - cx) * sin + (y - cy) * cos,
    z,
  ]);
  const faceLength = Math.hypot(
    rotated[10][0] - rotated[152][0],
    rotated[10][1] - rotated[152][1],
  );
  if (!(faceLength > EPS) || !finite(faceLength)) throw new Error('degenerate face landmarks');
  const scale = faceHeight / faceLength;
  const positions = new Float32Array(rotated.flatMap((v) => v.map((n) => n * scale)));
  // UVs sample the original, unrotated photo (Three.js texture flipY = true).
  const uvs = new Float32Array(lm.flatMap((l) => [l.x, 1 - l.y]));
  return { positions, uvs };
}

// Conservative filter: retain only complete triangles contained by the concave face outline.
// It rejects triangles crossing the outline instead of relying on their centroid alone.
export function clipToFaceOval(triangles, lm) {
  if (!Array.isArray(triangles) || !Array.isArray(lm) || lm.length < 468 ||
      triangles.length % 3 !== 0 || lm.some((l) => !l || !finite(l.x) || !finite(l.y))) {
    throw new Error('invalid triangle input');
  }
  const polygon = FACE_OVAL.map((i) => lm[i]);
  const out = [];
  for (let i = 0; i < triangles.length; i += 3) {
    const tri = triangles.slice(i, i + 3);
    if (tri.some((index) => !Number.isInteger(index) || index < 0 || index >= lm.length)) continue;
    if (validTriangle(tri, lm, polygon)) out.push(...tri);
  }
  return out;
}
