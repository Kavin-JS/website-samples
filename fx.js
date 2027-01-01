// Shared by all three pages: cursor trail, ring cursor, magnetic buttons, 3D scroll-in
(() => {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const css = document.createElement("style");
  css.textContent = `main{overflow-x:clip}
#fx{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50}
#ring{position:fixed;left:0;top:0;width:38px;height:38px;margin:-19px;border:2px solid #fff;border-radius:50%;pointer-events:none;z-index:51;mix-blend-mode:difference;transition:width .2s,height .2s,margin .2s,background .2s;opacity:0}
#ring.big{width:76px;height:76px;margin:-38px;background:#fff}`;
  document.head.append(css);

  // Scroll-in: blocks swing up out of the page, tied to scroll so it plays both ways
  const blocks = [...document.querySelectorAll("h2, .cards li, .know li, .how li, .slip, #calc, .mouth, .clock")];
  const clamp = v => Math.max(0, Math.min(1, v));
  const swing = () => {
    for (const b of blocks) {
      // offsetTop, not the bounding box: the box moves with the transform and would jitter
      let top = -scrollY; for (let n = b; n; n = n.offsetParent) top += n.offsetTop;
      const p = clamp((innerHeight - top) / (innerHeight * .38)), q = (1 - p) ** 2;
      b.style.opacity = .1 + .9 * p;
      b.style.transform = q < .001 ? "" : `perspective(800px) translateY(${q * 90}px) rotateX(${q * -55}deg) scale(${1 - q * .15})`;
    }
  };
  addEventListener("scroll", swing, { passive: true }); addEventListener("resize", swing); swing();

  const canvas = Object.assign(document.createElement("canvas"), { id: "fx" }), g = canvas.getContext("2d");
  const ring = Object.assign(document.createElement("div"), { id: "ring" });
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas, ring);
  const size = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  addEventListener("resize", size); size();

  const fine = matchMedia("(pointer:fine)").matches, mouse = { x: -99, y: -99 }, tail = [], sparks = [];
  const colour = () => window.shop?.colour || getComputedStyle(document.documentElement).getPropertyValue("--trail").trim() || "#ffb627";
  const spark = (x, y, n, power) => { for (let i = 0; i < n && sparks.length < 240; i++) { const a = Math.random() * 7, v = Math.random() * power; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 }); } };
  addEventListener("pointerdown", e => spark(e.clientX, e.clientY, 34, 8));

  // Magnetic: the button reaches for the cursor before you touch it
  const MAGNET = ".btn, .chips span, nav a, .stick, .why button, form button";
  let pulled = [];
  addEventListener("pointermove", e => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (!tail.length) for (let i = 0; i < 28; i++) tail.push({ ...mouse });
    if (Math.random() < .6) spark(mouse.x, mouse.y, 1, 1.6);
    if (!fine) return;
    ring.style.opacity = 1;
    ring.classList.toggle("big", !!e.target.closest("a,button,label,input,select"));
    const next = [];
    for (const b of document.querySelectorAll(MAGNET)) {
      const r = b.getBoundingClientRect(), old = b._pull || [0, 0];
      const dx = mouse.x - (r.x + r.width / 2 - old[0]), dy = mouse.y - (r.y + r.height / 2 - old[1]);
      const reach = Math.max(0, 1 - Math.hypot(Math.max(0, Math.abs(dx) - r.width / 2), Math.max(0, Math.abs(dy) - r.height / 2)) / 90);
      if (!reach) continue;
      b._pull = [dx * .42 * reach, dy * .55 * reach];
      b.style.translate = `${b._pull[0]}px ${b._pull[1]}px`;
      next.push(b);
    }
    for (const b of pulled) if (!next.includes(b)) { b.style.translate = ""; b._pull = null; }
    pulled = next;
  }, { passive: true });

  (function draw() {
    requestAnimationFrame(draw);
    g.clearRect(0, 0, canvas.width, canvas.height);
    const c = colour();
    g.globalCompositeOperation = "source-over";
    g.lineCap = "round"; g.strokeStyle = g.fillStyle = g.shadowColor = c; g.shadowBlur = 14;
    // Each tail point chases the one in front, which gives the ribbon its whip
    let lead = mouse;
    for (let i = 0; i < tail.length; i++) {
      const p = tail[i];
      p.x += (lead.x - p.x) * .45; p.y += (lead.y - p.y) * .45;
      if (i && Math.hypot(p.x - lead.x, p.y - lead.y) > .6) {
        g.globalAlpha = 1 - i / tail.length; g.lineWidth = 11 * (1 - i / tail.length);
        g.beginPath(); g.moveTo(lead.x, lead.y); g.lineTo(p.x, p.y); g.stroke();
      }
      lead = p;
    }
    if (ring.style.opacity === "1") ring.style.transform = `translate(${mouse.x}px,${mouse.y}px)`;
    for (let i = sparks.length; i--;) {
      const s = sparks[i];
      s.x += s.vx; s.y += s.vy; s.vy += .08; s.life -= .025;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      g.globalAlpha = s.life; g.beginPath(); g.arc(s.x, s.y, 3 * s.life, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  })();
})();
