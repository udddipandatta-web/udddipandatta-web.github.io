import * as T from './lib/three.min.js';
const V = (x, y, z) => new T.Vector3(x, y, z), cm = .01, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = k => k * k * (3 - 2 * k);
const NOM = { sofa: [2, .88, .82], mattress: [1.9, 1.5, .2], fridge: [.7, .72, 1.75], wardrobe: [1.2, .6, 1.95], table: [1.8, .9, .75], washer: [.6, .6, .85], box: [1, .6, .6] };
// how the thing is turned for each hold, as columns: where its long, up and front directions point
const basis = (a, b, c) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(...a), V(...b), V(...c)));
const HOLD = { feet: new T.Quaternion(), side: basis([1, 0, 0], [0, 0, 1], [0, -1, 0]), end: basis([0, -1, 0], [1, 0, 0], [0, 0, 1]) };

export async function Scene(canvas, calm) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(22, 1, .1, 100), hemi = new T.HemisphereLight('#f4fff8', '#2ea56b', 1.9), sun = new T.DirectionalLight('#fff6e6', 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .02; sun.shadow.radius = 3; scene.add(hemi, sun, sun.target);
  const gltf = await new T.GLTFLoader().parseAsync(Uint8Array.from(atob((await import('./models.js')).default), c => c.charCodeAt(0)).buffer, ''), M = {}; for (const o of [...gltf.scene.children]) { o.traverse(c => { if (c.isMesh) c.castShadow = c.receiveShadow = true; }); o.position.set(0, 0, 0); M[o.name] = o; }
  const mat = (c, x = {}) => new T.MeshStandardMaterial({ color: c, roughness: .9, ...x }), floorM = mat('#d3f2df'), roomM = mat('#c1ecd2'), wallM = mat('#f1fcf5'), leafM = mat('#0a5a3a'), frameM = mat('#0a5a3a'), cabM = mat('#8fd9b0');
  const shell = new T.Group(), thing = new T.Group(), turned = new T.Group(), hands = new T.Group(); thing.add(turned, hands); scene.add(shell, thing);
  const shape = (P, h, m, y = 0) => { const s = new T.Shape(P.map(([x, y]) => new T.Vector2(x * cm, y * cm))), g = new T.ExtrudeGeometry(s, { depth: h * cm, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const o = new T.Mesh(g, m); o.position.y = y * cm; o.castShadow = o.receiveShadow = true; shell.add(o); return o; };
  const rect = ([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]];

  let pl = null, box = null, item = null, size = [1, 1, 1], res = null, tall = 100, W = 1, H = 1, top = 0, foot = 0, yaw = .24, yawTo = .24;
  function build(place, p) {
    pl = place; tall = p.doorH + 8; shell.traverse(o => o.geometry?.dispose()); shell.clear(); pl.areas.forEach((a, i) => shape(rect(a), 6, a === pl.cab ? cabM : i === pl.areas.length - 1 ? roomM : floorM, -6));
    const dy = pl.door[1]; for (const w of pl.walls) { if (w === pl.leaf) { shape(w, p.doorH - 2, leafM, 1); continue; } const ys = w.map(q => q[1]), front = Math.max(...ys) <= Math.min(dy, 0) - 20 && p.way !== 'straight' && p.way !== 'lift' || Math.max(...ys) < -100, side = Math.min(...ys) < -20; shape(w, front ? 7 : side ? 40 : 62, wallM); }
    const [x, y, w] = pl.door, h = p.doorH, f = 5; shape([[x - f, y - 1], [x, y - 1], [x, y + 13], [x - f, y + 13]], h, frameM); shape([[x + w, y - 1], [x + w + f, y - 1], [x + w + f, y + 13], [x + w, y + 13]], h, frameM); shape([[x - f, y - 1], [x + w + f, y - 1], [x + w + f, y + 13], [x - f, y + 13]], f, frameM, h);
    box = pl.areas.reduce((b, a) => [Math.min(b[0], a[0]), Math.min(b[1], a[1]), Math.max(b[2], a[2]), Math.max(b[3], a[3])], [1e9, 1e9, -1e9, -1e9]);
    const c = V((box[0] + box[2]) / 2 * cm, 0, -(box[1] + box[3]) / 2 * cm), R = Math.hypot(box[2] - box[0], box[3] - box[1]) / 2 * cm + 1; sun.position.copy(c).add(V(-4.5, 9, 4)); sun.target.position.copy(c); const s = sun.shadow.camera; s.left = s.bottom = -R; s.right = s.top = R; s.near = 1; s.far = 26; s.updateProjectionMatrix(); aim();
  }
  function put(kind, t) {
    if (item?.name !== kind) { if (item) turned.remove(item.o); item = { name: kind, o: M[kind] }; turned.add(item.o); }
    size = [t.w * cm, t.h * cm, t.d * cm]; const n = NOM[kind]; item.o.scale.set(t.w * cm / n[0], t.h * cm / n[2], t.d * cm / n[1]); item.o.position.set(0, -t.h * cm / 2, 0);
  }
  const glove = right => { const g = new T.Group(); g.add(M.glove.clone(), M.cuff.clone()); g.scale.set(right ? 1.75 : -1.75, 1.75, 1.75); g.traverse(c => { if (c.isMesh) { c.material = c.material.clone(); c.material.side = T.DoubleSide; } }); return g; };
  const G = [glove(true), glove(false), glove(true), glove(false)]; hands.add(...G);

  function aim() {
    if (!box) return; const pitch = .92, c = V((box[0] + box[2]) / 2 * cm, 0, -(box[1] + box[3]) / 2 * cm), dir = V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)); cam.aspect = W / H; cam.clearViewOffset(); let D = 14, b; const p = []; for (const x of [box[0], box[2]]) for (const y of [box[1], box[3]]) p.push(V(x * cm, 0, -y * cm)); for (const x of [pl.room[0], pl.room[2]]) for (const y of [pl.room[1], pl.room[3]]) p.push(V(x * cm, pl.cab ? tall * cm : .62, -y * cm)); for (const x of [pl.door[0], pl.door[0] + pl.door[2]]) p.push(V(x * cm, tall * cm, -pl.door[1] * cm));
    for (let k = 0; k < 7; k++) { cam.position.copy(c).addScaledVector(dir, D); cam.lookAt(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); b = [9, 9, -9, -9]; for (const q of p) { const s = q.clone().project(cam); b = [Math.min(b[0], s.x), Math.min(b[1], s.y), Math.max(b[2], s.x), Math.max(b[3], s.y)]; } D *= Math.max((b[2] - b[0]) / (2 - 4 * 14 / W), (b[3] - b[1]) / (2 * (1 - (top + foot) / H))); }
    cam.setViewOffset(W, H, (b[0] + b[2]) / 2 * W / 2, -(b[1] + b[3]) / 2 * H / 2 - (top - foot) / 2, W, H); cam.updateProjectionMatrix();
  }
  const screen = (x, y, z = 0) => { const p = V(x * cm, z * cm, -y * cm).project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };

  // the lines that show the gaps
  const line = () => { const o = new T.Mesh(new T.CylinderGeometry(.011, .011, 1, 8).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: '#04281a', depthTest: false })); o.renderOrder = 5; scene.add(o); return o; }, L = [line(), line()];
  const q0 = new T.Quaternion(), q1 = new T.Quaternion(), up = V(0, 1, 0), dims = q => { const m = new T.Matrix4().makeRotationFromQuaternion(q).elements, e = i => Math.abs(m[i]) * size[0] / 2 + Math.abs(m[i + 4]) * size[1] / 2 + Math.abs(m[i + 8]) * size[2] / 2; return [e(0), e(1), e(2)]; };
  /* pose: how far from "standing normally" to the carrying hold (0 to 1) */
  function draw(dt, st) {
    if (Math.abs(yawTo - yaw) > .0005) { yaw += (yawTo - yaw) * (calm ? 1 : Math.min(1, dt * 8)); aim(); }
    const { at, hold, tip, home, lift, shake, near, hand } = st; q0.copy(HOLD[home]).slerp(HOLD[hold], ease(tip)); turned.quaternion.copy(q0); const e = dims(q0);
    thing.position.set(at[0] * cm + shake * .02, e[1] + lift * .1, -at[1] * cm); thing.rotation.y = at[2] * Math.PI / 180;
    hands.visible = hand > .02; if (hands.visible) { const f = dims(HOLD[hold]), byX = st.axis === 'x', L0 = byX ? f[0] : f[2], half = byX ? f[2] : f[0], sp = Math.min(half * .62, .34), out = (1 - ease(hand)) * .5, y = -f[1] + .13; G.forEach((g, i) => { const s = i < 2 ? 1 : -1, w = (i % 2 ? -1 : 1) * sp * s, d = L0 + .035 + out; if (byX) g.position.set(s * d, y, -w); else g.position.set(w, y, s * d); const b = calm ? 0 : Math.sin(performance.now() / 190 + i) * .004 * lift; g.position.y += b - out * .3; g.rotation.set(0, 0, 0); g.up = up; g.rotation.order = 'YXZ'; g.rotation.y = byX ? s * Math.PI / 2 : s > 0 ? 0 : Math.PI; g.rotation.z = Math.PI; g.scale.setScalar(1); g.scale.x = (i % 2 ? -1 : 1) * 1.75; g.scale.y = g.scale.z = 1.75; }); }
    L.forEach((o, i) => { const g = near?.[i]; o.visible = !!g && g[0] < 40 && g[0] > .15; if (o.visible) { const a = V(g[1][0] * cm, .64, -g[1][1] * cm), b = V(g[2][0] * cm, .64, -g[2][1] * cm); o.position.copy(a).add(b).multiplyScalar(.5); o.scale.set(1, 1, Math.max(.001, a.distanceTo(b))); o.lookAt(b); } });
    r.render(scene, cam);
  }
  /* little pictures of each thing for the buttons */
  function pictures(kinds, px) {
    const s2 = new T.Scene(), c2 = new T.PerspectiveCamera(20, 1, .1, 50), out = {}, rr = new T.WebGLRenderer({ antialias: true, alpha: true }); rr.setSize(px, px); rr.toneMapping = T.NeutralToneMapping; const k = new T.DirectionalLight('#fff', 2.6); k.position.set(-3, 6, 5); s2.add(new T.HemisphereLight('#fff', '#ffb3d1', 2.2), k);
    for (const n of kinds) { const o = M[n].clone(), [w, d, h] = NOM[n], R = Math.hypot(w, d, h) / 2; o.scale.setScalar(1); o.position.set(0, -h / 2, 0); if (n === 'mattress') { o.rotation.x = -1.2; o.position.set(0, .1, 0); } s2.add(o); c2.position.set(R * 2.4, R * 2.3, R * 4.6); c2.lookAt(0, 0, 0); rr.render(s2, c2); out[n] = rr.domElement.toDataURL(); s2.remove(o); } rr.dispose(); rr.forceContextLoss(); return out;
  }
  return { scene, cam, build, put, draw, screen, pictures, size(w, h, t, f) { W = w; H = h; top = t; foot = f; r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setSize(w, h, false); aim(); }, turn(d) { yawTo = clamp(yawTo + d, -.9, .9); }, get ready() { return !!box; } };
}
