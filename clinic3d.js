// The clinic film: one tooth through a visit, then the whole smile
import * as THREE from "three";
import { stage, ease, rand, mesh, gloss, points } from "./stage.js";

// Point on the crown for a direction: a squared-off sphere with four cusps and a waist
function crown(d) {
  const sq = v => Math.sign(v) * Math.abs(v) ** .72;
  const x = sq(d.x) * 1.55, z = sq(d.z) * 1.3;
  let y = sq(d.y) * 1.2;
  if (d.y > 0) y += d.y ** 2 * (.42 * Math.abs(Math.sin(2 * Math.atan2(d.z, d.x))) - .24);
  const waist = y < 0 ? 1 + y * .2 : 1;
  return new THREE.Vector3(x * waist, y, z * waist);
}
const crownGeo = new THREE.SphereGeometry(1, 96, 72);
const at = crownGeo.attributes.position, v = new THREE.Vector3();
for (let i = 0; i < at.count; i++) { v.fromBufferAttribute(at, i); const q = crown(v.normalize()); at.setXYZ(i, q.x, q.y, q.z); }
crownGeo.computeVertexNormals();
const rootGeo = new THREE.ConeGeometry(.62, 2.3, 40, 24);
const ra = rootGeo.attributes.position;
for (let i = 0; i < ra.count; i++) { const t = (ra.getY(i) + 1.15) / 2.3; ra.setX(i, ra.getX(i) + t * t * .38); }
rootGeo.computeVertexNormals();

