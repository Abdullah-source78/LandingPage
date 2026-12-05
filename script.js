document.documentElement.classList.add("js");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* ---------- Header: scrolled state + progress bar ---------- */
const header = document.querySelector(".site-header");
const progress = document.querySelector(".scroll-progress");
const menu = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");

let ticking = false;
function updateHeader(){
  const y = window.scrollY;
  header.classList.toggle("scrolled", y > 12);
  const max = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
  ticking = false;
}
updateHeader();
window.addEventListener("scroll", () => {
  if(!ticking){ticking = true; requestAnimationFrame(updateHeader);}
}, {passive:true});
window.addEventListener("resize", updateHeader);

/* ---------- Mobile navigation ---------- */
function closeMenu(){
  nav.classList.remove("open");
  menu.setAttribute("aria-expanded","false");
  menu.setAttribute("aria-label","Open navigation");
}
menu.addEventListener("click",()=>{
  const open = menu.getAttribute("aria-expanded") !== "true";
  nav.classList.toggle("open",open);
  menu.setAttribute("aria-expanded",String(open));
  menu.setAttribute("aria-label",open ? "Close navigation" : "Open navigation");
});
nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",closeMenu));
window.addEventListener("keydown",e=>{if(e.key==="Escape")closeMenu();});
window.addEventListener("resize",()=>{if(window.innerWidth>650)closeMenu();});

/* ---------- Active nav link while scrolling ---------- */
const navLinks = [...nav.querySelectorAll("a:not(.nav-cta)")];
const sectionMap = new Map();
navLinks.forEach(a=>{
  const target = document.querySelector(a.getAttribute("href"));
  if(target) sectionMap.set(target, a);
});
if("IntersectionObserver" in window){
  const spy = new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        navLinks.forEach(l=>l.classList.remove("active"));
        sectionMap.get(entry.target)?.classList.add("active");
      }
    });
  },{rootMargin:"-45% 0px -50% 0px"});
  sectionMap.forEach((_,section)=>spy.observe(section));
}

/* ---------- Scroll reveal (3D flip-up) ---------- */
const revealItems = document.querySelectorAll(".service-card,.step,.work-card,.faq");
if("IntersectionObserver" in window && !reduceMotion){
  const observer = new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.classList.add("visible");observer.unobserve(entry.target);}
    });
  },{threshold:0,rootMargin:"0px 0px -6% 0px"});
  revealItems.forEach((el,i)=>{
    el.setAttribute("data-reveal","");
    el.style.setProperty("--d",`${(i%3)*80}ms`);
    observer.observe(el);
  });
}else revealItems.forEach(el=>el.classList.add("visible"));

/* ---------- Fit the 3D scene to any container width ---------- */
const sceneBox = document.getElementById("scene");
const sceneFit = sceneBox.querySelector(".scene-fit");
function fitScene(){
  const k = Math.min(1, sceneBox.clientWidth / 590);
  sceneFit.style.setProperty("--k", k.toFixed(3));
  sceneBox.style.height = Math.round(500 * k + 14) + "px";
}
fitScene();
window.addEventListener("resize", fitScene);
window.addEventListener("orientationchange", fitScene);
if("ResizeObserver" in window) new ResizeObserver(fitScene).observe(sceneBox.parentElement);

/* ---------- Hero 3D scene: pointer parallax + idle sway ---------- */
const hero = document.getElementById("hero");
const stage = document.getElementById("stage");
const BASE_X = 8, BASE_Y = -14;
let targetX = BASE_X, targetY = BASE_Y, curX = BASE_X, curY = BASE_Y;
let pointerActive = false, heroVisible = true, rafId = 0;

function applyStage(){stage.style.transform = `rotateX(${curX.toFixed(2)}deg) rotateY(${curY.toFixed(2)}deg)`;}

if(!reduceMotion){
  if(finePointer){
    hero.addEventListener("pointermove",e=>{
      if(e.pointerType !== "mouse") return;
      const r = hero.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width - .5) * 2;   // -1..1
      const ny = ((e.clientY - r.top) / r.height - .5) * 2;
      targetY = BASE_Y + nx * 16;
      targetX = BASE_X - ny * 11;
      pointerActive = true;
    });
    hero.addEventListener("pointerleave",()=>{pointerActive = false;});
  }
  const loop = t=>{
    if(!pointerActive){
      targetY = BASE_Y + Math.sin(t/2800) * 7;
      targetX = BASE_X + Math.cos(t/3400) * 3;
    }
    curX += (targetX - curX) * .07;
    curY += (targetY - curY) * .07;
    applyStage();
    rafId = heroVisible ? requestAnimationFrame(loop) : 0;
  };
  rafId = requestAnimationFrame(loop);
  if("IntersectionObserver" in window){
    new IntersectionObserver(([entry])=>{
      heroVisible = entry.isIntersecting;
      if(heroVisible && !rafId) rafId = requestAnimationFrame(loop);
    }).observe(hero);
  }
}else applyStage();

/* ---------- Card tilt + glare (mouse only) ---------- */
if(finePointer && !reduceMotion){
  document.querySelectorAll(".tilt").forEach(el=>{
    let frame = 0;
    el.addEventListener("pointermove",e=>{
      if(e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(()=>{
        el.style.setProperty("--ry",`${((x - .5) * 11).toFixed(2)}deg`);
        el.style.setProperty("--rx",`${((.5 - y) * 9).toFixed(2)}deg`);
        el.style.setProperty("--mx",`${(x * 100).toFixed(1)}%`);
        el.style.setProperty("--my",`${(y * 100).toFixed(1)}%`);
      });
    });
    el.addEventListener("pointerleave",()=>{
      cancelAnimationFrame(frame);
      el.style.setProperty("--rx","0deg");
      el.style.setProperty("--ry","0deg");
    });
  });
}

/* ---------- Service card → pre-select project type ---------- */
const typeRadios = [...document.querySelectorAll('input[name="type"]')];
const status = document.getElementById("formStatus");
document.querySelectorAll(".service-card[data-type]").forEach(card=>{
  card.addEventListener("click",()=>{
    const wanted = card.dataset.type;
    const match = typeRadios.find(r=>r.value === wanted);
    if(match){
      match.checked = true;
      status.textContent = `Project type set to “${match.value}”. Add your details below.`;
    }
  });
});
typeRadios.forEach(r=>r.addEventListener("change",()=>{status.textContent = "";}));

/* ---------- Footer year ---------- */
document.getElementById("year").textContent = new Date().getFullYear();

/* ---------- Lead form → WhatsApp (behaviour unchanged) ---------- */
const form = document.getElementById("leadForm");
form.addEventListener("submit",event=>{
  event.preventDefault();
  if(!form.reportValidity()) return;
  const data = new FormData(form);
  const message =
`Hello Pixolab Solutions,

I'd like to discuss a project.

Name: ${data.get("name")}
Email: ${data.get("email")}
Project type: ${data.get("type")}
Estimated budget: ${data.get("budget")}
Starting timeline: ${data.get("timeline")}

Please let me know the next steps.

Thank you.`;
  const whatsappUrl = `https://wa.me/923396331313?text=${encodeURIComponent(message)}`;
  status.textContent = "Opening WhatsApp with your project details. Review the message and press Send there.";
  window.open(whatsappUrl, "_blank", "noopener,noreferrer");
});
