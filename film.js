// The street film: scroll is the playhead, the camera plays one shot per scene
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { Reflector } from "three/addons/objects/Reflector.js";

const small = matchMedia("(max-width:820px)").matches;
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("sky"), antialias: true, powerPreference: "high-performance" });
const ratio = Math.min(devicePixelRatio, small ? 1.25 : 1.6);
renderer.setPixelRatio(ratio);
const scene = new THREE.Scene(); scene.background = new THREE.Color("#0a0a1c"); scene.fog = new THREE.Fog("#0a0a1c", 34, 120);
const cam = new THREE.PerspectiveCamera(42, 1, .1, 300);
const composer = new EffectComposer(renderer);
composer.setPixelRatio(ratio);
composer.addPass(new RenderPass(scene, cam));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), .65, .55, .72));
composer.addPass(new OutputPass());

const texture = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.paint = (...a) => { const g = c.getContext("2d"); g.clearRect(0, 0, w, h); draw(g, w, h, ...a); t.needsUpdate = true; }; return t; };
const glowTex = texture(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "#fff"); r.addColorStop(1, "#fff0"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }); glowTex.paint();
const additive = (color, opacity, map = glowTex) => new THREE.MeshBasicMaterial({ map, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const solid = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: .7, ...extra });
const mesh = (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
const box = (w, h, d, color, x, y, z, parent) => mesh(new THREE.BoxGeometry(w, h, d), solid(color), x, y, z, parent);
const plane = (w, h, mat, x, y, z, parent) => mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, parent);
const sprite = (color, scale, x, y, z, parent) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, depthWrite: false, blending: THREE.AdditiveBlending })); s.position.set(x, y, z); s.scale.setScalar(scale); parent.add(s); return s; };

// ---------- Shopfronts ----------
const signDraw = (g, w, h, text, colour) => {
  g.fillStyle = "#0d0e1c"; g.fillRect(0, 0, w, h); let size = 110; g.textAlign = "center"; g.textBaseline = "middle";
  do { g.font = `800 ${size}px Unbounded, sans-serif`; size -= 4; } while (g.measureText(text).width > w - 70 && size > 30);
  g.shadowColor = colour; g.shadowBlur = 34; g.fillStyle = colour; g.fillText(text, w / 2, h / 2); g.fillText(text, w / 2, h / 2);
  g.shadowBlur = 6; g.fillStyle = "#fff"; g.globalAlpha = .7; g.fillText(text, w / 2, h / 2); g.globalAlpha = 1;
  g.strokeStyle = colour; g.lineWidth = 6; g.shadowBlur = 20; g.strokeRect(14, 14, w - 28, h - 28);
};
const winDraw = (g, w, h, colour, icon) => {
  const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, "#b9ad92"); r.addColorStop(1, colour); g.fillStyle = r; g.fillRect(0, 0, w, h);
  g.fillStyle = "#0d0e1c"; g.fillRect(0, h * .78, w, h * .22); for (let i = 0; i < 4; i++) g.fillRect(40 + i * 120, h * .6 - (i % 2) * 30, 70, h * .2 + (i % 2) * 30);
  g.font = "150px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(icon, w / 2, h * .34);
};

// The floating objects over each roof, built from primitives
const gloss = color => solid(color, { roughness: .25, metalness: .35, emissive: color, emissiveIntensity: .22 });
function tooth() {
  const g = new THREE.Group(), m = gloss("#eafff8");
  const profile = [[0, 0], [.75, .05], [1.05, .45], [1.15, 1.15], [.95, 1.6], [.55, 1.72], [0, 1.45]].map(p => new THREE.Vector2(...p));
  mesh(new THREE.LatheGeometry(profile, 32), m, 0, 0, 0, g);
  for (const s of [-1, 1]) { const root = mesh(new THREE.ConeGeometry(.42, 1.5, 20), m, s * .45, -.55, 0, g); root.rotation.set(Math.PI, 0, s * .18); }
  return g;
}
function barbell() {
  const g = new THREE.Group();
  const rod = (r, h, x, mat) => { const c = mesh(new THREE.CylinderGeometry(r, r, h, 32), mat, x, 0, 0, g); c.rotation.z = Math.PI / 2; };
  rod(.11, 5.4, 0, solid("#cfd3e6", { metalness: .9, roughness: .25 }));
  for (const s of [-1, 1]) { rod(1.05, .32, s * 1.65, gloss("#e0202f")); rod(.85, .3, s * 2, gloss("#2257c4")); rod(.62, .28, s * 2.32, gloss("#ffd21f")); }
  return g;
}
function gem() {
  const g = new THREE.Group();
  mesh(new THREE.TorusKnotGeometry(.8, .24, 120, 16), gloss("#ff4d6d"), 0, 0, 0, g);
  return g;
}

