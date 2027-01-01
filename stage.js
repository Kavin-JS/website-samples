// A pinned 3D film at the top of a sample site: scroll is the playhead
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export const clamp = v => Math.max(0, Math.min(1, v));
export const ease = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rand = (a, b) => a + Math.random() * (b - a);
export const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
export const gloss = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: .22, clearcoat: 1, clearcoatRoughness: .15, ...extra });
const dot = document.createElement("canvas"); dot.width = dot.height = 64;
const ink = dot.getContext("2d"); ink.fillStyle = "#fff"; ink.beginPath(); ink.arc(32, 32, 30, 0, 7); ink.fill();
const round = new THREE.CanvasTexture(dot);
export const points = (count, size, color, parent, spread) => {
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i += 3) data.set(spread(), i);
  const p = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(data, 3)),
    new THREE.PointsMaterial({ color, size, map: round, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  p.frustumCulled = false; parent.add(p); return p;
};

// build(scene) returns { shots: [[cameraPosition, lookAt], ...one per caption], update(progress, time, dt) }
export function stage({ background, bloom, build }) {
  const root = document.getElementById("film"), canvas = root.querySelector("canvas");
  const captions = [...root.querySelectorAll(".shot")], meter = root.querySelector(".meter i");
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches, small = matchMedia("(max-width:820px)").matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { return; } // no WebGL: the film stays hidden
  root.classList.add("on");
  const ratio = Math.min(devicePixelRatio, small ? 1.25 : 1.6);
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background); scene.fog = new THREE.Fog(background, 22, 55);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  const cam = new THREE.PerspectiveCamera(40, 1, .1, 120);
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(ratio);
  composer.addPass(new RenderPass(scene, cam));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), ...bloom));
  composer.addPass(new OutputPass());
  const { shots, update } = build(scene);

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); composer.setSize(w, h); cam.aspect = w / h;
    // Keep the object clear of the captions: right of them on wide screens, above them on phones
    cam.setViewOffset(w, h, w > 820 ? -w * .18 : 0, w > 820 ? 0 : h * .17, w, h); cam.updateProjectionMatrix();
  }
  addEventListener("resize", size); size();

  const mouse = { x: 0, y: 0 };
  addEventListener("pointermove", e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  let p = 0, time = 0, last = 0, on = -1;
  renderer.setAnimationLoop(now => {
    const r = root.getBoundingClientRect();
    if (document.hidden || r.bottom < 0 || r.top > innerHeight) return;
    const dt = Math.min((now - last) / 1000, .1); last = now; if (!still) time += dt;
    root.style.setProperty("--below", Math.max(0, r.top) + "px"); // keeps captions on screen before the film pins
    const want = still ? 0 : clamp(-r.top / Math.max(1, r.height - canvas.clientHeight));
    p += (want - p) * (1 - Math.exp(-dt * 6));
    const n = shots.length - 1, i = Math.min(n - 1, Math.floor(p * n)), t = ease(p * n - i, 0, 1);
    pos.set(...shots[i][0]).lerp(a.set(...shots[i + 1][0]), t);
    look.set(...shots[i][1]).lerp(b.set(...shots[i + 1][1]), t);
    // Narrow screens need the camera further back to fit the same object
    pos.sub(look).multiplyScalar(Math.max(1, 1.05 / cam.aspect)).add(look);
    if (!still) { pos.x += mouse.x * 1.1; pos.y -= mouse.y * .7; }
    cam.position.copy(pos); cam.lookAt(look);
    update(p, time, dt);
    const shot = Math.round(p * n);
    if (shot !== on) { on = shot; captions.forEach((c, k) => { c.classList.toggle("on", k === shot); c.inert = k !== shot; }); }
    meter.style.scale = `${p} 1`;
    composer.render();
  });
}
