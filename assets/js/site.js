// Every page: header, menus, back to top, glass

document.documentElement.classList.add("js");

// Header: shrink and float after scrolling. Two limits so it never flickers at the edge.
const top_ = document.getElementById("top");
let floating = false;
const check = () => {
  const y = window.scrollY;
  if (!floating && y > 48) floating = true;
  else if (floating && y < 12) floating = false;
  top_.classList.toggle("float", floating);
};
addEventListener("scroll", check, { passive: true });
check();

// Phone menu: close on link tap, outside tap or Escape
const menu = document.querySelector(".menu");
menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => (menu.open = false)));
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) menu.open = false;
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.open) {
    menu.open = false;
    menu.querySelector("summary").focus();
  }
});

// Submenus: open on hover with a mouse, by the whole row in the phone menu, and by the small arrow with the keyboard
document.querySelectorAll(".has").forEach((box) => {
  const b = box.querySelector(".caret"),
    wide = matchMedia("(min-width:1081px)"),
    set = (on) => {
      if (on && wide.matches)
        document.querySelectorAll(".bar>nav .caret").forEach((x) => x.setAttribute("aria-expanded", false));
      b.setAttribute("aria-expanded", on);
    };
  let wait;
  box.addEventListener("pointerenter", (e) => {
    if (wide.matches && e.pointerType === "mouse") {
      clearTimeout(wait);
      set(true);
    }
  });
  box.addEventListener("pointerleave", (e) => {
    if (wide.matches && e.pointerType === "mouse") wait = setTimeout(set, 180, false);
  });
  b.addEventListener("click", (e) =>
    set(wide.matches && e.pointerType === "mouse" ? true : b.getAttribute("aria-expanded") !== "true"),
  );
  // A finger cannot hover, so on a wide touch screen the first tap opens the list and the second goes to the page
  let touch = false;
  box.addEventListener("pointerdown", (e) => (touch = e.pointerType !== "mouse"));
  box.querySelector(":scope>a")?.addEventListener("click", (e) => {
    if (wide.matches && touch && b.getAttribute("aria-expanded") !== "true") {
      e.preventDefault();
      set(true);
    }
  });
  box.addEventListener("focusout", (e) => {
    if (wide.matches && !box.contains(e.relatedTarget) && !box.matches(":hover")) set(false);
  });
  document.addEventListener("pointerdown", (e) => {
    if (wide.matches && !box.contains(e.target)) set(false);
  });
  box.addEventListener("keydown", (e) => {
    if (wide.matches && e.key === "Escape" && b.getAttribute("aria-expanded") === "true") {
      set(false);
      b.focus();
    }
  });
});

// Everything keeps moving, unless the visitor's own device asks for less motion
const calmDevice = matchMedia("(prefers-reduced-motion: reduce)");
const setStill = () => {
  document.documentElement.classList.toggle("still", calmDevice.matches);
  dispatchEvent(new Event("motionchange"));
};
setStill();
calmDevice.addEventListener("change", setStill);

// Back to top: the arrow slides open once the visitor has scrolled past the first screen
const up = document.querySelector(".up");
if (up) {
  const show = () => up.parentElement.classList.toggle("on", scrollY > innerHeight * 0.7);
  addEventListener("scroll", show, { passive: true });
  show();
  up.addEventListener("click", () => scrollTo({ top: 0, behavior: calmDevice.matches ? "auto" : "smooth" }));
}

// Liquid glass: bend the picture behind the menu and contact buttons near their edges, like a lens.
// Only Chromium browsers can do this. Safari and Firefox keep the plain blurred glass.
if (navigator.userAgentData?.brands.some((b) => b.brand === "Chromium")) {
  const NS = "http://www.w3.org/2000/svg";
  const BEND = 34; // furthest shift in pixels
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.style.cssText = "position:absolute;width:0;height:0";
  document.body.append(svg);
  const lens = (box, holder, id) => {
    const filter = document.createElementNS(NS, "filter");
    const map = document.createElementNS(NS, "feImage");
    const move = document.createElementNS(NS, "feDisplacementMap");
    const set = (el, o) => Object.entries(o).forEach(([k, v]) => el.setAttribute(k, v));
    set(filter, {
      id,
      filterUnits: "userSpaceOnUse",
      primitiveUnits: "userSpaceOnUse",
      "color-interpolation-filters": "sRGB",
      x: 0,
      y: 0,
    });
    set(map, { x: 0, y: 0, result: "m", preserveAspectRatio: "none" });
    set(move, {
      in: "SourceGraphic",
      in2: "m",
      scale: BEND * 2,
      xChannelSelector: "R",
      yChannelSelector: "G",
    });
    filter.append(map, move);
    svg.append(filter);
    let wait,
      last = "";
    const draw = () => {
      const w = box.offsetWidth,
        h = box.offsetHeight;
      if (!w || !h || h > 100) return;
      if (last === w + "x" + h) {
        holder.classList.add(id);
        return;
      }
      last = w + "x" + h;
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const g = c.getContext("2d", { willReadFrequently: true }),
        px = g.createImageData(w, h),
        r = h / 2,
        band = r * 0.85;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          // distance and direction from the middle line of the pill
          const cx = Math.min(Math.max(x + 0.5, r), w - r),
            dx = x + 0.5 - cx,
            dy = y + 0.5 - r;
          const d = Math.hypot(dx, dy) || 1,
            t = Math.min(1, Math.max(0, (d - (r - band)) / band));
          const k = 1 - Math.sqrt(1 - t * t); // steep only at the rim, like curved glass
          const i = (y * w + x) * 4;
          px.data[i] = 127.5 - (dx / d) * k * 127.5;
          px.data[i + 1] = 127.5 - (dy / d) * k * 127.5;
          px.data[i + 2] = 127;
          px.data[i + 3] = 255;
        }
      g.putImageData(px, 0, 0);
      set(filter, { width: w, height: h });
      set(map, { width: w, height: h, href: c.toDataURL() });
      filter.id = id + "-" + last; // a new name makes the browser redraw the lens
      holder.style.setProperty("--lens", `url(#${filter.id})`);
      holder.classList.add(id);
    };
    // Plain blur while the size changes, then draw the lens once it has settled
    new ResizeObserver(() => {
      holder.classList.remove(id);
      clearTimeout(wait);
      wait = setTimeout(() => requestIdleCallback(draw, { timeout: 1000 }), 120);
    }).observe(box);
  };
  lens(document.querySelector(".bar"), top_, "lens-bar");
  const pill = document.querySelector(".pill");
  if (pill) lens(pill, pill, "lens-pill");
}
