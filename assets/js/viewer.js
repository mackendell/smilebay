// Article pictures: tap one to see it big, then move through the rest with the buttons, arrow keys or a swipe
{
  const seen = new Set(),
    pics = [...document.querySelectorAll(".one-case .duo img, .read .cover, .read .prose img")].filter(
      (p) => {
        if (p.closest("a") || (p.getAttribute("width") < 120 && p.hasAttribute("width"))) return false;
        p.classList.add("opens");
    p.alt ||= "Picture";
        p.tabIndex = 0;
        p.setAttribute("role", "button");
        // "54 (1)" and the like are file names, not descriptions
        p.setAttribute("aria-label", (/[a-z]{3}/i.test(p.alt) ? p.alt + ". " : "Picture. ") + "Open larger");
        return !seen.has(p.src) && seen.add(p.src);
      },
    );
  if (pics.length) {
    const box = document.createElement("dialog"),
      arrow = (d) =>
        `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
    box.className = "viewer";
    box.setAttribute("aria-label", "Pictures in this article");
    box.innerHTML = `<img alt=""><p aria-live="polite"></p><button type="button" class="shut" aria-label="Close">${arrow("M6 6l12 12M18 6L6 18")}</button><button type="button" class="prev" aria-label="Previous picture">${arrow("M15 5l-7 7 7 7")}</button><button type="button" class="next" aria-label="Next picture">${arrow("M9 5l7 7-7 7")}</button>`;
    document.body.append(box);
    const big = box.querySelector("img"),
      full = (p) => p.dataset.fullSrc || p.src;
    let at = 0,
      first = 0,
      down = null;
    if (pics.length < 2) box.classList.add("only");
    const show = (n) => {
      at = (n + pics.length) % pics.length;
      const p = pics[at],
        w = p.naturalWidth || p.width,
        h = p.naturalHeight || p.height;
      // Small pictures grow to twice their size at most, so they do not turn blurry
      big.style.setProperty("--w", w * 2 + "px");
      big.style.setProperty("--r", w / h);
      big.src = full(p);
      big.alt = /[a-z]{3}/i.test(p.alt) ? p.alt : "";
      box.querySelector("p").textContent = `${at + 1} of ${pics.length}`;
      big.getAnimations().forEach((a) => a.cancel());
      if (!matchMedia("(prefers-reduced-motion:reduce)").matches)
        big.animate([{ opacity: 0 }, { opacity: 1 }], 220);
      [1, -1].forEach((d) => {
        new Image().src = full(pics[(at + d + pics.length) % pics.length]);
      });
    };
    const open = (p) => {
      first = pics.findIndex((x) => x.src === p.src);
      show(first);
      box.showModal();
    };
    document.querySelectorAll("img.opens").forEach((p) => {
      p.addEventListener("click", () => open(p));
      p.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open(p);
        }
      });
    });
    box.querySelector(".prev").addEventListener("click", () => show(at - 1));
    box.querySelector(".next").addEventListener("click", () => show(at + 1));
    box.querySelector(".shut").addEventListener("click", () => box.close());
    box.addEventListener("click", (e) => {
      if (e.target === box && !down?.moved) box.close();
    });
    box.addEventListener("keydown", (e) => {
      const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: pics.length - 1 }[e.key];
      if (to !== undefined) {
        e.preventDefault();
        show(to);
      }
    });
    box.addEventListener("pointerdown", (e) => {
      down = { x: e.clientX, y: e.clientY };
    });
    box.addEventListener("pointerup", (e) => {
      if (!down) return;
      const x = e.clientX - down.x,
        y = e.clientY - down.y;
      down.moved = Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.5;
      if (down.moved && (visualViewport?.scale ?? 1) < 1.05) show(at + (x < 0 ? 1 : -1));
    });
    // Closing leaves you at the picture you looked at last
    box.addEventListener("close", () => {
      pics[at].focus({ preventScroll: true });
      if (at !== first) pics[at].scrollIntoView({ block: "center", behavior: "instant" });
    });
  }
}
