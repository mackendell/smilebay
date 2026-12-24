// Signature home page

// Slow slides at the top. Each photo is fetched only when its turn is near, so the page opens fast.
const slides = [...document.querySelectorAll("[data-slides] img")];
const isStill = () => document.documentElement.classList.contains("still");
if (slides.length) {
  let n = 0;
  const fetchSlide = (img) => {
    if (!img.dataset.src) return;
    img.srcset = img.dataset.srcset;
    img.src = img.dataset.src;
    delete img.dataset.src;
  };
  slides[0].classList.add("on");
  if (!isStill()) addEventListener("load", () => setTimeout(fetchSlide, 3000, slides[1]));
  setInterval(() => {
    if (document.hidden || isStill()) return;
    const next = slides[(n + 1) % slides.length];
    fetchSlide(next);
    if (!next.complete) return;
    slides[n].classList.remove("on");
    next.classList.add("on");
    n = (n + 1) % slides.length;
    fetchSlide(slides[(n + 1) % slides.length]);
  }, 7000);
}

// Signature film: plays silently while it is on screen, and with sound when asked
const filmBox = document.querySelector("[data-film]");
if (filmBox) {
  const film = filmBox.querySelector("video");
  let seen = false;
  const run = () => {
    if (film.controls) return;
    if (seen && !isStill()) film.play().catch(() => {});
    else film.pause();
  };
  new IntersectionObserver(
    (e) => {
      seen = e[0].isIntersecting;
      run();
    },
    { threshold: 0.3 },
  ).observe(film);
  addEventListener("motionchange", run);
  filmBox.querySelector(".film-btn").addEventListener("click", () => {
    film.controls = true;
    film.muted = false;
    film.loop = false;
    film.currentTime = 0;
    film.play().catch(() => {});
    film.focus();
    filmBox.querySelector("div").hidden = true;
  });
}

// Signature page: walk to the next room
const track = document.querySelector(".g-track");
document.querySelectorAll(".g-nav button").forEach((b) =>
  b.addEventListener("click", () => {
    const w = track.children[1].offsetLeft - track.children[0].offsetLeft;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({ left: w * b.dataset.d, behavior: calm ? "auto" : "smooth" });
  }),
);