const beams = [], toys = [];
function shop(x, name, colour, icon, toy) {
  const g = new THREE.Group(); g.position.x = x; scene.add(g);
  box(10, 8, 3, "#2a2c48", 0, 4, -1.5, g); box(10.6, .4, 3.6, "#454a75", 0, 8.1, -1.5, g); box(10.4, .3, 3.4, "#454a75", 0, 4.9, -1.5, g);
  for (const s of [-1, 1]) box(.5, 8, .5, "#3b3e63", s * 4.9, 4, .1, g);
  const sign = texture(1024, 200, signDraw), win = texture(512, 384, winDraw);
  plane(8.6, 1.7, new THREE.MeshBasicMaterial({ map: sign }), 0, 6.5, .37, g); box(9, 2, .3, "#1a1b30", 0, 6.5, .18, g);
  const winMat = new THREE.MeshBasicMaterial({ map: win }); plane(5.4, 4, winMat, -1.5, 2.4, .03, g);
  const doorMat = new THREE.MeshBasicMaterial({ color: colour }); doorMat.color.multiplyScalar(.6); plane(2.3, 4, doorMat, 3, 2, .03, g);
  for (const [w, h, px, py] of [[5.7, .18, -1.5, 4.45], [5.7, .18, -1.5, .35], [.18, 4.2, -4.25, 2.4], [.18, 4.2, -1.5, 2.4], [.18, 4.2, 1.25, 2.4]]) box(w, h, .2, "#0d0e1c", px, py, .12, g);
  sprite("#ffe9b0", .7, 2.2, 2.2, .3, g); box(2.8, .18, 1, "#555a8c", 3, .09, .5, g);
  const awning = [];
  for (let i = 0; i < 10; i++) { const s = box(.9, .12, 1.7, i % 2 ? "#f5f1e8" : colour, -4.05 + i * .9, 4.75, .85, g); s.rotation.x = .42; if (!(i % 2)) awning.push(s); }
  const light = new THREE.PointLight(colour, 60, 20); light.position.set(0, 4, 3.5); g.add(light);
  const halo = plane(18, 14, additive(colour, .16), 0, 5, -3.4, g);
  const pool = plane(12, 7, additive(colour, .4), 0, .06, 3.2, g); pool.rotation.x = -Math.PI / 2;

  const float = new THREE.Group(); float.position.set(0, 11.2, -1); g.add(float); float.add(toy); toys.push(float);
  const rings = [1.9, 2.5].map((r, i) => { const t = mesh(new THREE.TorusGeometry(r + (i ? .6 : .4), .035, 8, 90), new THREE.MeshBasicMaterial({ color: colour }), 0, .4, 0, float); t.rotation.x = 1.2 + i * .5; return t; });
  float.userData.rings = rings;
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 4.6, 8.2, -2); g.add(pivot);
    const cone = mesh(new THREE.ConeGeometry(2.4, 24, 24, 1, true), additive(colour, .045, null), 0, 12, 0, pivot); cone.rotation.x = Math.PI;
    beams.push({ pivot, side: s, phase: x * .3 + s, mat: cone.material });
  }

  g.userData = { power: 1, winMat, light, halo, pool, set(name, colour, icon, lit) {
    sign.paint(name, colour); win.paint(colour, icon);
    for (const m of [light, halo.material, pool.material, ...awning.map(a => a.material), ...rings.map(r => r.material)]) m.color.set(colour);
    doorMat.color.set(colour).multiplyScalar(.6);
    beams.filter(b => b.pivot.parent === g).forEach(b => b.mat.color.set(colour));
    this.power = lit ? 1 : .6;
  } };
  g.userData.set(name, colour, icon, true);
  return g;
}
const mineToy = gem();
const SAMPLES = [["PUNNAGAI DENTAL", "#2fd6ae", "🦷"], ["IRUMBU GYM", "#ffd21f", "🏋"]];
const X = [0, 22, 44];
const shops = [shop(X[0], ...SAMPLES[0], tooth()), shop(X[1], ...SAMPLES[1], barbell()), shop(X[2], "YOUR NAME HERE", "#ff4d6d", "🛍", mineToy)];

