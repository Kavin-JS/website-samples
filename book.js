// Booking shared by both samples. The page defines `hours`, `say`, `today` helpers and a form#f with #slots and #msg.
(() => {
  const ist = (opts, d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", ...opts }).format(d);
  const mins = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const clock = n => String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
  // Half-hour starts inside each session; `after` drops times already gone today
  const slots = (sessions, after = -1) => sessions.flatMap(([a, b]) => {
    const out = [];
    for (let n = mins(a); n + 30 <= mins(b); n += 30) if (n > after) out.push(clock(n));
    return out;
  });
  console.assert(slots([["09:00", "10:00"]]).join() === "09:00,09:30" && slots([["09:00", "10:00"]], 540).join() === "09:30", "slots() is wrong");

  const f = document.getElementById("f"), box = document.getElementById("slots"), msg = document.getElementById("msg");
  const todayDate = ist({});
  f.day.min = todayDate;
  const dayName = () => new Date(f.day.value + "T00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  const text = () => `Hi, I'm ${f.elements.name.value || "(your name)"}. I'd like to book: ${f.service.value} on ${f.day.value ? dayName() : "(day)"} at ${f.elements.slot?.value ? say(f.elements.slot.value) : "(time)"}.${f.dataset.note ? " " + f.dataset.note : ""}`;

  function drawSlots() {
    box.textContent = "";
    if (!f.day.value) return void (box.textContent = "Choose a day to see free times.");
    const week = new Date(f.day.value + "T00:00").toLocaleDateString("en-US", { weekday: "short" });
    const now = ist({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const list = f.day.value < todayDate ? [] : slots(hours[week], f.day.value === todayDate ? mins(now) : -1);
    if (!list.length) return void (box.textContent = "No times that day. Try another.");
    for (const t of list) {
      const label = document.createElement("label"), input = document.createElement("input"), span = document.createElement("span");
      Object.assign(input, { type: "radio", name: "slot", value: t, required: true });
      span.textContent = say(t);
      label.append(input, span);
      box.append(label);
    }
  }
  const preview = () => { msg.textContent = text(); };
  f.day.addEventListener("change", () => { drawSlots(); preview(); });
  f.addEventListener("input", preview);
  f.addEventListener("change", preview);
  f.onsubmit = ev => {
    ev.preventDefault();
    if (!f.elements.slot?.value) return void box.scrollIntoView({ block: "center" });
    location.href = "https://wa.me/919360955435?text=" + encodeURIComponent(text());
  };
  // The floating phone button would cover the form's own send button
  new IntersectionObserver(([e]) => document.querySelector(".stick").toggleAttribute("inert", e.isIntersecting)).observe(f);
  window.refreshMsg = preview;
  drawSlots();
  preview();
})();
