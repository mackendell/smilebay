// Contact pages: our own choice menus and the booking form

// Choice menus: our own list in place of the one built into the phone or computer
document.querySelectorAll("form select").forEach((sel, k) => {
  const label = sel.closest("label"),
    box = document.createElement("div"),
    btn = document.createElement("button"),
    list = document.createElement("ul");
  const name = document.createElement("span");
  name.id = "pick-n" + k;
  name.append(label.firstChild);
  label.prepend(name);
  box.className = "pick";
  btn.type = "button";
  btn.className = "pick-btn";
  btn.id = "pick-b" + k;
  list.id = "pick-l" + k;
  const set = (el, o) => Object.entries(o).forEach(([a, v]) => el.setAttribute(a, v));
  set(btn, {
    role: "combobox",
    "aria-haspopup": "listbox",
    "aria-expanded": "false",
    "aria-controls": list.id,
    "aria-labelledby": `${name.id} ${btn.id}`,
  });
  set(list, { role: "listbox", "aria-labelledby": name.id });
  const must = sel.required;
  sel.required = false;
  if (must) btn.setAttribute("aria-required", "true");
  const items = [...sel.options]
    .filter((o) => o.value !== "")
    .map((o, i) => {
      const li = document.createElement("li");
      li.textContent = o.text;
      li.id = `pick-${k}-${i}`;
      li.setAttribute("role", "option");
      li.dataset.i = o.index;
      list.append(li);
      return li;
    });
  let at = 0,
    typed = "",
    timer;
  const isOpen = () => box.classList.contains("open");
  const mark = (i) => {
    at = (i + items.length) % items.length;
    items.forEach((x, n) => x.classList.toggle("at", n === at));
    btn.setAttribute("aria-activedescendant", items[at].id);
    if (isOpen()) items[at].scrollIntoView({ block: "nearest" });
  };
  const show = (yes) => {
    if (yes) {
      const r = btn.getBoundingClientRect();
      box.classList.toggle("up-side", innerHeight - r.bottom < 300 && r.top > innerHeight - r.bottom);
    }
    box.classList.toggle("open", yes);
    btn.setAttribute("aria-expanded", yes);
    if (yes)
      mark(
        Math.max(
          0,
          items.findIndex((x) => +x.dataset.i === sel.selectedIndex),
        ),
      );
    else btn.removeAttribute("aria-activedescendant");
  };
  const text = () => {
    btn.textContent = sel.selectedOptions[0].text;
    items.forEach((x) => x.setAttribute("aria-selected", +x.dataset.i === sel.selectedIndex));
  };
  const choose = (i) => {
    sel.selectedIndex = items[i].dataset.i;
    btn.classList.remove("bad");
    text();
    show(false);
  };
  btn.addEventListener("click", () => show(!isOpen()));
  list.addEventListener("click", (e) => {
    e.preventDefault();
    const li = e.target.closest("li");
    if (li) {
      choose(items.indexOf(li));
      btn.focus();
    }
  });
  list.addEventListener("pointermove", (e) => {
    const li = e.target.closest("li");
    if (li && !li.classList.contains("at")) {
      items.forEach((x) => x.classList.toggle("at", x === li));
      at = items.indexOf(li);
      btn.setAttribute("aria-activedescendant", li.id);
    }
  });
  btn.addEventListener("blur", () =>
    setTimeout(() => {
      if (!box.contains(document.activeElement)) show(false);
    }, 120),
  );
  list.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") e.preventDefault();
  });
  document.addEventListener("pointerdown", (e) => {
    if (!box.contains(e.target)) show(false);
  });
  btn.addEventListener("keydown", (e) => {
    const go = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[e.key];
    if (go !== undefined) {
      e.preventDefault();
      if (isOpen()) mark(go);
      else show(true);
    } else if ((e.key === "Enter" || e.key === " ") && isOpen()) {
      e.preventDefault();
      choose(at);
    } else if (e.key === "Escape" && isOpen()) {
      e.stopPropagation();
      show(false);
    } else if (e.key.length === 1 && e.key !== " ") {
      clearTimeout(timer);
      typed += e.key.toLowerCase();
      timer = setTimeout(() => (typed = ""), 700);
      const i = items.findIndex((x) => x.textContent.toLowerCase().startsWith(typed));
      if (i >= 0) {
        if (!isOpen()) show(true);
        mark(i);
      }
    }
  });
  sel.before(box);
  box.append(btn, list, sel);
  text();
  sel.form.addEventListener("submit", (e) => {
    if (must && !sel.value) {
      e.preventDefault();
      e.stopImmediatePropagation();
      btn.classList.add("bad");
      btn.focus();
      show(true);
    }
  });
});

// Booking forms: send without leaving the page
const form = document.getElementById("book");
if (form)
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(form),
      btn = form.querySelector(".btn"),
      bad = form.querySelector(".sent"),
      label = btn.textContent;
    const preview = /(^|\.)github\.io$|^localhost$|^127\./.test(location.hostname) && !form.dataset.test;
    bad.hidden = true;
    btn.disabled = true;
    btn.textContent = "Sending";
    let ok = preview,
      text = "";
    if (!preview)
      try {
        const r = await fetch(form.action, {
          method: "POST",
          body: f,
          headers: { Accept: "application/json" },
        });
        const j = await r.json();
        ok = r.ok && j.ok;
        text = j.text || "";
      } catch {
        ok = false;
      }
    btn.disabled = false;
    btn.textContent = label;
    if (!ok) {
      const link = document.createElement("a"),
        wa = form.dataset.help.includes("wa.me");
      link.href =
        form.dataset.help +
        (wa
          ? "?text=" +
            encodeURIComponent(
              ["name", "need", "when", "msg"]
                .map((k) => f.get(k))
                .filter(Boolean)
                .join("\n"),
            )
          : "");
      link.textContent = wa ? "Message us on WhatsApp" : "Call us";
      bad.replaceChildren((text || "We could not send your request.") + " ", link, ".");
      bad.hidden = false;
      return;
    }
    const done = document.createElement("div");
    done.className = "thanks";
    done.innerHTML =
      '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" opacity=".35"/><path d="M14 25l7 7 14-15"/></svg><h2 tabindex="-1"></h2><p></p>';
    done.querySelector("h2").textContent = `Thank you, ${f.get("name").trim()}`;
    done.querySelector("p").textContent = preview
      ? "This is a preview website, so nothing was sent. On the real website, the clinic now has the request and calls the patient back."
      : `We have your request. We will call or WhatsApp ${f.get("phone").trim()} to confirm a time.`;
    form.replaceWith(done);
    done.querySelector("h2").focus({ preventScroll: true });
    done.scrollIntoView({
      block: "center",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  });