// Confetti bursts off the roof whenever the visitor edits their shop
const CONF = 260, conf = new Float32Array(CONF * 3).fill(-50), vel = new Float32Array(CONF * 3);
const confGeo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(conf, 3));
const confMat = new THREE.PointsMaterial({ size: .22, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
const confetti = new THREE.Points(confGeo, confMat); confetti.frustumCulled = false; scene.add(confetti);
let flick = 0, burst = 0, key = "";
function mine() {
  const s = window.shop;
  shops[2].userData.set((s.name || "Your name here").toUpperCase(), s.colour, s.icon, !!s.name);
  mineToy.children[0].material.color.set(s.colour); mineToy.children[0].material.emissive.set(s.colour);
  confMat.color.set(s.colour);
  const now = s.colour + s.icon + !!s.name;
  if (still || now === key) return;
  if (key) {
    burst = 2.4; flick = .4;
    for (let i = 0; i < CONF * 3; i += 3) {
      conf[i] = X[2] + Math.random() * 8 - 4; conf[i + 1] = 7.5; conf[i + 2] = 1;
      vel[i] = (Math.random() - .5) * 9; vel[i + 1] = Math.random() * 11 + 2; vel[i + 2] = Math.random() * 5;
    }
  }
  key = now;
}
addEventListener("shop", mine); mine();
document.fonts.load("800 100px Unbounded").then(() => { SAMPLES.forEach((s, i) => shops[i].userData.set(...s, true)); mine(); });

// ---------- City, street, weather, traffic ----------
const rand = (a, b) => a + Math.random() * (b - a);
const facade = texture(128, 256, g => {
  g.fillStyle = "#000"; g.fillRect(0, 0, 128, 256);
  for (let y = 10; y < 250; y += 18) for (let x = 10; x < 120; x += 20) if (Math.random() < .2) { g.fillStyle = ["#ffd59a", "#9fc2ff", "#ff9ab0"][Math.random() * 3 | 0]; g.fillRect(x, y, 9, 10); }
});
facade.paint();
const towers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), solid("#17183a", { emissive: "#ffffff", emissiveMap: facade, emissiveIntensity: .32 }), 150);
const spot = new THREE.Object3D();
for (let i = 0; i < 150; i++) {
  const front = i >= 120, h = front ? rand(3, 7) : rand(6, 26), w = rand(3, 7);
  // Back rows behind the shops; a few low blocks fill the ends of the street
  spot.position.set(front ? (i % 2 ? rand(-45, -12) : rand(56, 90)) : rand(-60, 104), h / 2, front ? rand(-8, -3) : rand(-48, -11));
  spot.scale.set(w, h, w); spot.updateMatrix(); towers.setMatrixAt(i, spot.matrix);
}
scene.add(towers);