stage({
  background: "#062320", bloom: [.25, .4, .93],
  build(scene) {
    const enamel = gloss("#ded9c8", { envMapIntensity: .5, transparent: true, sheen: .4, sheenColor: "#bfe9ff" });
    const tooth = new THREE.Group(); scene.add(tooth);
    mesh(crownGeo, enamel, tooth, 0, .6, 0);
    for (const s of [-1, 1]) { const r = mesh(rootGeo, enamel, tooth, s * .68, -1.4, 0); r.rotation.set(Math.PI, s < 0 ? Math.PI : 0, 0); }

    // Nerves, seen when the enamel turns to glass
    const red = new THREE.MeshBasicMaterial({ color: "#ff4a5e", transparent: true });
    const nerve = new THREE.Group(); tooth.add(nerve);
    mesh(new THREE.SphereGeometry(.42, 32, 24), red, nerve, 0, .55, 0).scale.set(1.5, .9, 1);
    for (const s of [-1, 1]) mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, .55], [s * .55, .1], [s * .62, -1], [s * .9, -2.4]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 40, .09, 10), red, nerve);

    // Plaque that the cleaning scrubs off
    const dirt = new THREE.MeshStandardMaterial({ color: "#b98a2a", roughness: .9 });
    const plaque = Array.from({ length: 46 }, () => {
      const d = new THREE.Vector3(rand(-1, 1), rand(-.7, .5), rand(.25, 1)).normalize(), m = mesh(new THREE.SphereGeometry(rand(.08, .2), 12, 10), dirt, tooth);
      m.position.copy(crown(d)).add(new THREE.Vector3(0, .6, 0)); m.lookAt(d.clone().multiplyScalar(10)); m.userData.off = rand(0, 1); return m;
    });

    // Mouth mirror and probe
    const steel = gloss("#dfe6ea", { metalness: 1, roughness: .18 });
    const tool = head => {
      const g = new THREE.Group(); scene.add(g);
      mesh(new THREE.CylinderGeometry(.1, .14, 4.2, 20), steel, g, 0, -2.4, 0);
      mesh(new THREE.CylinderGeometry(.055, .055, .8, 12), steel, g, 0, .05, 0);
      head(g); return g;
    };
    const mirror = tool(g => { mesh(new THREE.TorusGeometry(.48, .07, 16, 48), steel, g, 0, .9, 0); mesh(new THREE.CircleGeometry(.48, 48), gloss("#aee6ff", { metalness: 1, roughness: .02, side: THREE.DoubleSide }), g, 0, .9, 0); });
    const probe = tool(g => { const c = new THREE.CatmullRomCurve3([[0, .4, 0], [0, .9, 0], [-.18, 1.2, 0], [-.45, 1.15, 0]].map(q => new THREE.Vector3(...q))); mesh(new THREE.TubeGeometry(c, 30, .045, 8), steel, g); });

    // Scanner ring for the check-up
    const ring = mesh(new THREE.TorusGeometry(2.5, .045, 12, 120), new THREE.MeshBasicMaterial({ color: "#5dffd0", transparent: true }), scene);
    ring.rotation.x = Math.PI / 2;

    const sparkle = points(420, .09, "#bff7ff", scene, () => { const q = new THREE.Vector3().randomDirection().multiplyScalar(rand(2.3, 4.6)); return [q.x, q.y, q.z]; });
    points(700, .05, "#2f8f7c", scene, () => [rand(-22, 22), rand(-14, 14), rand(-18, 4)]);
    const orbit = [3.4, 4.3].map((r, i) => { const m = mesh(new THREE.TorusGeometry(r, .02, 8, 160), new THREE.MeshBasicMaterial({ color: i ? "#ffb627" : "#2fd6ae" }), scene); m.rotation.x = 1.25 + i * .3; return m; });

    // The finished smile: two arches of teeth and gums
    const smile = new THREE.Group(); scene.add(smile);
    const gum = gloss("#d9647a", { roughness: .45 });
    for (const row of [1, -1]) {
      const curve = [];
      for (let i = 0; i < 14; i++) {
        const u = (i - 6.5) / 6.5, x = u * 3.9, z = -u * u * 2.2, y = row * .62 + u * u * 1.1;
        const t = mesh(crownGeo, enamel, smile, x, y, z), front = 1 - Math.abs(u);
        t.scale.set(.18, .36 + front * .12 * (row > 0 ? 1 : .5), .19); t.rotation.y = u * .9;
        curve.push(new THREE.Vector3(x, y + row * .62, z - .1));
      }
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve), 90, .34, 20), gum, smile);
    }

    const key = new THREE.DirectionalLight("#ffffff", 1.1); key.position.set(5, 6, 8); scene.add(key);
    const rim = new THREE.PointLight("#2fd6ae", 90, 30); rim.position.set(-6, 2, -3); scene.add(rim);
    const warm = new THREE.PointLight("#ffb627", 50, 30); warm.position.set(6, -3, 2); scene.add(warm);

    return {
      // hello, check-up, cleaning, root canal, smile
      shots: [[[0, .6, 12.5], [0, -.2, 0]], [[-5.5, 3.5, 9], [0, 0, 0]], [[1.8, 1.8, 10], [0, .4, 0]], [[3.2, -.4, 8.2], [0, -.4, 0]], [[0, .2, 12], [0, .4, 0]]],
      update(p, time) {
        const s = p * 4, gone = ease(s, 3.25, 3.8), xray = ease(s, 2.4, 3) * (1 - ease(s, 3.2, 3.5));
        tooth.rotation.y = s * 1.57 * (1 - ease(s, 1.5, 2) + ease(s, 2.2, 2.7)) + Math.sin(time * .5) * .25;
        tooth.position.y = Math.sin(time * 1.2) * .14;
        tooth.scale.setScalar(Math.max(.001, 1 - gone));
        enamel.opacity = 1 - xray * .74; enamel.depthWrite = xray < .05;
        nerve.visible = xray > .01; red.opacity = xray; red.color.set("#ff4a5e").multiplyScalar(1 + Math.max(0, Math.sin(time * 6)) * xray * 1.6);
        const dirty = ease(s, .45, 1) * (1 - ease(s, 2.3, 2.5)), clean = ease(s, 1.5, 2.15);
        for (const m of plaque) { m.scale.setScalar(Math.max(.001, dirty * (1 - ease(clean, m.userData.off * .8, m.userData.off * .8 + .2)))); m.scale.z *= .45; m.visible = dirty > .01; }
        const tools = ease(s, .35, .9) * (1 - ease(s, 2.2, 2.6));
        [mirror, probe].forEach((g, i) => {
          const side = i ? 1 : -1, sweep = Math.sin(time * 1.6 + i * 2);
          g.position.set(side * (9 - tools * 6 - clean * .3), -.4 + sweep * .45, 1.6 + Math.cos(time * 1.6 + i) * .3);
          g.rotation.set(0, i ? 0 : .4, side * (1.05 + sweep * .1)); g.visible = tools > .01;
        });
        const scan = ease(s, .5, .9) * (1 - ease(s, 1.35, 1.7));
        ring.visible = scan > .01; ring.material.opacity = scan; ring.position.y = Math.sin(time * 2.2) * 2.4;
        sparkle.material.opacity = .25 + .75 * Math.max(0, 1 - Math.abs(s - 2.05) * 1.4) + gone * .4;
        sparkle.material.size = .09 + .16 * Math.max(0, 1 - Math.abs(s - 2.05) * 1.6);
        sparkle.rotation.set(time * .11, time * .19, 0); sparkle.scale.setScalar(1 + gone * .6);
        orbit.forEach((o, i) => { o.rotation.z = time * (i ? -.25 : .35); o.scale.setScalar(1 + gone * .35); });
        smile.visible = gone > .01; smile.scale.setScalar(Math.max(.001, gone)); smile.rotation.y = (1 - gone) * -2.4 + Math.sin(time * .6) * .16; smile.position.y = .3 - (1 - gone) * 2;
      },
    };
  },
});
