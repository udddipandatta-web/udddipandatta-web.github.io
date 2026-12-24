import * as T from './lib/three.min.js';
import { windowsOf, lit } from './sun.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
const col = c => new T.Color(c);
export const SIZE = { bed: { w: 1.56, d: 2.0, h: .55 }, sofa: { w: 1.9, d: .86, h: .45 }, desk: { w: 1.3, d: 1.05, h: .74 }, plant: { w: .5, d: .5, h: .8 }, rug: { w: 1.9, d: 1.9, h: .02 } };

export async function Scene(canvas, calm) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NeutralToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 200);
  const hemi = new T.HemisphereLight('#cfeaff', '#7fb2d6', 1), key = new T.DirectionalLight('#fff', 0), bounce = new T.PointLight('#ffe9a8', 0, 7, 1.6), fill = new T.DirectionalLight('#dff0ff', .4);
  fill.position.set(3, 5, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .018; key.shadow.radius = 2.2;
  scene.add(hemi, key, key.target, bounce, fill);
  const shell = new T.Group(), beams = new T.Group(), things = new T.Group(); scene.add(shell, beams, things);
  const gltf = await new T.GLTFLoader().parseAsync(Uint8Array.from(atob((await import('./models.js')).default), c => c.charCodeAt(0)).buffer, ''), M = {};
  for (const o of [...gltf.scene.children]) { o.traverse(c => { if (c.isMesh) { c.castShadow = c.receiveShadow = true; c.material.side = T.DoubleSide; c.material.shadowSide = T.DoubleSide; } }); M[o.name] = o; }
  const fur = new T.MeshPhysicalMaterial({ color: '#0d1016', roughness: .55, sheen: 1, sheenRoughness: .4, sheenColor: new T.Color('#33507c') });
  for (const n of ['cat_curl', 'cat_sit', 'cat_body', 'cat_leg', 'cat_tail']) M[n].traverse(c => { if (c.isMesh) c.material = fur; });

  /* room shell */
  const wallM = new T.MeshStandardMaterial({ color: '#eef1f2', roughness: .95 }), floorA = col('#e6e9ea'), floorB = col('#c3cbd1');
  const white = new T.MeshStandardMaterial({ color: '#f6fbff', roughness: .5 }), hid = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide });
  const edge = new T.MeshStandardMaterial({ color: '#f6fbff', roughness: .8 }), far = new T.MeshBasicMaterial({ color: '#4a9fdc' });
  const shaded = new T.CanvasTexture(ao()); shaded.colorSpace = T.NoColorSpace;
  function ao() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
    for (const [x0, y0, x1, y1] of [[0, 0, 0, 60], [0, 0, 60, 0]]) { const l = g.createLinearGradient(x0, y0, x1, y1); l.addColorStop(0, 'rgba(60,90,130,.42)'); l.addColorStop(.4, 'rgba(60,90,130,.14)'); l.addColorStop(1, 'rgba(60,90,130,0)'); g.fillStyle = l; g.fillRect(0, 0, 256, 256); } return c; }
  let room, wins;
  const box = (x0, y0, z0, x1, y1, z1, m, cast = true, recv = true) => { if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3 || z1 - z0 < 1e-3) return; const b = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.castShadow = cast; b.receiveShadow = recv; shell.add(b); return b; };
  function wall(side, win, vis) { // builds a wall around its window
    const t = .14, L = side === 'back' ? room.w : room.d, m = vis ? wallM : hid, H = room.h;
    const put = (a, y0, b, y1) => side === 'back' ? box(a, y0, -t, b, y1, 0, m, true, vis) : side === 'left' ? box(-t, y0, a, 0, y1, b, m, true, vis) : box(room.w, y0, a, room.w + t, y1, b, m, true, vis);
    const e = side === 'back' ? t : 0;
    if (!win) return put(-e, 0, L + e, H);
    const a = win.c - win.w / 2, b = win.c + win.w / 2; put(-e, 0, a, H); put(b, 0, L + e, H); put(a - 1e-3, 0, b + 1e-3, win.y0); put(a - 1e-3, win.y1, b + 1e-3, H);
    { const k = (x0, y0, x1, y1) => side === 'back' ? box(x0, y0, -t + .02, x1, y1, -.05, hid, true, false) : side === 'left' ? box(-t + .02, y0, x0, -.05, y1, x1, hid, true, false) : 0; k(-e, 0, a, H + .05); k(b, 0, L + e, H + .05); k(a - .1, -.1, b + .1, win.y0); k(a - .1, win.y1, b + .1, H + .05); }
    const f = .05, bar = (a, y0, b, y1, o = 0) => side === 'back' ? box(a, y0, -.09 - o, b, y1, -.04 + o, white, true, vis) : side === 'left' ? box(-.09 - o, y0, a, -.04 + o, y1, b, white, true, vis) : box(room.w + .04 - o, y0, a, room.w + .09 + o, y1, b, white, true, vis);
    bar(a, win.y0, a + f, win.y1); bar(b - f, win.y0, b, win.y1); bar(a, win.y0, b, win.y0 + f); bar(a, win.y1 - f, b, win.y1);
    const n = Math.max(1, Math.round(win.w / .8)); for (let i = 1; i < n; i++) { const x = a + (b - a) * i / n; bar(x - .025, win.y0, x + .025, win.y1); }
    if (vis && win.y0 > .15) { if (side === 'back') box(a - .08, win.y0 - .04, -.06, b + .08, win.y0, .1, white); else box(-.06, win.y0 - .04, a - .08, .1, win.y0, b + .08, white); }
  }
  function build(rm) {
    room = rm; wins = windowsOf(rm); shell.traverse(o => o.geometry?.dispose()); shell.clear();
    const { w, d, h } = rm, g = new T.PlaneGeometry(w, d, 1, 1).rotateX(-Math.PI / 2);
    const n = 64, nx = Math.max(2, Math.round(w / .5)), nz = Math.max(2, Math.round(d / .5)), c = document.createElement('canvas'); c.width = nx * n; c.height = nz * n; const x = c.getContext('2d');
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { x.fillStyle = '#' + ((i + j) % 2 ? floorA : floorB).getHexString(); x.fillRect(i * n, j * n, n, n); }
    x.globalCompositeOperation = 'multiply'; x.drawImage(ao(), 0, 0, c.width, c.height);
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
    const fl = new T.Mesh(g, new T.MeshStandardMaterial({ map: tx, roughness: .55 })); fl.position.set(w / 2, 0, d / 2); fl.receiveShadow = true; shell.add(fl);
    box(-.14, -.16, -.14, w + .14, -.002, d + .14, edge, true, true);
    if (!wins.some(q => q.side === 'left')) box(-.3, -.12, -.3, -.05, h + .05, d + .3, hid, true, false);
    wall('back', wins[0], true); wall('left', wins.find(q => q.side === 'left'), true); wall('right', wins.find(q => q.side === 'right'), false);
    box(-.14, 0, d, w + .14, h, d + .14, hid, true, false); box(-.14, h, -.14, w + .14, h + .1, d + .14, hid, true, false);
    box(-.14, h, -.14, w + .14, h + .03, 0, edge, true, false); box(-.14, h, 0, 0, h + .03, d, edge, true, false);
    if (rm.shade > 0) { const y = wins[0].y1 + .1; box(-.14, y, -.14 - rm.shade, w + .14, y + .1, -.14, edge); }
    if (rm.block.on) { const H = Math.max(.5, rm.block.up * 3), z = -rm.block.far; box(w / 2 - 14, -20, z - 4, w / 2 + 14, H, z, far, true, false); }
    key.target.position.set(w / 2, h * .3, d / 2);
    const R = Math.hypot(w, d, h) / 2 + .6, s = key.shadow.camera; s.left = s.bottom = -R; s.right = s.top = R; s.near = 1; s.far = 170; s.updateProjectionMatrix();
    aim();
  }

  /* camera */
  let yaw = .62, yawTo = .62, W = 1, H = 1, topPad = 0; const pitch = .62;
  function aim() {
    if (!room) return; const c = V(room.w / 2, room.h * .36, room.d / 2), dir = V(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    cam.aspect = W / H; cam.clearViewOffset(); let D = 12; const p = [];
    for (const x of [-.14, room.w + .14]) for (const y of [-.16, room.h]) for (const z of [-.14, room.d + .14]) if (!(y > 0 && x > 0 && z > 0)) p.push(V(x, y, z));
    let b; for (let k = 0; k < 7; k++) {
      cam.position.copy(c).addScaledVector(dir, D); cam.lookAt(c); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); b = [9, 9, -9, -9];
      for (const q of p) { const s = q.clone().project(cam); b = [Math.min(b[0], s.x), Math.min(b[1], s.y), Math.max(b[2], s.x), Math.max(b[3], s.y)]; }
      const pad = W < 700 ? 14 : 60, need = Math.max((b[2] - b[0]) / (2 - 4 * pad / W), (b[3] - b[1]) / (2 * (1 - (topPad + 22) / H))); D *= need;
    }
    const cx = (b[0] + b[2]) / 2 * W / 2, cy = -(b[1] + b[3]) / 2 * H / 2; // px offset of the room's middle
    cam.setViewOffset(W, H, cx, cy - (topPad - 10) / 2, W, H); cam.updateProjectionMatrix();
  }
  function size(w, h, top) { W = w; H = h; topPad = top; r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.setSize(w, h, false); aim(); }

  /* light shafts */
  const beamM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { a: { value: 0 }, c: { value: col('#fff2b0') } },
    vertexShader: 'attribute float k; varying float v; void main(){ v = k; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float a; uniform vec3 c; varying float v; void main(){ gl_FragColor = vec4(c, a*mix(1.,.18,v)); }' });
  function shafts(s, power) {
    beams.traverse(o => o.geometry?.dispose()); beams.clear(); beamM.uniforms.a.value = power; if (power < .004) return;
    for (const w of wins) {
      const back = w.side === 'back', out = back ? -s[2] : w.side === 'left' ? -s[0] : s[0]; if (out < .03) continue;
      const n = Math.max(1, Math.round(w.w / .8));
      for (let i = 0; i < n; i++) {
        const a = w.c - w.w / 2 + w.w * i / n + .04, b = w.c - w.w / 2 + w.w * (i + 1) / n - .04;
        const at = (u, y) => back ? [u, y, 0] : w.side === 'left' ? [0, y, u] : [room.w, y, u], cs = [at(a, w.y0 + .05), at(b, w.y0 + .05), at(b, w.y1 - .05), at(a, w.y1 - .05)];
        if (!cs.some(c => lit(room, wins, [c[0] - s[0] * .02, c[1] - s[1] * .02, c[2] - s[2] * .02], s))) continue;
        const pos = [], k = [], end = cs.map(c => { let t = c[1] / s[1]; if (s[2] < 0) t = Math.min(t, (room.d - c[2]) / -s[2]); if (s[0] > 0) t = Math.min(t, c[0] / s[0]); if (s[0] < 0) t = Math.min(t, (room.w - c[0]) / -s[0]); return c.map((v, j) => v - s[j] * t); });
        for (let j = 0; j < 4; j++) { const q = (j + 1) % 4; for (const [p, v] of [[cs[j], 0], [cs[q], 0], [end[q], 1], [cs[j], 0], [end[q], 1], [end[j], 1]]) { pos.push(...p); k.push(v); } }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('k', new T.Float32BufferAttribute(k, 1)); beams.add(new T.Mesh(g, beamM));
      }
    }
  }

  /* furniture */
  const items = {};
  function furniture(list) {
    for (const id in items) if (!list[id]) { things.remove(items[id]); delete items[id]; }
    for (const id in list) { const o = items[id] ??= (() => { const g = M[id].clone(); g.userData.id = id; things.add(g); g.position.set(list[id].x, 0, list[id].z); g.rotation.y = -list[id].r * Math.PI / 2; g.scale.setScalar(calm ? 1 : .01); return g; })(); o.userData.to = list[id]; }
  }
  const ring = new T.Mesh(new T.RingGeometry(.97, 1, 72).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#101a33', transparent: true })); ring.visible = false; scene.add(ring);

  /* the cat */
  const cat = new T.Group(), K = 1.5, curl = new T.Group(), sit = new T.Group(), walk = new T.Group(), legs = []; cat.scale.setScalar(K); scene.add(cat);
  curl.add(M.cat_curl, M.cat_curl_face); sit.add(M.cat_sit, M.cat_sit_face); walk.add(M.cat_body, M.cat_body_face);
  for (const [x, z, ph] of [[-.045, -.14, 0], [.045, -.14, Math.PI], [-.05, .15, Math.PI], [.05, .15, 0]]) { const l = M.cat_leg.clone(); l.position.set(x, .235, z); l.userData.ph = ph; legs.push(l); walk.add(l); }
  M.cat_tail.position.set(0, .28, -.21); walk.add(M.cat_tail); cat.add(curl, sit, walk);
  const C = { pos: V(1, 0, 1), y: 0, to: V(1, 0, 1), face: 0, pose: 'curl', want: 'curl', step: 0, t: 0, look: 0 };
  function catGoal(x, y, z, pose, face) { C.to.set(x, y, z); C.want = pose; if (face !== undefined) C.look = face; }
  const show = p => { curl.visible = p === 'curl'; sit.visible = p === 'sit'; walk.visible = p === 'walk'; if (C.pose !== p) { C.pose = p; C.t = 0; } };
  function moveCat(dt, hurry) {
    const d = V(C.to.x - C.pos.x, 0, C.to.z - C.pos.z), L = d.length(); C.t += dt;
    if (calm) { C.pos.copy(C.to); C.y = C.to.y; C.face = C.look; show(C.want); }
    else if (L > (C.pose === 'walk' ? .05 : .32) || (C.pose === 'walk' && Math.abs(C.y - C.to.y) > .05)) {
      show('walk'); const v = Math.min(L / dt, (.55 + L * .5) * (hurry ? 2.6 : 1)); if (L > .001) { C.pos.addScaledVector(d, Math.min(1, v * dt / L)); const a = Math.atan2(d.x, d.z); C.face += Math.atan2(Math.sin(a - C.face), Math.cos(a - C.face)) * Math.min(1, dt * 9); }
      C.step += v * dt * 13; for (const l of legs) l.rotation.x = Math.sin(C.step + l.userData.ph) * .5; M.cat_tail.rotation.z = Math.sin(C.step * .35) * .25; walk.position.y = Math.abs(Math.sin(C.step)) * .008;
      C.y += (C.to.y - C.y) * Math.min(1, dt * (L < .5 ? 9 : 5));
    } else { show(C.want); C.y += (C.to.y - C.y) * Math.min(1, dt * 9); C.face += Math.atan2(Math.sin(C.look - C.face), Math.cos(C.look - C.face)) * Math.min(1, dt * 5); }
    const s = Math.min(1, C.t / .28), pop = calm ? 1 : 1 - .14 * (1 - s) ** 2 * Math.cos(s * 6), br = C.pose === 'curl' ? 1 + .022 * Math.sin(performance.now() / 900) : 1;
    cat.scale.set(K * (2 - pop), K * pop * (calm ? 1 : br), K * (2 - pop)); cat.position.set(C.pos.x, C.y, C.pos.z); cat.rotation.y = C.face;
  }

  /* picking */
  const ray = new T.Raycaster(), plane = new T.Plane(V(0, 1, 0), 0), nd = (x, y) => new T.Vector2(x / W * 2 - 1, 1 - y / H * 2);
  const hit = (x, y) => { ray.setFromCamera(nd(x, y), cam); const c = ray.intersectObject(cat, true); if (c.some(i => i.object.parent.parent?.visible !== false)) { const f = ray.intersectObjects(things.children, true)[0]; if (!f || c[0].distance < f.distance) return 'cat'; } let o = ray.intersectObjects(things.children, true)[0]?.object; while (o && !o.userData.id) o = o.parent; return o?.userData.id || null; };
  const floorAt = (x, y) => { ray.setFromCamera(nd(x, y), cam); const p = V(0, 0, 0); return ray.ray.intersectPlane(plane, p) ? p : null; };
  const screen = (x, y, z) => { const p = V(x, y, z).project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; };

  let warm = 0;
  function draw(dt, { s, alt, patch, sel, sky }) {
    if (Math.abs(yawTo - yaw) > .0005) { yaw += (yawTo - yaw) * (calm ? 1 : Math.min(1, dt * 7)); aim(); }
    const day = T.MathUtils.smoothstep(alt, -7, 14), up = T.MathUtils.smoothstep(alt, .2, 9), low = 1 - T.MathUtils.smoothstep(alt, 3, 30);
    key.position.copy(key.target.position).addScaledVector(V(...s), 90); key.visible = alt > .1; key.intensity = 5 * up;
    key.color.set('#ffe27a').lerp(col('#ffc93d'), low); beamM.uniforms.c.value.copy(key.color);
    hemi.color.set('#5674c8').lerp(col('#a3d0f8'), day); hemi.groundColor.set('#2c4690').lerp(col('#7fb4e6'), day); hemi.intensity = 1.7 + .8 * day; fill.intensity = .5 + .2 * day; fill.color.set('#2a4796').lerp(col('#a8d6fb'), day);
    warm += ((patch ? Math.min(1, patch.area / 2.5) * up : 0) - warm) * Math.min(1, dt * 6); bounce.intensity = warm * 2.6; if (patch) bounce.position.lerp(V(patch.x, .8, patch.z), Math.min(1, dt * 8));
    far.color.set(sky).multiplyScalar(.86);
    for (const id in items) { const o = items[id], t = o.userData.to, k = calm ? 1 : Math.min(1, dt * 16); o.position.x += (t.x - o.position.x) * k; o.position.z += (t.z - o.position.z) * k; const a = -t.r * Math.PI / 2; o.rotation.y += (a - o.rotation.y) * k; const lift = sel?.id === id && sel.drag ? .07 : 0; o.position.y += (lift - o.position.y) * k; o.scale.setScalar(o.scale.x + (1 - o.scale.x) * (calm ? 1 : Math.min(1, dt * 11))); }
    ring.visible = !!(sel && items[sel.id]); if (ring.visible) { const z = SIZE[sel.id]; ring.position.set(items[sel.id].position.x, .012, items[sel.id].position.z); ring.scale.setScalar(sel.id === 'rug' ? 1.02 : Math.hypot(z.w, z.d) / 2 + .06); }
    r.toneMappingExposure = .98; r.render(scene, cam);
  }
  return { scene, cam, build, size, furniture, shafts, draw, hit, floorAt, screen, moveCat, catGoal, C, turn: d => { yawTo = Math.max(.12, Math.min(1.2, yawTo + d)); }, get yaw() { return yaw; } };
}