if (!small) {
  const mirror = new Reflector(new THREE.PlaneGeometry(220, 44), { textureWidth: 768, textureHeight: 768, color: 0x777788 });
  mirror.rotation.x = -Math.PI / 2; mirror.position.set(22, -.02, 12); scene.add(mirror);
}
const road = plane(220, 44, solid("#101226", { roughness: .5, metalness: .4, transparent: !small, opacity: small ? 1 : .78 }), 22, 0, 12, scene); road.rotation.x = -Math.PI / 2;
for (let x = -40; x < 90; x += 4) { const d = plane(1.8, .18, new THREE.MeshBasicMaterial({ color: "#8a8fd0" }), x, .03, 9.5, scene); d.rotation.x = -Math.PI / 2; }
for (const x of [-11, 11, 33, 55]) { box(.18, 6.5, .18, "#3b3e63", x, 3.25, 3.8, scene); sprite("#ffcf7a", 2.8, x, 6.6, 3.8, scene); }

const cars = Array.from({ length: small ? 8 : 18 }, (_, i) => {
  const dir = i % 2 ? 1 : -1, g = new THREE.Group(), colour = dir > 0 ? "#ffe6b0" : "#ff3355";
  const tailPlane = plane(rand(5, 11), .16, additive(colour, .8), 0, 0, 0, g); tailPlane.rotation.x = -Math.PI / 2;
  sprite(colour, .9, dir * tailPlane.geometry.parameters.width / 2.4, 0, 0, g);
  g.position.set(rand(-40, 90), rand(.15, .5), dir > 0 ? rand(11, 13) : rand(14.5, 17)); scene.add(g);
  return { g, v: dir * rand(9, 22) };
});

const DROPS = small ? 500 : 1400, rain = new Float32Array(DROPS * 6);
for (let i = 0; i < DROPS * 6; i += 6) { const x = rand(-30, 75), y = rand(0, 26), z = rand(-8, 22); rain.set([x, y, z, x + .08, y + .7, z], i); }
const rainGeo = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(rain, 3));
const drops = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: "#8f9cff", transparent: true, opacity: .28 })); drops.frustumCulled = false; scene.add(drops);

const stars = new Float32Array(900 * 3);
for (let i = 0; i < stars.length; i += 3) stars.set([rand(-90, 130), rand(12, 70), rand(-90, -55)], i);
scene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(stars, 3)), new THREE.PointsMaterial({ color: "#aeb4ff", size: .22, fog: false })));
const moon = mesh(new THREE.SphereGeometry(3, 32, 32), new THREE.MeshBasicMaterial({ color: "#e9e6ff", fog: false }), -14, 36, -70, scene);
sprite("#8f86ff", 20, 0, 0, 0, moon);
scene.add(new THREE.HemisphereLight("#8a90ff", "#1a1020", .8));
const torch = new THREE.PointLight("#ffdca0", 30, 16); scene.add(torch);

// ---------- Shots ----------
const sections = [...document.querySelectorAll(".scene")], bars = document.getElementById("sub");
let W, H, narrow, keys = [];
function cut() {
  // Distance at which the 10-wide shopfront fits its share of the screen
  const half = Math.tan(cam.fov * Math.PI / 360), D = Math.max(narrow ? 11.5 / (2 * half * cam.aspect) : 11.5 / (2 * half * cam.aspect * .52), 20);
  // [progress through the scene, camera offset x, height, distance factor, look offset x, look height]
  const SHOTS = [
    [[0, 0, 5, 1.05, 0, 5], [.55, -9, 19, 1.5, -12, 3]],
    [[0, 16, 9, 1.15, 2, 4], [.3, 0, 5.2, 1.05, 0, 5], [.7, -3, 5, 1, 0, 5], [1, -11, 2, .72, 1, 5.5]],
    [[0, -15, 17, 1.25, 0, 3], [.3, 0, 5.2, 1.05, 0, 5], [.7, 3, 4.6, 1, 0, 5], [1, 11, 1.6, .75, -1, 6]],
    [[0, 0, 5.5, 1.1, 0, 5]],
  ];
  keys = sections.flatMap((s, i) => {
    const x = X[s.dataset.shop], span = Math.max(0, s.offsetHeight - H);
    return SHOTS[i].map(([p, dx, y, z, lx, ly]) => ({ at: s.offsetTop + p * span, pos: new THREE.Vector3(x + dx, y, D * z), look: new THREE.Vector3(x + lx, ly, 0) }));
  });
}
const wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3(), look = new THREE.Vector3(X[2], 5, 0);
function aim(y) {
  let i = 0; while (i < keys.length - 2 && y > keys[i + 1].at) i++;
  const a = keys[i], b = keys[i + 1];
  let t = Math.max(0, Math.min(1, (y - a.at) / (b.at - a.at || 1))); t = t * t * (3 - 2 * t);
  wantPos.lerpVectors(a.pos, b.pos, t); wantLook.lerpVectors(a.look, b.look, t);
  // Long moves between shops crane up and back so the street reads
  const lift = Math.sin(t * Math.PI) * Math.min(1, Math.abs(b.look.x - a.look.x) / 22);
  wantPos.y += lift * 7; wantPos.z += lift * 12;
}
function size() {
  W = innerWidth; H = innerHeight; narrow = W <= 820;
  renderer.setSize(W, H, false); composer.setSize(W, H); cam.aspect = W / H;
  // Push the shop to the side of the text: right on wide screens, up on phones
  cam.setViewOffset(W, H, narrow ? 0 : -W * .21, narrow ? H * .2 : 0, W, H); cam.updateProjectionMatrix(); cut();
}
addEventListener("resize", size); size();
new ResizeObserver(cut).observe(document.querySelector("main"));

