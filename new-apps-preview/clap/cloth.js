import * as T from './lib/three.min.js';
import { ROWS, COLS } from './dsp.js';
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), NX = 118, NZ = 150, E = 9, WIDE = 2.6, LONG = 3.7, TALL = 1.12;
/* The sound as a sheet of velvet: pitch runs left to right, time runs from the back to the front, loudness is height. */
export function Cloth(canvas, calm) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 60), key = new T.DirectionalLight('#ffe9e6', 5), rim = new T.DirectionalLight('#ff7f9b', 1.6); key.position.set(-5, 2.9, -2.4); rim.position.set(4, 2.4, -4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0012; key.shadow.normalBias = .03; key.shadow.radius = 4; { const s = key.shadow.camera; s.left = s.bottom = -3; s.right = s.top = 3; s.near = 1; s.far = 14; } scene.add(key, rim, new T.HemisphereLight('#ff9fb0', '#5a0418', .75));
  const mat = new T.MeshPhysicalMaterial({ color: '#8d0c2a', roughness: .85, sheen: 1, sheenRoughness: .24, sheenColor: new T.Color('#ffb0c0'), side: T.DoubleSide });
  const nx = NX + E * 2, nz = NZ + E * 2, pos = new Float32Array(nx * nz * 3), idx = []; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage)); geo.setIndex(idx); const mesh = new T.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  // folds, so it reads as cloth and not as a chart
  const fold = new Float32Array(nx * nz), cap = new Float32Array(nx * nz), H = new Float32Array(NX * NZ), want = new Float32Array(NX * NZ); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = i / nx, z = j / nz; fold[j * nx + i] = Math.sin(x * 44 + Math.sin(z * 3.1) * 1.5 + z * 1.2) * .6 + Math.sin(x * 71 + 1.7 - z * 2.2) * .3 + Math.sin(x * 19 + z * 3 + .6) * .3; }
  const ghost = new T.Group(), lineM = new T.LineBasicMaterial({ color: '#ffd3db', transparent: true, opacity: 0 }), lines = [.04, .23, .42, .61, .8, .97].map(u => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(NZ * 3), 3)); const l = new T.Line(g, lineM); l.frustumCulled = false; ghost.add(l); return [u, l]; }); scene.add(ghost);
  const pick = (g, u, v) => { const x = u * (ROWS - 1), z = v * (COLS - 1), i = Math.min(ROWS - 2, x | 0), j = Math.min(COLS - 2, z | 0), a = x - i, b = z - j; return (g[i * COLS + j] * (1 - b) + g[i * COLS + j + 1] * b) * (1 - a) + (g[(i + 1) * COLS + j] * (1 - b) + g[(i + 1) * COLS + j + 1] * b) * a; };
  let W = 1, Hh = 1, moving = true, ghostTo = 0, t = 0;
  function aim(yaw = .34) { const c = new T.Vector3(0, .1, .05), pitch = .62, d = new T.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); cam.aspect = W / Hh; cam.clearViewOffset(); let D = 9, b; const p = []; for (const x of [-WIDE / 2 - .1, WIDE / 2 + .42]) for (const z of [-LONG / 2 - .1, LONG / 2 + .1]) for (const y of z < 0 ? [-.35, TALL] : [-.4]) p.push(new T.Vector3(x, y, z)); for (let k = 0; k < 6; k++) { cam.position.copy(c).addScaledVector(d, D); cam.lookAt(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); b = [9, 9, -9, -9]; for (const q of p) { const s = q.clone().project(cam); b = [Math.min(b[0], s.x), Math.min(b[1], s.y), Math.max(b[2], s.x), Math.max(b[3], s.y)]; } D *= Math.max((b[2] - b[0]) / (2 - (48 + left * 2) / W), (b[3] - b[1]) / (2 * (1 - (top + foot) / Hh))); } cam.setViewOffset(W, Hh, (b[0] + b[2]) / 2 * W / 2 - left / 2, -(b[1] + b[3]) / 2 * Hh / 2 - (top - foot) / 2, W, Hh); cam.updateProjectionMatrix(); }
  let top = 0, foot = 0, left = 0;
  const put = (g, out) => { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) out[j * NX + i] = pick(g, i / (NX - 1), j / (NZ - 1)); };
  function set(g, now) { put(g, want); if (now) H.set(want); moving = true; }
  function before(g) { ghostTo = g ? 1 : 0; if (g) for (const [u, l] of lines) { const a = l.geometry.attributes.position; for (let j = 0; j < NZ; j++) a.setXYZ(j, (u - .5) * WIDE, pick(g, u, j / (NZ - 1)) * TALL + .03, (j / (NZ - 1) - .5) * LONG); a.needsUpdate = true; } moving = true; }
  function draw(dt, live) {
    t += dt; let diff = 0; const k = live || calm ? 1 : 1 - Math.exp(-dt * 6.5); for (let i = 0; i < H.length; i++) { const d = want[i] - H[i]; H[i] += d * k; diff = Math.max(diff, Math.abs(d)); }
    lineM.opacity += (ghostTo * .8 - lineM.opacity) * (calm ? 1 : Math.min(1, dt * 5)); ghost.visible = lineM.opacity > .01;
    if (moving || live) { const p = pos; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = clamp(i - E, 0, NX - 1), b = clamp(j - E, 0, NZ - 1), ox = i - E - a, oz = j - E - b, o = Math.hypot(ox, oz), q = (j * nx + i) * 3, h = H[b * NX + a], f = fold[j * nx + i], hang = Math.min(.5, o * .055), flare = o ? .045 + .01 * o + f * .035 * Math.min(1, o / 4) : 0;
        p[q] = (a / (NX - 1) - .5) * WIDE + Math.sign(ox) * (Math.abs(ox) / (o || 1)) * flare; p[q + 2] = (b / (NZ - 1) - .5) * LONG + Math.sign(oz) * (Math.abs(oz) / (o || 1)) * flare; p[q + 1] = Math.max(h, 0) * TALL + f * (.034 + .05 * Math.sqrt(h)) - hang; }
      geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); moving = diff > .0015; }
    r.render(scene, cam);
  }
  const spot = (u, v, y = -.05) => { const p = new T.Vector3((u - .5) * WIDE, y, (v - .5) * LONG).project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * Hh]; };
  return { set, before, draw, spot, size(w, h, a, b, c = 0) { left = c; W = w; Hh = h; top = a; foot = b; r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setSize(w, h, false); aim(); moving = true; }, get busy() { return moving || Math.abs(lineM.opacity - ghostTo * .8) > .01; } };
}
