import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFaceVertices, clipToFaceOval, FACE_OVAL } from './faceGeometry.js';

// Synthetic face: a 300x400 px oval, optionally rolled, in a W x H photo.
function face(W, H, roll = 0) {
  const c = Math.cos(roll), s = Math.sin(roll);
  const at = (x, y) => ({ x: (W / 2 + x * c - y * s) / W, y: (H / 2 + x * s + y * c) / H, z: 0 });
  const lm = Array.from({ length: 478 }, () => at(0, 0));
  FACE_OVAL.forEach((i, k) => {
    const t = k / FACE_OVAL.length * 2 * Math.PI;
    lm[i] = at(150 * Math.sin(t), -200 * Math.cos(t));
  });
  lm[33] = at(-90, -40);
  lm[263] = at(90, -40);
  return lm;
}

const size = ({ positions: p }, axis) => {
  const v = FACE_OVAL.map((i) => p[i * 3 + axis]);
  return Math.max(...v) - Math.min(...v);
};
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.005, `${a} != ${b}`);

for (const [W, H] of [[800, 800], [900, 1600], [1600, 900]]) {
  test(`keeps face proportions in ${W}x${H}`, () => {
    const geometry = buildFaceVertices(face(W, H), W, H);
    near(size(geometry, 0) / size(geometry, 1), 0.75);
  });
}

test('levels head roll', () => {
  const { positions } = buildFaceVertices(face(900, 1600, 0.2), 900, 1600);
  near(positions[33 * 3 + 1], positions[263 * 3 + 1]);
});

test('clips triangles outside the oval', () => {
  const lm = face(800, 800);
  lm[0] = { x: 0.01, y: 0.01 };
  lm[1] = { x: 0.02, y: 0.01 };
  lm[2] = { x: 0.01, y: 0.02 };
  assert.deepEqual(clipToFaceOval([0, 1, 2, 33, 263, 152], lm), [33, 263, 152]);
});

test('rejects invalid indices and degenerate triangles', () => {
  const lm = face(800, 800);
  assert.deepEqual(clipToFaceOval([-1, 33, 263, 33, 33, 263], lm), []);
});

test('rejects malformed inputs and non-finite landmarks', () => {
  assert.throws(() => buildFaceVertices([], 1, 1));
  const lm = face(800, 800);
  lm[10].x = Number.NaN;
  assert.throws(() => buildFaceVertices(lm, 800, 800));
});

test('rejects triangles crossing a concave outline edge', () => {
  const lm = face(800, 800);
  // Pull one outline vertex inward to form a concavity, then try a triangle spanning it.
  const notch = FACE_OVAL[1];
  lm[notch] = { x: 0.5, y: 0.5 };
  const tri = [FACE_OVAL[0], FACE_OVAL[2], FACE_OVAL[18]];
  assert.deepEqual(clipToFaceOval(tri, lm), []);
});
