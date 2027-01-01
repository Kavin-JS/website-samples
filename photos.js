// Scroll crossfades the photos; without JS or with reduced motion the first photo stands alone
(() => {
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  const root = document.getElementById("film"), photos = [...root.querySelectorAll("figure")], captions = [...root.querySelectorAll(".shot")];
  const meter = root.querySelector(".meter i"), frame = root.querySelector(".frame");
  const clamp = v => Math.max(0, Math.min(1, v));
  root.classList.add("on");
  const draw = () => {
    const r = root.getBoundingClientRect();
    root.style.setProperty("--below", Math.max(0, r.top) + "px"); // keeps captions on screen before the frame pins
    const n = photos.length - 1, p = clamp(-r.top / Math.max(1, r.height - frame.clientHeight)), s = p * n;
    photos.forEach((f, i) => {
      if (i) f.style.opacity = clamp((s - i + .65) / .3);
      f.firstElementChild.style.scale = 1.08 - .08 * clamp(s - i + 1);
    });
    captions.forEach((c, i) => { const on = i === Math.round(s); c.classList.toggle("on", on); c.inert = !on; });
    meter.style.scale = `${p} 1`;
  };
  addEventListener("scroll", draw, { passive: true }); addEventListener("resize", draw); draw();

  // A slight pull towards the cursor on the main buttons
  if (!matchMedia("(pointer:fine)").matches) return;
  for (const b of document.querySelectorAll(".btn")) {
    b.addEventListener("pointermove", e => { const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.x - r.width / 2) * .12}px ${(e.clientY - r.y - r.height / 2) * .2}px`; });
    b.addEventListener("pointerleave", () => b.style.translate = "");
  }
})();