const mouse = { x: 0, y: 0 }; addEventListener("pointermove", e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; });
cam.position.set(X[2] + 18, 24, 74); // opening shot: swoop in from above
if (still) { aim(scrollY); cam.position.copy(wantPos); }
let last = 0, time = 0, line = "";
renderer.setAnimationLoop(now => {
  if (document.hidden) return;
  const dt = Math.min((now - last) / 1000, .1); last = now; if (!still) time += dt;
  aim(scrollY);
  const k = still ? 1 : 1 - Math.exp(-dt * 3.6), px = still ? 0 : mouse.x, py = still ? 0 : mouse.y;
  wantPos.x += px * 2.4; wantPos.y -= py * 1.4;
  cam.position.lerp(wantPos, k); look.lerp(wantLook, k); cam.lookAt(look);
  torch.position.set(look.x + px * 8, 4.5 - py * 4, 4);

  const scenes = sections.filter(s => s.offsetTop < scrollY + H * .6), text = scenes.at(-1)?.dataset.line || "";
  if (text !== line) { line = text; bars.textContent = text; bars.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: still ? 0 : 600, easing: "ease-out" }); }

  flick = Math.max(0, flick - dt);
  shops.forEach((s, i) => { const u = s.userData, p = u.power * (i === 2 && flick > 0 && Math.random() < .4 ? .35 : 1); u.light.intensity = 60 * p; u.halo.material.opacity = .16 * p; u.pool.material.opacity = .4 * p; u.winMat.color.setScalar(.3 + .65 * p); });
  toys.forEach((f, i) => { f.position.y = 11.2 + Math.sin(time * 1.4 + i * 2) * .35; f.children[0].rotation.y = time * .9 + i; f.userData.rings.forEach((r, j) => r.rotation.z = time * (j ? -.7 : .5)); });
  for (const b of beams) b.pivot.rotation.z = b.side * .25 + Math.sin(time * .5 + b.phase) * .35;
  if (!still) {
    for (const c of cars) { c.g.position.x += c.v * dt; if (c.g.position.x > 95) c.g.position.x = -45; if (c.g.position.x < -45) c.g.position.x = 95; }
    for (let i = 0; i < DROPS * 6; i += 6) { let y = rain[i + 1] - dt * 22; if (y < 0) y += 26; rain[i + 1] = y; rain[i + 4] = y + .7; }
    rainGeo.attributes.position.needsUpdate = true;
  }
  if (burst > 0) {
    burst -= dt;
    for (let i = 0; i < CONF * 3; i += 3) { vel[i + 1] -= 9 * dt; for (let j = 0; j < 3; j++) conf[i + j] += vel[i + j] * dt; }
    if (burst <= 0) conf.fill(-50);
    confGeo.attributes.position.needsUpdate = true;
  }
  composer.render();
});
