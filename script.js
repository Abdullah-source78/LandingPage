const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp01 = n => Math.min(1, Math.max(0, n));

/* ---------- Mobile navigation ---------- */
const menu = $(".menu-toggle"), nav = $("#nav");
function setMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
}
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
nav.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

/* ---------- Typed words ---------- */
if (!reduceMotion) $$("[data-typed]").forEach(el => {
  const words = el.dataset.typed.split("|");
  let w = 0, c = words[0].length, deleting = true;
  (function tick() {
    el.textContent = words[w].slice(0, c);
    let wait = deleting ? 45 : 95;
    if (deleting && c === 0) { deleting = false; w = (w + 1) % words.length; }
    else if (!deleting && c === words[w].length) { deleting = true; wait = 1900; }
    else c += deleting ? -1 : 1;
    setTimeout(tick, wait);
  })();
});

/* ---------- Hero strip: duplicate the shots so the loop is seamless ---------- */
const track = $(".strip-track");
track.innerHTML += track.innerHTML;

/* ---------- Scroll reveal with stagger ---------- */
const revealItems = $$(".rv");
if ("IntersectionObserver" in window && !reduceMotion) {
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
  }), { rootMargin: "0px 0px -8% 0px" });
  revealItems.forEach(el => {
    const i = [...el.parentElement.children].indexOf(el);
    el.style.setProperty("--d", `${(i % 4) * 90}ms`);
    io.observe(el);
  });
} else revealItems.forEach(el => el.classList.add("in"));

/* ---------- Scroll-driven: process path + statement words ---------- */
const snake = $("#snake"), path = $("#snakePath"), nodes = $$(".node", snake);
const total = path.getTotalLength(), box = path.ownerSVGElement.viewBox.baseVal;
nodes.forEach(n => { // sit each step exactly on the path (ignored on mobile, where steps are static)
  const pt = path.getPointAtLength(total * n.dataset.at);
  n.style.left = `${pt.x / box.width * 100}%`;
  n.style.top = `${pt.y / box.height * 100}%`;
});

const scrollText = $("#scrollText");
scrollText.innerHTML = scrollText.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(" ");
const words = $$("span", scrollText);

// how far an element has travelled past a line `at` (fraction of viewport height) — 0..1
const progress = (el, at) => { const r = el.getBoundingClientRect(); return clamp01((innerHeight * at - r.top) / r.height); };
let ticking = false;
function onScroll() {
  const p = reduceMotion ? 1 : progress(snake, .62);
  snake.style.setProperty("--p", p.toFixed(4));
  nodes.forEach(n => n.classList.toggle("on", p >= n.dataset.at));
  const lit = reduceMotion ? words.length : progress(scrollText, .8) * words.length * 1.25;
  words.forEach((w, i) => w.classList.toggle("lit", i < lit));
  ticking = false;
}
onScroll();
addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener("resize", onScroll);

/* ---------- Lead form: one question at a time ---------- */
// shortcut: answers are only kept on the visitor's device (localStorage) and sent via WhatsApp;
// to capture people who leave halfway, POST each answer to a backend/CRM inside save().
const KEY = "pixolab-enquiry";
const QUESTIONS = ["type", "timeline", "budget"];
const form = $("#leadForm"), steps = $$(".step", form), DONE = steps.length - 1;
const status = $("#formStatus"), savedBadge = $("#saved");
let current = 0, savedTimer = 0;

const answers = () => Object.fromEntries(new FormData(form));
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(answers())); } catch { return; }
  savedBadge.classList.add("on");
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => savedBadge.classList.remove("on"), 1600);
}

function show(n, focus = true) {
  current = n;
  const done = n === DONE, a = answers();
  steps.forEach((s, j) => { s.hidden = j !== n; });
  form.classList.toggle("is-done", done);
  $("#barFill").style.width = `${((n + 1) / steps.length) * 100}%`;
  $("#stepLabel").textContent = done ? "Ready to send" : `Step ${n + 1} of ${DONE}`;
  $("#back").hidden = n === 0;
  $("#nextLabel").textContent = n === DONE - 1 ? "Send via WhatsApp" : "Continue";
  form.classList.toggle("auto-step", n < DONE - 1); // option questions auto-advance, no button needed
  // earlier answers stay visible as chips; tapping one goes back to that question
  $("#chips").replaceChildren(...QUESTIONS.slice(0, Math.min(n, QUESTIONS.length)).map((k, j) => {
    const chip = document.createElement("button");
    chip.type = "button"; chip.className = "chip";
    chip.textContent = `✓ ${a[k]}`;
    chip.setAttribute("aria-label", `Change answer: ${a[k]}`);
    chip.addEventListener("click", () => show(j));
    return chip;
  }));
  if (focus) steps[n].querySelector("input:checked, input, a")?.focus({ preventScroll: true });
}

// restore a previous visit and resume at the first unanswered question
Object.entries(load()).forEach(([k, v]) => { if (form.elements[k]) form.elements[k].value = v; });
const firstOpen = QUESTIONS.findIndex(k => !answers()[k]);
show(firstOpen < 0 ? QUESTIONS.length : firstOpen, false);
if (firstOpen !== 0) status.textContent = "Welcome back — we kept your answers.";

form.addEventListener("input", () => { status.textContent = ""; save(); });

// a tap/click on an option moves on by itself; keyboard arrows (detail 0) don't, Enter/Continue does
form.addEventListener("click", e => {
  if (!e.target.matches("input[type=radio]") || e.detail === 0) return;
  const at = current;
  setTimeout(() => { if (current === at) show(at + 1); }, reduceMotion ? 0 : 320);
});

$("#back").addEventListener("click", () => show(current - 1));
$("#restart").addEventListener("click", () => { form.reset(); status.textContent = ""; show(0); });

form.addEventListener("submit", e => {
  e.preventDefault();
  if (!$$("input", steps[current]).every(el => el.reportValidity())) return;
  if (current < DONE - 1) return show(current + 1);
  const a = answers();
  const message =
`Hello Pixolab Solutions,

I'd like to discuss a project.

Name: ${a.name}
Email: ${a.email}
Project type: ${a.type}
Estimated budget: ${a.budget}
Starting timeline: ${a.timeline}

Please let me know the next steps.

Thank you.`;
  const url = `https://wa.me/923396331313?text=${encodeURIComponent(message)}`;
  $("#waLink").href = url;
  window.open(url, "_blank", "noopener,noreferrer");
  try { localStorage.removeItem(KEY); } catch {}
  show(DONE);
});

/* ---------- Service row → answers question 1 and jumps to question 2 ---------- */
$$("[data-type]").forEach(row => row.addEventListener("click", () => {
  form.elements.type.value = row.dataset.type;
  save();
  show(1, false);
}));

/* ---------- Active nav link on scroll ---------- */
const links = $$("#nav a");
const sectionIds = links.map(a => a.getAttribute("href").slice(1));
const sections = sectionIds.map(id => $(`#${id}`)).filter(Boolean);

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const id = entry.target.getAttribute("id");
      links.forEach(a => {
        const active = a.getAttribute("href") === `#${id}`;
        a.classList.toggle("on", active);
      });
    }
  });
}, { rootMargin: "-10% 0% -80% 0%", threshold: 0 });

sections.forEach(sec => observer.observe(sec));

// Keep Home active when at the very top of the page
addEventListener("scroll", () => {
  if (window.scrollY < 50) {
    links.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#top"));
  }
}, { passive: true });

$("#year").textContent = new Date().getFullYear();
