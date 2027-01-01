// The gym film: the lights come on, the bar is loaded plate by plate, then lifted
import * as THREE from "three";
import { stage, ease, rand, mesh, gloss, points } from "./stage.js";

stage({
  background: "#100e12", bloom: [.5, .45, .8],
  build(scene) {
    const chrome = gloss("#d7dae2", { metalness: 1, roughness: .2 }), black = gloss("#1b1a22", { roughness: .45 });
    const along = (r, len, mat, parent, x) => { const m = mesh(new THREE.CylinderGeometry(r, r, len, 40), mat, parent, x); m.rotation.z = Math.PI / 2; return m; };

    const bar = new THREE.Group(); scene.add(bar);
    along(.12, 10.4, chrome, bar, 0);
    for (const s of [-1, 1]) { along(.2, 2.6, chrome, bar, s * 3.9); along(.34, .16, chrome, bar, s * 2.55); }
    for (let x = -1.6; x <= 1.6; x += .16) along(.135, .05, black, bar, x); // knurling

    // A plate: rounded rim and a raised hub, turned from one profile
    const plateGeo = (r, t) => new THREE.LatheGeometry([[.22, -t], [.42, -t], [.5, -t * .45], [r * .78, -t * .45], [r * .86, -t], [r - .05, -t], [r, -t + .06], [r, t - .06], [r - .05, t], [r * .86, t], [r * .78, t * .45], [.5, t * .45], [.42, t], [.22, t], [.22, -t]].map(q => new THREE.Vector2(...q)), 72);
    const SPEC = [[2.1, .24, "#d3142f", 2.95], [2.1, .22, "#d3142f", 3.45], [1.65, .19, "#2257c4", 3.9], [1.3, .15, "#f5c800", 4.28], [.85, .12, "#f4f2ee", 4.58]];
    const plates = [];
    SPEC.forEach(([r, t, colour, x], k) => { for (const s of [-1, 1]) {
      const m = mesh(plateGeo(r, t), gloss(colour), bar); m.rotation.z = Math.PI / 2;
      mesh(new THREE.TorusGeometry(r * .62, .025, 10, 80), chrome, m, 0, t * .47 * s, 0).rotation.x = Math.PI / 2;
      // Loads in order, inner plates first
      plates.push({ m, x: x * s, s, from: .55 + k * .34, landed: false });
    } });

    // Loose iron floating around the platform
    const props = Array.from({ length: 12 }, (_, i) => {
      const g = new THREE.Group(); scene.add(g);
      if (i % 2) {
        mesh(new THREE.SphereGeometry(.62, 32, 24), black, g);
        mesh(new THREE.TorusGeometry(.4, .11, 16, 40), black, g, 0, .68, 0);
        mesh(new THREE.TorusGeometry(.625, .03, 8, 60), gloss("#f5c800"), g).rotation.x = Math.PI / 2;
      } else {
        along(.09, 1.4, chrome, g, 0);
        for (const s of [-1, 1]) { along(.45, .22, black, g, s * .62); along(.36, .2, black, g, s * .84); }
      }
      const a = i / 12 * Math.PI * 2; g.position.set(Math.cos(a) * rand(7, 11), rand(-1.5, 5), Math.sin(a) * rand(4, 7) - 3);
      g.userData = { y: g.position.y, k: rand(.4, 1.1) }; return g;
    });

    const floor = mesh(new THREE.CircleGeometry(28, 72), gloss("#17151c", { roughness: .75, metalness: .1, clearcoat: 0 }), scene, 0, -2.16, 0); floor.rotation.x = -Math.PI / 2;
    const grid = new THREE.GridHelper(56, 28, "#f5c800", "#f5c800"); grid.position.y = -2.14; grid.material.transparent = true; grid.material.opacity = .16; scene.add(grid);

    const beams = [-9, -3, 3, 9].map((x, i) => {
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? "#ffe08a" : "#ff5a4e", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const pivot = new THREE.Group(); pivot.position.set(x, 11, -6); scene.add(pivot);
      mesh(new THREE.ConeGeometry(2.6, 15, 32, 1, true), mat, pivot, 0, -7.5, 0);
      mesh(new THREE.SphereGeometry(.3, 16, 12), new THREE.MeshBasicMaterial({ color: "#fff3c4" }), pivot);
      return { pivot, mat, i };
    });

    const dust = points(900, .055, "#ffe7b0", scene, () => [rand(-14, 14), rand(-2, 9), rand(-10, 7)]);
    // Chalk thrown off each time a plate slams home
    const CHALK = 600, chalk = points(CHALK, .13, "#ffffff", scene, () => [0, -50, 0]), vel = new Float32Array(CHALK * 3);
    let next = 0;
    const slam = x => {
      const a = chalk.geometry.attributes.position.array;
      for (let n = 0; n < 50; n++) { const i = (next++ % CHALK) * 3, t = rand(0, 7), v = rand(1.5, 5); a.set([x, Math.sin(t) * .5, Math.cos(t) * .5], i); vel.set([rand(-1.5, 1.5), Math.sin(t) * v, Math.cos(t) * v], i); }
    };
    const shock = mesh(new THREE.RingGeometry(.96, 1, 96), new THREE.MeshBasicMaterial({ color: "#f5c800", transparent: true, side: THREE.DoubleSide }), scene, 0, -2.1, 0); shock.rotation.x = -Math.PI / 2;

    const key = new THREE.DirectionalLight("#fff4d6", 1.1); key.position.set(4, 9, 7); scene.add(key);
    const red = new THREE.PointLight("#c0102a", 120, 30); red.position.set(-9, 1, 2); scene.add(red);
    const sun = new THREE.PointLight("#f5c800", 120, 30); sun.position.set(9, 3, -2); scene.add(sun);

    let shake = 0;
    return {
      // lights on, trial day, monthly, quarterly, the lift
      shots: [[[-2, .5, 17], [0, .4, 0]], [[-11, 2, 7], [-1, 0, 0]], [[8.5, 1.4, 7.5], [2, 0, 0]], [[3, 6, 12.5], [0, -.3, 0]], [[0, -1.5, 13.5], [0, 2, 0]]],
      update(p, time, dt) {
        const s = p * 4, lift = ease(s, 3.25, 3.85);
        for (const q of plates) {
          const t = ease(s, q.from, q.from + .4);
          q.m.position.x = q.x + q.s * (1 - t) * 16; q.m.rotation.x = (1 - t) * 7; q.m.visible = t > .001;
          if (t > .97 && !q.landed) { slam(q.x); shake = .3; }
          q.landed = t > .97;
        }
        shake = Math.max(0, shake - dt);
        bar.position.set(Math.sin(time * 47) * shake * .14, lift * 3.6 + Math.sin(time * 39) * shake * .18, 0);
        bar.rotation.set(s * .5, Math.sin(time * .4) * .12 * (1 - lift), lift * Math.sin(time * 9) * .012);
        const a = chalk.geometry.attributes.position.array;
        for (let i = 0; i < CHALK * 3; i += 3) { if (a[i + 1] < -40) continue; vel[i + 1] -= 6 * dt; for (let j = 0; j < 3; j++) { vel[i + j] *= 1 - dt * 1.4; a[i + j] += vel[i + j] * dt; } if (a[i + 1] < -2.1) a[i + 1] = -50; }
        chalk.geometry.attributes.position.needsUpdate = true;
        shock.visible = lift > .02; const wave = (time * .8) % 1; shock.scale.setScalar(1 + wave * 13); shock.material.opacity = (1 - wave) * lift;
        const switched = ease(time, .3, 1.8) * (time < 1.4 && Math.random() < .3 ? .2 : 1);
        for (const b of beams) { b.mat.opacity = (.05 + lift * .06) * switched; b.pivot.rotation.z = Math.sin(time * .6 + b.i * 1.7) * .3; b.pivot.rotation.x = Math.cos(time * .45 + b.i) * .18; }
        props.forEach(g => { g.position.y = g.userData.y + Math.sin(time * g.userData.k + g.userData.y) * .4 + lift * 1.5; g.rotation.set(time * g.userData.k * .3, time * g.userData.k * .5 + s, 0); });
        dust.rotation.y = time * .02; dust.position.y = (time * .15) % 1;
      },
    };
  },
});
