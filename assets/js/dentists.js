// Dentists: show one branch
const buttons = document.querySelectorAll(".filter button");
buttons.forEach((b) =>
  b.addEventListener("click", () => {
    buttons.forEach((x) => x.setAttribute("aria-pressed", x === b));
    document.querySelectorAll(".docs-grid .doc").forEach((d) => {
      d.hidden = b.dataset.b !== "" && !d.dataset.at.split(", ").includes(b.dataset.b);
    });
  }),
);
