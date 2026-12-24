// Specialist pages: opening photos, problem picker, portraits and X-rays
(() => {
  const { min, max, abs, sin } = Math;
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Opening photos: they change by themselves, and the names below choose one
  const film = document.querySelector("[data-opening]");
  if (film) {
    const shots = [...film.querySelectorAll(".shot")],
      cues = [...film.querySelectorAll(".cues button")];
    const fetchShot = (n) => {
      const img = shots[n % shots.length].querySelector("img");
      if (!img.dataset.src) return;
      img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      delete img.dataset.src;
    };
    if (!still) addEventListener("load", () => setTimeout(fetchShot, 3000, 1));
    const show = (n) => {
      fetchShot(n);
      if (!still) fetchShot(n + 1);
      shots.forEach((s, i) => s.classList.toggle("on", i === n));
      cues.forEach((c, i) => c.setAttribute("aria-pressed", i === n));
    };
    cues.forEach((c, i) => {
      c.addEventListener("click", () => show(i));
      c.firstElementChild.addEventListener("animationend", (e) => {
        if (e.animationName === "run") show((i + 1) % shots.length);
      });
    });
  }

  // Pick a problem: one answer open at a time, and the drawing changes with it.
  // On a phone the drawing sits inside the open answer, and the picked question moves to the top of the screen.
  const look = document.querySelector("[data-look]");
  if (look) {
    const asks = [...look.querySelectorAll(".q button")],
      art = look.querySelector("canvas"),
      box = art.parentNode,
      small = matchMedia("(max-width:900px)");
    let last = 0,
      trip = 0;
    const isOpen = (b) => b.getAttribute("aria-expanded") === "true";
    const place = (b) => {
      const home = small.matches ? b.closest(".q").querySelector(".spot") : box;
      if (art.parentNode !== home) home.append(art);
      const e = new CustomEvent("scene", { detail: b.dataset.scene });
      e.quick = small.matches;
      art.dispatchEvent(e);
    };
    // Scroll in one direction only, and only as far as it takes to see the whole answer
    const show = (b) => {
      const me = trip,
        tall = b.offsetHeight + b.closest(".q").querySelector(".a>div").scrollHeight,
        top = b.getBoundingClientRect().top;
      const by = top - max(80, min(top, innerHeight - 92 - tall)),
        y0 = scrollY,
        t0 = performance.now();
      if (abs(by) < 2) return;
      const go = (now) => {
        if (me !== trip) return;
        const k = still ? 1 : min(1, max(0, now - t0) / 480);
        scrollTo({ top: y0 + by * ease(k), behavior: "instant" });
        if (k < 1) requestAnimationFrame(go);
      };
      requestAnimationFrame(go);
    };
    // A finger on the page stops it
    ["touchstart", "wheel"].forEach((k) => addEventListener(k, () => trip++, { passive: true }));
    asks.forEach((b) =>
      b.addEventListener("click", () => {
        if (!small.matches) {
          asks.forEach((x) => x.setAttribute("aria-expanded", x === b));
          return place(b);
        }
        // Phones: each question opens and shuts by itself, so nothing above it moves.
        // The moving drawing fades into its still picture, then carries on in the answer that was just opened.
        const open = !isOpen(b);
        b.setAttribute("aria-expanded", open);
        trip++;
        if (open) show(b);
        clearTimeout(last);
        if (!open) art.classList.remove("hold");
        if (open && !b.closest(".q").contains(art)) {
          art.classList.add("hold");
          art.classList.remove("on");
        }
        if (open)
          last = setTimeout(() => {
            art.classList.remove("hold");
            place(b);
          }, 500);
      }),
    );
    small.addEventListener("change", () => {
      clearTimeout(last);
      art.classList.remove("hold");
      const b = asks.find(isOpen) || asks[0];
      asks.forEach((x) => x.setAttribute("aria-expanded", x === b));
    });
    const settle = () => place(asks.find(isOpen) || asks[0]);
    small.addEventListener("change", settle);
    addEventListener("load", settle);
  }

  // Specialists: open one portrait at a time
  const wall = document.querySelector("[data-wall]");
  if (wall) {
    const people = [...wall.children];
    const open = (a) =>
      people.forEach((x) => {
        x.classList.toggle("open", x === a);
        x.querySelector("button").setAttribute("aria-expanded", x === a);
      });
    people.forEach((a) => {
      a.addEventListener("click", () => open(a));
      a.addEventListener("focusin", () => open(a));
      a.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "mouse") open(a);
      });
    });
    const named = () => {
      const a = people.find((x) => "#" + x.id === location.hash);
      if (a) open(a);
    };
    addEventListener("hashchange", named);
    named();
  }

  // X-rays: the line moves by itself, stops while someone drags it, then carries on
  document.querySelectorAll("[data-xr]").forEach((box, n) => {
    const range = box.querySelector("input"),
      set = (v) => {
        range.value = v;
        box.style.setProperty("--x", v + "%");
      };
    let seen = false,
      id = 0,
      rest = 0,
      t = n * 1.3,
      last = 0,
      held = false;
    const run = (now) => {
      id = 0;
      const gap = min(50, now - last);
      last = now;
      if (!held && now > rest) {
        t += gap / 1000;
        const aim = 50 + 40 * sin(t * 0.7);
        set(mix(+box.style.getPropertyValue("--x").slice(0, -1) || 50, aim, 0.06));
      }
      if (seen) id = requestAnimationFrame(run);
    };
    const drag = (e) => {
      const r = box.getBoundingClientRect();
      set(min(100, max(0, ((e.clientX - r.left) / r.width) * 100)));
    };
    const free = () => {
      held = false;
      rest = performance.now() + 3000;
    };
    box.addEventListener("pointerdown", (e) => {
      held = true;
      if (e.pointerType === "mouse") box.setPointerCapture(e.pointerId);
      drag(e);
    });
    box.addEventListener("pointermove", (e) => {
      if (held) drag(e);
    });
    ["pointerup", "pointercancel"].forEach((k) => box.addEventListener(k, free));
    range.addEventListener("input", () => {
      set(range.value);
      rest = performance.now() + 8000;
    });
    if (!still)
      new IntersectionObserver((e) => {
        seen = e[0].isIntersecting;
        if (seen && !id) {
          last = performance.now();
          id = requestAnimationFrame(run);
        }
      }).observe(box);
  });
})();
