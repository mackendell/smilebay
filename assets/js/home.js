// Home page: the clinic map and the dentist row

// Clinic map: pick a pin, or measure which clinic is nearest
const near = document.querySelector("[data-near]");
if (near) {
  const pins = [...near.querySelectorAll(".pins button")],
    cards = [...near.querySelectorAll(".cards article")],
    found = near.querySelector(".found");
  const pick = (i) => {
    pins.forEach((p, n) => p.setAttribute("aria-expanded", n === i));
    cards.forEach((c, n) => c.classList.toggle("on", n === i));
  };
  pins.forEach((p, i) =>
    p.addEventListener("click", () => {
      found.textContent = "";
      pick(i);
      if (innerWidth < 901)
        cards[i].scrollIntoView({
          block: "nearest",
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        });
    }),
  );
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    near.classList.add("wait");
    new IntersectionObserver(
      (e, o) => {
        if (e[0].isIntersecting) {
          near.classList.remove("wait");
          o.disconnect();
        }
      },
      { threshold: 0.35 },
    ).observe(near.querySelector(".sea"));
  }
  near.querySelector(".locate").addEventListener("click", () => {
    found.textContent = "Checking where you are";
    const no = () => (found.textContent = "We could not see your location. Please tap a clinic on the map.");
    if (!navigator.geolocation) return no();
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        const rad = Math.PI / 180,
          km = pins.map((p) => {
            const a = (p.dataset.lat - c.latitude) * rad,
              b = (p.dataset.lon - c.longitude) * rad * Math.cos(c.latitude * rad);
            return 6371 * Math.hypot(a, b);
          });
        const i = km.indexOf(Math.min(...km));
        pick(i);
        found.textContent = `${pins[i].textContent} is the nearest, about ${km[i] < 1 ? "1 km" : Math.round(km[i]) + " km"} away in a straight line.`;
      },
      no,
      { timeout: 10000, maximumAge: 300000 },
    );
  });
  // Open now? Worked out in Penang time
  const now = new Date(Date.now() + 8 * 3600e3),
    day = now.getUTCDay(),
    mins = now.getUTCHours() * 60 + now.getUTCMinutes();
  const names = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
    clock = (m) =>
      `${(((m / 60 + 11) % 12) | 0) + 1}${m % 60 ? ":" + String(m % 60).padStart(2, "0") : ""}${m < 720 ? "am" : "pm"}`;
  document.querySelectorAll(".now").forEach((el) => {
    const hours = (d) => {
      for (const r of el.dataset.oh.split("|")) {
        const [days, t] = r.split(" "),
          [a, b = a] = days.split("-").map((x) => names.indexOf(x));
        if (d >= a && d <= b) return t.split("-").map((x) => +x.slice(0, 2) * 60 + +x.slice(3));
      }
    };
    const h = hours(day);
    if (h && mins >= h[0] && mins < h[1]) el.textContent = `Open now, until ${clock(h[1])}`;
    else if (h && mins < h[0]) el.textContent = `Closed now. Opens today at ${clock(h[0])}`;
    else {
      let d = 1;
      while (!hours((day + d) % 7)) d++;
      el.textContent = `Closed now. Opens ${d === 1 ? "tomorrow" : "on " + ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][(day + d) % 7]} at ${clock(hours((day + d) % 7)[0])}`;
    }
  });
}

// Dentist row: drifts slowly while on screen, waits while someone uses it, and never reaches an end
document.querySelectorAll("[data-drift]").forEach((row) => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const first = [...row.children];
  first.forEach((x) => {
    const c = x.cloneNode(true);
    c.setAttribute("aria-hidden", "true");
    c.tabIndex = -1;
    row.append(c);
  });
  row.classList.add("drifting");
  let seen = false,
    hold = false,
    rest = 0,
    x = 0,
    last = 0,
    id = 0;
  const lap = () => row.children[first.length].offsetLeft - row.children[0].offsetLeft;
  const run = (now) => {
    id = 0;
    const gap = Math.min(50, now - last);
    last = now;
    if (Math.abs(row.scrollLeft - x) > 2) x = row.scrollLeft; // moved by hand
    if (!hold && now > rest) x += gap * 0.035;
    if (x >= lap()) x -= lap();
    if ((!hold && now > rest) || x !== row.scrollLeft) row.scrollLeft = x;
    if (seen) id = requestAnimationFrame(run);
  };
  const wait = (ms) => (rest = performance.now() + ms);
  row.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") hold = true;
  });
  row.addEventListener("pointerleave", () => {
    hold = false;
  });
  row.addEventListener("focusin", () => {
    if (row.matches(":focus-visible, :has(:focus-visible)")) hold = true;
  });
  row.addEventListener("focusout", () => {
    hold = false;
  });
  ["touchstart", "touchmove", "touchend", "wheel"].forEach((k) =>
    row.addEventListener(k, () => wait(2500), { passive: true }),
  );
  new IntersectionObserver(
    (e) => {
      seen = e[0].isIntersecting;
      if (seen && !id) {
        last = performance.now();
        x = row.scrollLeft;
        id = requestAnimationFrame(run);
      }
    },
    { threshold: 0.3 },
  ).observe(row);
});
