/* ═══════════════════════════════════════════════════════════════
   جشنواره بین‌المللی خوارزمی — موتور اجرا
   صحنه‌های اسنپ، ظهور عناصر، اسلایدر، شمارشگر، پخش‌کننده و …
   ═══════════════════════════════════════════════════════════════ */
(() => {
"use strict";

const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const VP = $("#viewport");
const RM   = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE = matchMedia("(pointer: fine)").matches;
const D    = window.KHA;
const INT  = D.config.heroInterval || 6500;
const DEADLINE = new Date(D.config.deadline).getTime();
const REGSTART = new Date(D.config.regStart).getTime();
const FA = "۰۱۲۳۴۵۶۷۸۹";
const faNum = v => String(v).replace(/\d/g, d => FA[d]);
const fmt = new Intl.NumberFormat("fa-IR");
const header = $("#siteHeader");
const scenes = $$(".scene");

/* جایگزین خودکار تصاویرِ بارگذاری‌نشده */
window.addEventListener("error", e => {
  const t = e.target;

  if (t && t.tagName === "IMG" && !t.dataset.fb) {
    t.dataset.fb = "1";

    const fallback = document.createElement("div");
    fallback.className = "image-fallback";
    fallback.setAttribute("role", "img");
    fallback.setAttribute("aria-label", "جشنواره خوارزمی");

    fallback.innerHTML = `
      <span>جشنواره بین المللی خوارزمی</span>
    `;

    t.replaceWith(fallback);
  }
}, true);

/* ── ناوبری عمومی ── */
function goto(sel) {
  const el = $(sel);
  if (el) el.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
}
document.addEventListener("click", e => {
  const a = e.target.closest("[data-nav]");
  if (a) { e.preventDefault(); goto(a.dataset.nav); }
});

/* ── سیستم ظهور ── */
const rio = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target;
    rio.unobserve(el);
    el.classList.add("rv-in");
    const done = () => { el.classList.remove("rv-in"); el.classList.add("rv-done"); };
    const h = ev => { if (ev.target !== el) return; el.removeEventListener("animationend", h); done(); };
    el.addEventListener("animationend", h);
    setTimeout(() => { if (el.classList.contains("rv-in")) done(); }, 1800 + (+el.dataset.d || 0) * 95);
  });
}, { root: VP, threshold: 0.18 });

function bindReveals(scope) {
  $$("[data-rv]", scope).forEach(el => {
    if (el.dataset.rvBound) return;
    el.dataset.rvBound = "1";
    if (RM) { el.classList.add("rv-done"); return; }
    el.style.setProperty("--d", el.dataset.d || "0");
    rio.observe(el);
  });
}

/* ── صحنه فعال ── */
let dots = [];
function setActive(sec) {
  scenes.forEach(s => s.classList.toggle("is-live", s === sec));
  sec.classList.add("seen");
  header.classList.toggle("on-dark", sec.dataset.header === "dark");
  dots.forEach(d => d.classList.toggle("active", d.dataset.target === "#" + sec.id));
  if (sec.id === "impact") runCounters();
}
const sio = new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting) setActive(en.target); });
}, { root: VP, rootMargin: "-45% 0px -45% 0px", threshold: 0 });

/* ── هدر / پیشرفت / بازگشت به بالا ── */
const toTop = $("#toTop"), progress = $("#scrollProgress");
function onScroll() {
  const y = VP.scrollTop;
  header.classList.toggle("scrolled", y > 30);
  const max = VP.scrollHeight - VP.clientHeight;
  progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";
  toTop.classList.toggle("show", y > innerHeight * 0.8);
}
VP.addEventListener("scroll", onScroll, { passive: true });
toTop.addEventListener("click", () => VP.scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" }));

/* ── منوی همبرگری ── */
const menu = $("#menuOverlay"), btnMenu = $("#btnMenu");
function renderMenu() {
  $("#menuNav").innerHTML = scenes.map((s, i) =>
    `<li style="--d:${i}"><a href="#${s.id}" data-nav="#${s.id}"><span class="mn-num">${faNum(String(i + 1).padStart(2, "0"))}</span><span class="mn-txt">${s.dataset.title}</span><i class="bi bi-arrow-left"></i></a></li>`
  ).join("");
}
function openMenu() {
  menu.hidden = false;
  requestAnimationFrame(() => menu.classList.add("open"));
  btnMenu.classList.add("open");
  btnMenu.setAttribute("aria-expanded", "true");
  VP.style.overflow = "hidden";
}
function closeMenu() {
  menu.classList.remove("open");
  btnMenu.classList.remove("open");
  btnMenu.setAttribute("aria-expanded", "false");
  VP.style.overflow = "";
  setTimeout(() => { menu.hidden = true; }, 420);
}
btnMenu.addEventListener("click", () => menu.hidden ? openMenu() : closeMenu());
$("#menuClose").addEventListener("click", closeMenu);
$("#menuNav").addEventListener("click", e => { if (e.target.closest("a")) closeMenu(); });

/* ── جست‌وجو ── */
const searchOv = $("#searchOverlay"), searchInput = $("#searchInput"), searchRes = $("#searchResults");
let searchIndex = [];
function buildSearchIndex() {
  searchIndex = scenes.map(s => ({ t: s.dataset.title, k: "بخش", target: "#" + s.id }))
    .concat(D.news.map(n => ({ t: n.title, k: "خبر", target: "#news" })))
    .concat(D.faqs.map(f => ({ t: f.q, k: "پرسش", target: "#faq" })))
    .concat(D.projects.map(p => ({ t: p.title, k: "طرح", target: "#projects" })));
}
const norm = s => s.replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/\u200c/g, " ").trim().toLowerCase();
function doSearch() {
  const q = norm(searchInput.value);
  if (q.length < 2) { searchRes.innerHTML = ""; return; }
  const hits = searchIndex.filter(r => norm(r.t).includes(q)).slice(0, 8);
  searchRes.innerHTML = hits.length
    ? hits.map(r => `<li><button data-target="${r.target}"><span>${r.t}</span><span class="sr-k">${r.k}</span></button></li>`).join("")
    : '<li class="sr-empty">موردی یافت نشد؛ عبارت دیگری را امتحان کنید.</li>';
}
function openSearch() {
  searchOv.hidden = false;
  requestAnimationFrame(() => searchOv.classList.add("open"));
  VP.style.overflow = "hidden";
  setTimeout(() => searchInput.focus(), 120);
}
function closeSearch() {
  searchOv.classList.remove("open");
  VP.style.overflow = "";
  setTimeout(() => { searchOv.hidden = true; }, 420);
}
$("#btnSearch").addEventListener("click", openSearch);
$("#searchClose").addEventListener("click", closeSearch);
searchInput.addEventListener("input", doSearch);
$$(".search-hints button").forEach(b => b.addEventListener("click", () => { searchInput.value = b.dataset.q; doSearch(); searchInput.focus(); }));
searchRes.addEventListener("click", e => {
  const b = e.target.closest("button[data-target]");
  if (b) { closeSearch(); goto(b.dataset.target); }
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") { if (!menu.hidden) closeMenu(); if (!searchOv.hidden) closeSearch(); }
});

/* ── نقطه‌های ناوبری ── */
function renderDots() {
  $("#dotsNav").innerHTML = scenes.map(s =>
    `<button class="dot" data-target="#${s.id}" aria-label="${s.dataset.title}"><span class="lbl">${s.dataset.title}</span></button>`
  ).join("");
  dots = $$("#dotsNav .dot");
  dots.forEach(d => d.addEventListener("click", () => goto(d.dataset.target)));
}

/* ── هیرو: اسلایدر سینمایی بدون متن ── */
const slider = $("#heroSlider"), heroSec = $("#hero"), heroDotsWrap = $("#heroDots");
let hslides = [], hdots = [], cur = 0, hTimer = null, hTintTimer = null, hStarted = false, hCleanup = null;
/* پنل‌های رنگی اسپلیت‌تون: ۵ پنل برای هر اسلاید (چیدمان و رنگ از CSS) */
const BANDS = "<i></i><i></i><i></i><i></i><i></i>";
const filterOf = i => (D.slides[i] && D.slides[i].filter) || "cyan";
function setHeroFilter(i) { heroSec.dataset.filter = filterOf(i); }
function slideDuration(i) {
  const s = D.slides[i];
  return (s && typeof s.duration === "number" && s.duration > 0) ? s.duration : INT;
}
function mediaFor(s, i) {
  if (s.type === "video") {
    // بدون loop تا فقط مدت مشخص‌شده پخش شود؛ muted و playsinline برای autoplay در موبایل
    return `<video src="${s.src}" poster="${s.poster || ""}" muted playsinline preload="${i === 0 ? "auto" : "metadata"}"></video>`;
  }
  const load = i === 0 ? 'fetchpriority="high"' : 'loading="lazy"';
  return `<img src="${s.src}" alt="${s.alt || ""}" ${load} decoding="async">`;
}
function pauseAllVideos() {
  hslides.forEach(sl => {
    const v = sl.querySelector("video");
    if (v) { try { v.pause(); } catch (_) {} }
  });
}
function playActiveVideo() {
  const sl = hslides[cur];
  if (!sl) return;
  const v = sl.querySelector("video");
  if (!v) return;
  try {
    v.currentTime = 0;
    const p = v.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  } catch (_) {}
}
function renderHero() {
  slider.innerHTML = D.slides.map((s, i) => {
    const filter = s.filter || "cyan";
    return `<div class="hslide${i === 0 ? " is-active" : ""}" data-filter="${filter}">
      ${mediaFor(s, i)}
      <div class="hslide-tint" aria-hidden="true">${BANDS}</div>
      <div class="hslide-seams" aria-hidden="true">${BANDS}</div>
    </div>`;
  }).join("");
  setHeroFilter(0);
  heroDotsWrap.innerHTML = D.slides.map((s, i) => {
    const dur = slideDuration(i);
    return `<button class="hdot${i === 0 ? " on" : ""}" role="tab" aria-label="اسلاید ${faNum(i + 1)}" style="--int:${dur}ms"><i></i></button>`;
  }).join("");
  hslides = $$(".hslide", slider);
  hdots = $$(".hdot", heroDotsWrap);
  hdots.forEach((d, i) => d.addEventListener("click", () => hGo(i, i > cur ? 1 : -1)));
}
function drawPageTriangle(ctx, texture, source, target) {
  const [s0,s1,s2] = source, [d0,d1,d2] = target;
  const den = s0.x*(s1.y-s2.y)+s1.x*(s2.y-s0.y)+s2.x*(s0.y-s1.y);
  if (Math.abs(den) < 0.0001) return;
  const a = (d0.x*(s1.y-s2.y)+d1.x*(s2.y-s0.y)+d2.x*(s0.y-s1.y))/den;
  const c = (d0.x*(s2.x-s1.x)+d1.x*(s0.x-s2.x)+d2.x*(s1.x-s0.x))/den;
  const e = (d0.x*(s1.x*s2.y-s2.x*s1.y)+d1.x*(s2.x*s0.y-s0.x*s2.y)+d2.x*(s0.x*s1.y-s1.x*s0.y))/den;
  const b = (d0.y*(s1.y-s2.y)+d1.y*(s2.y-s0.y)+d2.y*(s0.y-s1.y))/den;
  const d = (d0.y*(s2.x-s1.x)+d1.y*(s0.x-s2.x)+d2.y*(s1.x-s0.x))/den;
  const f = (d0.y*(s1.x*s2.y-s2.x*s1.y)+d1.y*(s2.x*s0.y-s0.x*s2.y)+d2.y*(s0.x*s1.y-s1.x*s0.y))/den;
  ctx.save();
  ctx.beginPath(); ctx.moveTo(d0.x,d0.y); ctx.lineTo(d1.x,d1.y); ctx.lineTo(d2.x,d2.y); ctx.closePath(); ctx.clip();
  ctx.transform(a,b,c,d,e,f);
  ctx.drawImage(texture,0,0);
  ctx.restore();
}
function runHeroPageTurn(oldSlide, newSlide, direction, done) {
  const source = oldSlide.querySelector(":scope > img, :scope > video");
  if (!source) { done(); return; }
  const waiting = source.tagName === "IMG" ? !source.complete : source.readyState < 2;
  if (waiting) {
    const eventName = source.tagName === "IMG" ? "load" : "loadeddata";
    let cancelled = false;
    const resume = () => { if (!cancelled) runHeroPageTurn(oldSlide,newSlide,direction,done); };
    source.addEventListener(eventName,resume,{once:true});
    return () => { cancelled=true;source.removeEventListener(eventName,resume); };
  }
  const canvas = document.createElement("canvas");
  canvas.className = "hero-page-mesh";
  canvas.setAttribute("aria-hidden","true");
  slider.appendChild(canvas);
  const ctx = canvas.getContext("2d", { alpha:true });
  const texture = document.createElement("canvas");
  const tx = texture.getContext("2d", { alpha:false });
  const cols = 34, rows = 24, duration = 1720;
  let raf = 0, started = 0, width = 0, height = 0, dpr = 1, finished = false;
  const point = (x,y,p) => {
    const mirrored = direction < 0 ? 1-x : x;
    const diagonal = (mirrored + (1-y)) * .5;
    const front = p * 1.08;
    const depth = Math.max(0, front-diagonal);
    const radius = .34;
    const angle = Math.min(Math.PI, depth/radius*Math.PI);
    const curl = depth > 0;
    const normal = direction < 0 ? -1 : 1;
    const lift = curl ? radius*(1-Math.cos(angle))*.72 : 0;
    const travel = Math.max(0,depth-radius)*2.15;
    const z = curl ? radius*Math.sin(angle) : 0;
    const perspective = 1/(1+z*.85);
    let px = x*width + normal*(lift+travel)*width*.72;
    let py = y*height - (lift+travel)*height*.72;
    const scale = 1 + z*.16;
    px = width*.5 + (px-width*.5)*perspective*scale;
    py = height*.5 + (py-height*.5)*perspective*scale - z*height*.22;
    return {x:px,y:py,z,angle,diagonal};
  };
  const paint = now => {
    if (finished) return;
    if (!started) started = now;
    const progress = Math.min(1,(now-started)/duration);
    const eased = 1-Math.pow(1-progress,3);
    const vw = slider.clientWidth, vh = slider.clientHeight;
    if (!vw || !vh) { raf=requestAnimationFrame(paint); return; }
    dpr = Math.min(window.devicePixelRatio||1,1.7);
    if (width !== vw || height !== vh) {
      width=vw;height=vh;
      canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
      canvas.style.width=width+"px";canvas.style.height=height+"px";
      texture.width=Math.round(width*dpr);texture.height=Math.round(height*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    tx.setTransform(dpr,0,0,dpr,0,0);
    tx.clearRect(0,0,width,height);
    const sw=source.videoWidth||source.naturalWidth||width;
    const sh=source.videoHeight||source.naturalHeight||height;
    if (sw && sh) {
      const scale=Math.max(width/sw,height/sh), dw=sw*scale, dh=sh*scale;
      try { tx.drawImage(source,(width-dw)/2,(height-dh)/2,dw,dh); } catch {}
    }
    ctx.clearRect(0,0,width,height);
    const vertices=[];
    for(let y=0;y<=rows;y++){
      const line=[];
      for(let x=0;x<=cols;x++){
        const u=x/cols,v=y/rows;
        line.push({sx:u*texture.width,sy:v*texture.height,...point(u,v,eased)});
      }
      vertices.push(line);
    }
    for(let y=0;y<rows;y++) for(let x=0;x<cols;x++){
      const a=vertices[y][x],b=vertices[y][x+1],c=vertices[y+1][x],d=vertices[y+1][x+1];
      drawPageTriangle(ctx,texture,[{x:a.sx,y:a.sy},{x:b.sx,y:b.sy},{x:c.sx,y:c.sy}],[a,b,c]);
      drawPageTriangle(ctx,texture,[{x:b.sx,y:b.sy},{x:d.sx,y:d.sy},{x:c.sx,y:c.sy}],[b,d,c]);
    }
    // سایهٔ نرم در امتداد جبههٔ خمیدگی، نه روی کل تصویر
    const frontX = direction < 0 ? width*(1-eased*.82) : width*eased*.82;
    const frontY = height*(1-eased*.82);
    const shadow=ctx.createLinearGradient(frontX-46,frontY+46,frontX+46,frontY-46);
    shadow.addColorStop(0,"rgba(4,12,28,0)");
    shadow.addColorStop(.48,"rgba(4,12,28,.26)");
    shadow.addColorStop(.58,"rgba(255,255,255,.32)");
    shadow.addColorStop(1,"rgba(4,12,28,0)");
    ctx.globalCompositeOperation="source-atop";
    ctx.fillStyle=shadow;ctx.fillRect(0,0,width,height);
    ctx.globalCompositeOperation="source-over";
    if(progress<1) raf=requestAnimationFrame(paint);
    else {
      finished=true;
      cancelAnimationFrame(raf);
      canvas.remove();
      done();
    }
  };
  raf=requestAnimationFrame(paint);
  return () => { finished=true;cancelAnimationFrame(raf);canvas.remove(); };
}
function hGo(n, dir) {
  const next = (n + hslides.length) % hslides.length;
  if (next === cur) return;
  if (hCleanup) {
    clearTimeout(hCleanup.t);
    hCleanup.cancel?.();
    hCleanup.el.classList.remove("is-active","under","is-turning","mesh-hidden");
    hCleanup.el.querySelector(".hcurl-sheet")?.remove();
    hCleanup = null;
  }
  pauseAllVideos();
  const prev=cur;
  const ps=hslides[prev], ns=hslides[next];
  cur=next;
  setHeroFilter(cur);
  ns.classList.remove("is-active","under","is-turning");
  void ns.offsetWidth;
  ns.classList.add("is-active","under");
  ps.classList.add("is-active","is-turning","mesh-hidden");
  const cancel=runHeroPageTurn(ps,ns,dir,()=>{
    ps.classList.remove("is-active","under","is-turning","mesh-hidden");
    ns.classList.remove("under");
    hCleanup=null;
  });
  hCleanup={el:ps,cancel,t:setTimeout(()=>{
    cancel?.();
    ps.classList.remove("is-active","under","is-turning","mesh-hidden");
    ns.classList.remove("under");
    hCleanup=null;
  },2100)};
  hdots.forEach((d,i)=>{
    d.classList.remove("on");
    if(i===cur){d.style.setProperty("--int",slideDuration(cur)+"ms");void d.offsetWidth;d.classList.add("on");}
  });
  playActiveVideo();
  hSchedule();
}
function hSchedule() {
  clearTimeout(hTimer);
  if (hStarted && !document.hidden) {
    hTimer = setTimeout(() => hGo(cur + 1, 1), slideDuration(cur));
  }
}
function heroStart() {
  if (hStarted) return;
  hStarted = true;
  const d = hdots[0];
  if (d) {
    d.style.setProperty("--int", slideDuration(0) + "ms");
    d.classList.remove("on");
    void d.offsetWidth;
    d.classList.add("on");
  }
  playActiveVideo();
  hSchedule();
}
$(".hero-prev").addEventListener("click", () => hGo(cur - 1, -1));
$(".hero-next").addEventListener("click", () => hGo(cur + 1, 1));
document.addEventListener("visibilitychange", () => {
  heroSec.classList.toggle("paused", document.hidden);
  if (document.hidden) {
    clearTimeout(hTimer);
    clearTimeout(hTintTimer);
    pauseAllVideos();
  } else {
    playActiveVideo();
    hSchedule();
  }
});
let swX = 0, swY = 0;
heroSec.addEventListener("pointerdown", e => { swX = e.clientX; swY = e.clientY; });
heroSec.addEventListener("pointerup", e => {
  if (e.target.closest("button")) return;
  const dx = e.clientX - swX, dy = e.clientY - swY;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) hGo(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
});

/* پارالاکس پنل‌های رنگی با حرکت ماوس (فقط دسکتاپ و بدون «کاهش حرکت») */
if (FINE && !RM) {
  let px = 0, pRaf = 0;
  heroSec.addEventListener("pointermove", e => {
    px = (e.clientX / innerWidth - 0.5) * 2;
    if (!pRaf) pRaf = requestAnimationFrame(() => { pRaf = 0; slider.style.setProperty("--mx", px.toFixed(3)); });
  }, { passive: true });
  heroSec.addEventListener("pointerleave", () => slider.style.setProperty("--mx", 0));
}

/* دکمهٔ ثبت‌نام / ورود: نقطهٔ سبز فقط در بازهٔ ثبت‌نام (config.regStart تا config.deadline) */
(() => {
  const b = $("#btnAuth");
  if (!b) return;
  const now = Date.now();
  const open = now >= REGSTART && now <= DEADLINE;
  b.classList.toggle("is-open", open);
  if (open) b.title = "ثبت‌نام جشنواره باز است";
})();

/* ── درباره: پارالاکس لایه‌ها ── */
/* ── درباره جشنواره: پیام‌ها با اسکرول داخل #viewport ── */
function initAboutMessages() {
  const sec = $("#about");
  const msgs = D.aboutMessages || [];
  if (!sec || !msgs.length) return;

  const copy = $(".about-copy", sec);
  const elRole = $("#aboutRole");
  const elTitle = $("#aboutTitle");
  const elText = $("#aboutText");
  const elAuthor = $("#aboutAuthor");
  const elAuthorRole = $("#aboutAuthorRole");
  const elThumb = $("#aboutThumb");
  const elMain = $("#aboutMainImg");
  const elCardImg = $("#aboutCardImg");
  const elCardLabel = $("#aboutCardLabel");
  const elCount = $("#aboutCount");
  const elProg = $("#aboutProg");
  const btnPrev = $("#aboutPrev");
  const btnNext = $("#aboutNext");

  let idx = 0;
  let locked = false;
  const n = msgs.length;
  const unit = () => Math.max(Math.round(VP.clientHeight * 0.9), 480);

  function setHeight() {
    sec.style.height = (n * unit()) + "px";
  }
  setHeight();
  window.addEventListener("resize", setHeight);

  function paint(i, animate) {
    const m = msgs[i];
    if (!m) return;
    const apply = () => {
      if (elRole) elRole.textContent = m.role || "";
      if (elTitle) elTitle.textContent = m.title || "";
      if (elText) elText.textContent = m.text || "";
      if (elAuthor) elAuthor.textContent = m.author || "";
      if (elAuthorRole) elAuthorRole.textContent = m.role || "";
      if (elThumb) elThumb.src = m.thumb || m.img || "pic.jpg";
      if (elMain) {
        elMain.style.opacity = "0";
        const next = m.img || "sazman.jpg";
        const img = new Image();
        img.onload = () => { elMain.src = next; elMain.style.opacity = "1"; };
        img.src = next;
      }
      if (elCardImg) elCardImg.src = m.thumb || m.img || "pic.jpg";
      if (elCardLabel) elCardLabel.textContent = m.title || "";
      if (elCount) elCount.textContent = faNum(i + 1) + " / " + faNum(n);
      if (elProg) elProg.style.width = (((i + 1) / n) * 100).toFixed(1) + "%";
      if (btnPrev) btnPrev.disabled = i <= 0;
      if (btnNext) btnNext.disabled = i >= n - 1;
      if (copy) copy.classList.remove("is-swap");
      locked = false;
    };
    if (animate && copy) {
      locked = true;
      copy.classList.add("is-swap");
      setTimeout(apply, 260);
    } else apply();
  }

  function sectionTop() {
    const vr = VP.getBoundingClientRect();
    const sr = sec.getBoundingClientRect();
    return VP.scrollTop + (sr.top - vr.top);
  }

  function go(i, fromBtn) {
    i = Math.max(0, Math.min(n - 1, i));
    if (i === idx && fromBtn) return;
    idx = i;
    paint(idx, true);
    if (fromBtn) {
      const top = sectionTop() + idx * unit() + 2;
      VP.scrollTo({ top, behavior: RM ? "auto" : "smooth" });
    }
  }

  paint(0, false);

  if (btnPrev) btnPrev.addEventListener("click", () => go(idx - 1, true));
  if (btnNext) btnNext.addEventListener("click", () => go(idx + 1, true));

  let ticking = false;
  function onVPScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const top = sectionTop();
      const local = VP.scrollTop - top;
      if (local < -VP.clientHeight || local > sec.offsetHeight + VP.clientHeight) return;
      let i = Math.round(local / unit());
      i = Math.max(0, Math.min(n - 1, i));
      if (i !== idx && !locked) {
        idx = i;
        paint(idx, true);
      }
    });
  }
  VP.addEventListener("scroll", onVPScroll, { passive: true });

  if (FINE && !RM) {
    const layers = $$("#aboutVis [data-depth]");
    sec.addEventListener("mousemove", e => {
      const r = sec.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - 0.5;
      const dy = (e.clientY - r.top) / r.height - 0.5;
      layers.forEach(l => {
        const d = +l.dataset.depth;
        l.style.transform = `translate3d(${(-dx * d).toFixed(1)}px, ${(-dy * d).toFixed(1)}px, 0)`;
      });
    });
    sec.addEventListener("mouseleave", () => layers.forEach(l => { l.style.transform = ""; }));
  }
}
function initParallax() { /* جابه‌جا شد به initAboutMessages */ }


/* ── تیلت سه‌بعدی ── */
function bindTilt(scope) {
  if (!FINE || RM) return;
  $$("[data-tilt]", scope).forEach(el => {
    if (el._tilt) return;
    el._tilt = 1;
    el.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse" || $("#winRail").classList.contains("dragging")) return;
      const r = el.getBoundingClientRect();
      const rx = ((e.clientY - r.top) / r.height - 0.5) * -7;
      const ry = ((e.clientX - r.left) / r.width - 0.5) * 7;
      el.style.transform = `perspective(800px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    });
    el.addEventListener("pointerleave", () => { el.style.transform = ""; });
  });
}


/* ── دوره‌های جشنواره (هویت) ── */
function renderYears() {
  const rail = $("#yearsRail");
  if (!rail || !D.years) return;
  const COL = ["#8b5cf6", "#06b6d4", "#4f46e5", "#ec4899", "#f59e0b"];
  const n = D.years.length;
  const build = () => {
    const mob = window.innerWidth < 768;
    const STEP = mob ? 190 : 235, PAD = mob ? 90 : 130, YH = 112, YL = 240;
    const S = mob ? 88 : 112;
    const W = n * STEP + PAD * 2, H = 430;
    // مرکز هر گره؛ اولین دوره سمت راست
    const P = D.years.map((y, i) => ({ y, i, x: W - PAD - STEP / 2 - i * STEP, yy: i % 2 ? YL : YH, c: COL[i % COL.length] }));
    const A = P.slice().reverse();
    let d = `M ${A[0].x - STEP * .5} ${A[0].yy} L ${A[0].x} ${A[0].yy}`;
    for (let k = 1; k < A.length; k++) { const a = A[k - 1], b = A[k], m = (a.x + b.x) / 2; d += ` C ${m} ${a.yy} ${m} ${b.yy} ${b.x} ${b.yy}`; }
    const L = A[A.length - 1]; d += ` L ${L.x + STEP * .5} ${L.yy}`;
    const stops = A.map(p => `<stop offset="${(p.x / W).toFixed(4)}" stop-color="${p.c}"/>`).join("");
    rail.innerHTML = `<div class="yw-track" style="width:${W}px;height:${H}px;--s:${S}px">
      <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="ywg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="0">${stops}</linearGradient></defs>
        <path d="${d}" fill="none" stroke="url(#ywg)" stroke-opacity=".16" stroke-width="12" stroke-linecap="round"/>
        <path d="${d}" fill="none" stroke="url(#ywg)" stroke-width="3.5" stroke-linecap="round"/></svg>
      ${P.map(p => `<a class="yw-node" href="${p.y.url}" target="_blank" rel="noopener" style="left:${p.x}px;top:${p.yy - 16 - S / 2}px;--c:${p.c}" aria-label="جشنواره خوارزمی ${p.y.year}">
        <span class="yw-dia"><i><img src="${p.y.img}" alt="${p.y.title}" loading="lazy" decoding="async"></i></span>
        <span class="yw-year">${p.y.year}</span><span class="yw-cap">${p.y.title}</span>
        <span class="yw-go">مشاهده دوره <i class="bi bi-arrow-left"></i></span></a>`).join("")}
    </div>`;
    upd();
  };
  const bar = $("#yearsProg");
  const upd = () => {
    if (!bar) return;
    const max = rail.scrollWidth - rail.clientWidth, w = Math.max(.1, rail.clientWidth / (rail.scrollWidth || 1));
    const r = max > 0 ? Math.min(1, Math.abs(rail.scrollLeft) / max) : 0;
    bar.style.width = w * 100 + "%"; bar.style.right = r * (1 - w) * 100 + "%";
  };
  rail.addEventListener("scroll", upd, { passive: true });
  let lastMob = window.innerWidth < 768;
  window.addEventListener("resize", () => { const m = window.innerWidth < 768; if (m !== lastMob) { lastMob = m; build(); } else upd(); });
  build();
  const step = () => 235 * 2;
  const prev = $(".years-prev"), next = $(".years-next");
  if (prev) prev.addEventListener("click", () => { rail.scrollBy({ left: step(), behavior: "smooth" }); });
  if (next) next.addEventListener("click", () => { rail.scrollBy({ left: -step(), behavior: "smooth" }); });
  let down = false, sx = 0, sl = 0, moved = 0;
  rail.addEventListener("pointerdown", e => {
    if (e.pointerType !== "mouse") return;
    down = true; moved = 0; sx = e.clientX; sl = rail.scrollLeft;
  });
  window.addEventListener("pointermove", e => {
    if (!down) return;
    const dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx));
    if (moved > 6) { rail.classList.add("is-drag"); rail.scrollLeft = sl - dx; }
  });
  ["pointerup", "pointercancel"].forEach(ev => window.addEventListener(ev, () => { down = false; rail.classList.remove("is-drag"); }));
  rail.addEventListener("click", e => { if (moved > 8) { e.preventDefault(); e.stopPropagation(); moved = 0; } }, true);
  rail.addEventListener("dragstart", e => e.preventDefault());
}

/* ── برگزیدگان ── */
const rail = $("#winRail"), wtInd = $("#wtInd");
function winnerCard(w, i) {
  return `<article class="wcard" style="--d:${i}"><div class="wcard-in" data-tilt><div class="wframe"><img src="${w.img}" alt="${w.name}" loading="lazy" decoding="async"><div class="wover"><p>${w.work}</p><span class="wlink">مشاهده پروفایل <i class="bi bi-arrow-left"></i></span></div></div><div class="wmeta"><span class="wperiod">${w.period}</span><h3>${w.name}</h3><span class="wfield">${w.field}</span></div></div></article>`;
}
function renderWinners(g) {
  rail.innerHTML = D.winners[g].map(winnerCard).join("");
  rail.scrollLeft = 0;
  bindTilt(rail);
}
function moveInd(btn) {
  if (!btn) return;
  const tabs = btn.parentElement;
  wtInd.style.width = btn.offsetWidth + "px";
  wtInd.style.right = (tabs.clientWidth - btn.offsetLeft - btn.offsetWidth) + "px";
}
function initWinners() {
  if (!$("#winRail")) return;
  renderWinners("main");
  let swapT = null;
  $$(".wtab").forEach(b => b.addEventListener("click", () => {
    $$(".wtab").forEach(x => { x.classList.remove("active"); x.setAttribute("aria-selected", "false"); });
    b.classList.add("active");
    b.setAttribute("aria-selected", "true");
    moveInd(b);
    rail.classList.add("swap");
    clearTimeout(swapT);
    swapT = setTimeout(() => { renderWinners(b.dataset.g); rail.classList.remove("swap"); }, 260);
  }));
  let down = false, sx = 0, sl = 0, moved = 0;
  rail.addEventListener("pointerdown", e => {
    down = true; moved = 0; sx = e.clientX; sl = rail.scrollLeft;
    rail.classList.add("dragging");
    rail.setPointerCapture(e.pointerId);
  });
  rail.addEventListener("pointermove", e => {
    if (!down) return;
    const dx = e.clientX - sx;
    moved = Math.max(moved, Math.abs(dx));
    rail.scrollLeft = sl - dx;
  });
  ["pointerup", "pointercancel"].forEach(ev => rail.addEventListener(ev, () => { down = false; rail.classList.remove("dragging"); }));
  rail.addEventListener("click", e => { if (moved > 8) { e.preventDefault(); e.stopPropagation(); moved = 0; } }, true);
  const step = () => (rail.querySelector(".wcard") ? rail.querySelector(".wcard").offsetWidth + 26 : 280);
  $(".rail-prev").addEventListener("click", () => rail.scrollBy({ left: step(), behavior: RM ? "auto" : "smooth" }));
  $(".rail-next").addEventListener("click", () => rail.scrollBy({ left: -step(), behavior: RM ? "auto" : "smooth" }));
}

/* ── مودال جزئیات ── */
function openDetail(o) {
  $("#dImg").src = o.img;
  $("#dImg").alt = o.title;
  $("#dChip").textContent = o.chip;
  $("#dTitle").textContent = o.title;
  $("#dMeta").textContent = o.meta;
  $("#dDesc").textContent = o.desc;
  if (window.bootstrap) bootstrap.Modal.getOrCreateInstance($("#detailModal")).show();
}

/* ── طرح‌ها ── */
function projCard(p, i) {
  const flag = p.slot === "a" ? '<span class="pflag"><i class="bi bi-award"></i> طرح شاخص</span>' : "";
  return `<article class="pcard p-${p.slot}" data-rv="mask" data-d="${i}" data-idx="${i}" tabindex="0" role="button" aria-label="${p.title}">${flag}<div class="pimg"><img src="${p.img}" alt="${p.title}" loading="lazy" decoding="async"></div><span class="parrow"><i class="bi bi-arrow-up-left"></i></span><div class="pinfo"><span class="pchip">${p.field}</span><h3>${p.title}</h3><p class="powners">${p.owners}</p><p class="pdesc">${p.desc}</p></div></article>`;
}
function renderProjects() {
  const list = D.projects || [];
  const laneL = $("#projLaneL");
  const laneR = $("#projLaneR");
  if (!laneL || !laneR || !list.length) return;

  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const toFa = s => String(s).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
  const pad2 = n => toFa(String(n).padStart(2, "0"));

  // هر دو ردیف همه‌ی طرح‌ها را دارند؛ ردیف دوم از وسط لیست شروع می‌شود
  // تا یک عکس همزمان زیر هم قرار نگیرد
  const shift = Math.ceil(list.length / 2) % list.length;
  const orderL = list.map((_, i) => i);
  const orderR = orderL.map(i => (i + shift) % list.length);

  const card = (idx, clone) => {
    const p = list[idx];
    const flag = p.slot === "a" ? '<span class="wc-flag"><i class="bi bi-award-fill"></i> طرح شاخص</span>' : "";
    // کپی‌ها فقط برای حلقه‌ی بصری‌اند؛ از دسترس صفحه‌خوان و تب بیرون می‌مانند
    const hid = clone ? ' tabindex="-1" aria-hidden="true"' : "";
    return `<button type="button" class="works-card" data-open-proj="${idx}"${hid}>
      <img class="wc-img" src="${esc(p.img || "sazman.jpg")}" alt="${clone ? "" : esc(p.title)}" decoding="async" draggable="false">
      <span class="wc-shade"></span>
      <span class="wc-top"><span class="wc-no">${pad2(idx + 1)}</span>${flag}</span>
      <span class="wc-go"><i class="bi bi-arrow-up-left"></i></span>
      <span class="wc-body">
        <span class="wc-chip">${esc(p.field)}</span>
        <strong class="wc-title">${esc(p.title)}</strong>
        <span class="wc-owners">${esc(p.owners)}</span>
        <span class="wc-desc">${esc(p.desc)}</span>
      </span>
    </button>`;
  };

  // speed: پیکسل بر ثانیه
  const mount = (lane, order, speed) => {
    const track = document.createElement("div");
    track.className = "works-track loop";
    lane.replaceChildren(track);

    // یک دور را می‌سازیم تا عرض واقعی‌اش مشخص شود
    track.innerHTML = order.map(i => card(i, false)).join("");
    const oneW = track.offsetWidth || 1;
    const reps = Math.max(1, Math.ceil((lane.clientWidth || innerWidth) / oneW));

    // نیمه‌ی اول باید دست‌کم به پهنای ردیف برسد و نیمه‌ی دوم کپی دقیقش باشد؛
    // انیمیشن ۵۰٪ جابه‌جا می‌شود و دقیقاً روی نیمه‌ی دوم می‌نشیند
    let html = "";
    for (let r = 0; r < reps * 2; r++) html += order.map(i => card(i, r > 0)).join("");
    track.innerHTML = html;
    track.style.setProperty("--dur", (oneW * reps / speed).toFixed(1) + "s");
  };

  let lastW = 0;
  const build = () => {
    lastW = innerWidth;
    mount(laneL, orderL, 44);
    mount(laneR, orderR, 36);
  };
  build();

  // با تغییر اندازه فقط وقتی دوباره می‌سازیم که لازم باشد؛ وگرنه انیمیشن می‌پرد
  let rzT = null;
  window.addEventListener("resize", () => {
    clearTimeout(rzT);
    rzT = setTimeout(() => {
      const short = [laneL, laneR].some(l => l.firstElementChild.scrollWidth / 2 < l.clientWidth);
      if (innerWidth !== lastW || short) build();
    }, 200);
  });

  [laneL, laneR].forEach(lane => {
    lane.addEventListener("click", e => {
      const btn = e.target.closest("[data-open-proj]");
      const p = btn && list[+btn.dataset.openProj];
      if (!p) return;
      openDetail({ img: p.img, chip: p.field, title: p.title, meta: p.owners, desc: p.desc });
    });
  });
}

/* ── مسیر زمانی: زیگزاگ عمودی و متحرک ── */
const TL = { sel: 0, w: 0, total: 0, cum: [], cur: 0, raf: 0, intro: false, touched: false, hover: false, live: false, timer: 0, base: null, fill: null, shown: false };
const TL_STATE = { done: "انجام شد", active: "در حال انجام", next: "به‌زودی" };
const SVGNS = "http://www.w3.org/2000/svg";

function tlPaint(L) {
  TL.cur = L;
  if (!TL.base) return;
  TL.fill.style.strokeDashoffset = Math.max(0, TL.total - L);
  const p = TL.base.getPointAtLength(L);
  $("#tlRunner").style.transform = `translate(${p.x}px,${p.y}px)`;
}
function tlMove(to, dur) {
  cancelAnimationFrame(TL.raf);
  if (RM || dur <= 0) { tlPaint(to); return; }
  const from = TL.cur, t0 = performance.now();
  const step = now => {
    const k = Math.min(1, (now - t0) / dur);
    tlPaint(from + (to - from) * (1 - Math.pow(1 - k, 3)));
    if (k < 1) TL.raf = requestAnimationFrame(step);
  };
  TL.raf = requestAnimationFrame(step);
}

function tlBuild() {
  const track = $("#tlTrack"), box = $("#tlNodes"), svg = $("#tlSvg");
  if (!track) return;
  const W = Math.round(track.clientWidth);
  if (!W) return;
  TL.w = W;
  const st = D.stages, n = st.length;
  const wide = W >= 440;                       // دسکتاپ: گره‌ها یک‌درمیان چپ و راست | موبایل: فشرده کنار لبه
  const pitch = wide ? 98 : 86, padT = 32;
  const H = padT * 2 + pitch * (n - 1);
  const a = wide ? Math.max(40, Math.min(104, W * 0.15)) : 17;
  const cx = wide ? W / 2 : W - 40;
  const pts = st.map((_, i) => ({ x: cx + (i % 2 === 0 ? a : -a), y: padT + i * pitch }));
  const seg = (p, q) => { const ym = (p.y + q.y) / 2; return ` C${p.x},${ym} ${q.x},${ym} ${q.x},${q.y}`; };

  /* مسیر زیگزاگ */
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < n; i++) d += seg(pts[i - 1], pts[i]);
  svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  $("#tlg").setAttribute("y2", H);
  track.style.height = H + "px";
  const base = $(".tl-base", svg), fill = $(".tl-fill", svg);
  base.setAttribute("d", d); fill.setAttribute("d", d);

  /* طول تجمعی تا هر گره (برای حرکت نقطه و پر شدن خط) */
  const tmp = document.createElementNS(SVGNS, "path");
  svg.appendChild(tmp);
  TL.cum = [0];
  let acc = 0;
  for (let i = 1; i < n; i++) {
    tmp.setAttribute("d", `M${pts[i - 1].x},${pts[i - 1].y}` + seg(pts[i - 1], pts[i]));
    acc += tmp.getTotalLength();
    TL.cum.push(acc);
  }
  tmp.remove();
  TL.total = base.getTotalLength();
  TL.base = base; TL.fill = fill;
  $("#tlComet").style.offsetPath = `path("${d}")`;
  fill.style.strokeDasharray = TL.total;

  /* گره‌ها */
  const xmin = cx - a;
  box.innerHTML = st.map((s, i) => {
    const p = pts[i];
    const right = wide && i % 2 === 0;           // برچسب سمت راستِ نقطه
    const ic = s.state === "done" ? '<i class="bi bi-check-lg"></i>' : "";
    let pos, lw, mg = "";
    if (wide) {
      lw = right ? W - (p.x + 26) - 2 : p.x - 26 - 2;
      pos = right ? `left:${p.x - 12}px` : `right:${W - p.x - 12}px`;
    } else {
      lw = xmin - 26 - 4;
      pos = `right:${W - p.x - 12}px`;
      if (p.x > xmin) mg = `margin-right:${p.x - xmin}px;`;
    }
    const dl = ((TL.cum[i] / TL.total) * 1.7).toFixed(2);
    return `<button type="button" role="listitem" class="tl-btn ${right ? "r" : "l"} ${s.state}${i === TL.sel ? " sel" : ""}" data-i="${i}" aria-label="${s.title} — ${s.date}" aria-current="${i === TL.sel ? "step" : "false"}" style="top:${p.y}px;${pos};--dl:${dl}s"><span class="tl-dot">${ic}</span><span class="tl-label" style="width:${Math.max(90, lw)}px;${mg}"><span class="tl-date-s">${s.date}</span><span class="tl-name">${s.title}</span></span></button>`;
  }).join("");

  track.classList.toggle("tl-static", TL.intro || RM);
  tlPaint(TL.intro ? TL.cum[TL.sel] : 0);
}

function tlShow(i) {
  const s = D.stages[i];
  $("#tlDetail").innerHTML =
    `<div class="tl-photo"><img src="${s.img}" alt="${s.title}" decoding="async"></div>` +
    `<div class="tl-info"><span class="tl-date"><i class="bi bi-calendar-event"></i>${s.date}</span><h3>${s.title}</h3><p>${s.text || s.desc}</p><span class="tl-badge ${s.state}">${TL_STATE[s.state]}</span></div>`;
  TL.shown = true;
}

function tlSelect(i, user) {
  if (user) { TL.touched = true; tlAuto(); }
  if (i === TL.sel && TL.shown) return;
  TL.sel = i;
  $$(".tl-btn").forEach((b, k) => {
    b.classList.toggle("sel", k === i);
    b.setAttribute("aria-current", k === i ? "step" : "false");
  });
  tlShow(i);
  const dist = Math.abs(TL.cum[i] - TL.cur);
  tlMove(TL.cum[i], Math.max(650, Math.min(1400, dist * 3.2)));
  if (user && matchMedia("(max-width: 991.98px)").matches)
    $("#tlDetail").scrollIntoView({ block: "nearest", behavior: RM ? "auto" : "smooth" });
}

function tlAuto() {
  clearInterval(TL.timer); TL.timer = 0;
  if (RM || TL.touched || !TL.live || !TL.intro) return;
  TL.timer = setInterval(() => {
    if (TL.hover) return;
    tlSelect((TL.sel + 1) % D.stages.length, false);
  }, 6500);
}

function tlIntro() {
  if (TL.intro) return;
  TL.intro = true;
  $("#tlTrack").classList.add("tl-in");
  tlMove(TL.cum[TL.sel], 2200);
  D.stages.forEach(s => { const im = new Image(); im.src = s.img; });
}

function renderTimeline() {
  const track = $("#tlTrack");
  if (!track) return;
  const cur = D.stages.findIndex(s => s.state === "active");
  TL.sel = cur >= 0 ? cur : 0;
  tlBuild();
  tlShow(TL.sel);

  const nodes = $("#tlNodes");
  nodes.addEventListener("click", e => {
    const b = e.target.closest(".tl-btn");
    if (b) tlSelect(+b.dataset.i, true);
  });
  nodes.addEventListener("keydown", e => {
    const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const i = Math.max(0, Math.min(D.stages.length - 1, TL.sel + dir));
    tlSelect(i, true);
    const b = $$(".tl-btn")[i];
    if (b) b.focus({ preventScroll: true });
  });
  const lay = $("#tlLayout");
  lay.addEventListener("mouseenter", () => { TL.hover = true; });
  lay.addEventListener("mouseleave", () => { TL.hover = false; });
  lay.addEventListener("focusin", () => { TL.hover = true; });
  lay.addEventListener("focusout", () => { TL.hover = false; });

  new IntersectionObserver(es => es.forEach(en => {
    TL.live = en.isIntersecting;
    if (en.isIntersecting) tlIntro();
    tlAuto();
  }), { root: VP, threshold: 0.2 }).observe(track);
  if (window.ResizeObserver) new ResizeObserver(sizeTimeline).observe(track);
}
function sizeTimeline() {
  const track = $("#tlTrack");
  if (!track || Math.round(track.clientWidth) === TL.w) return;
  tlBuild();
}

/* ── پرسش‌های متداول ── */
function renderFaq() {
  const list = $("#faqList");
  list.innerHTML = D.faqs.map((f, i) =>
    `<div class="faq-item${i === 0 ? " open" : ""}" data-cat="${f.cat}" data-rv="up" data-d="${i}"><button class="faq-q" aria-expanded="${i === 0}"><span class="fq-num">${faNum(String(i + 1).padStart(2, "0"))}</span><span class="fq-txt">${f.q}</span><span class="fq-ic"></span></button><div class="faq-a"><div class="faq-a-in"><p>${f.a}</p></div></div></div>`
  ).join("");
  list.addEventListener("click", e => {
    const q = e.target.closest(".faq-q");
    if (!q) return;
    const item = q.parentElement;
    const wasOpen = item.classList.contains("open");
    $$(".faq-item.open", list).forEach(o => { o.classList.remove("open"); $(".faq-q", o).setAttribute("aria-expanded", "false"); });
    if (!wasOpen) { item.classList.add("open"); q.setAttribute("aria-expanded", "true"); }
  });
  $$(".fchip").forEach(ch => ch.addEventListener("click", () => {
    $$(".fchip").forEach(x => x.classList.remove("active"));
    ch.classList.add("active");
    const cat = ch.dataset.cat;
    $$(".faq-item", list).forEach(it => it.classList.toggle("d-none", cat !== "all" && it.dataset.cat !== cat));
    $$(".faq-item.open", list).forEach(o => o.classList.remove("open"));
    const first = $(".faq-item:not(.d-none)", list);
    if (first) { first.classList.add("open"); $(".faq-q", first).setAttribute("aria-expanded", "true"); }
  }));
}

/* ── شمارش معکوس: ساعت ورق‌زن (روز ← ساعت ← دقیقه، با شروع از صفر در هر ورود به بخش) ── */
function initCountdown() {
  const section = $("#deadline"), timer = $(".cd-grid", section);
  const cards = ["#cdD", "#cdH", "#cdM"].map(id => $(id, timer));
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  $("#cdLabel", section).textContent = D.config.deadlineLabel;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const fa2 = v => faNum(String(v).padStart(2, "0"));
  let token = 0, playing = false;

  function face(half, value, flap = false) {
    const el = document.createElement("span");
    el.className = `cd-half cd-${half}${flap ? " cd-flap" : ""}`;
    el.dataset.value = value;
    return el;
  }

  function show(card, next, animate, ms = 1200) {
    const prev = card.dataset.value;
    if (prev === next) return;
    card.dataset.value = next;
    const flip = prev !== undefined && animate;
    const top = face("top", next), bottom = face("bottom", flip ? prev : next);
    card.replaceChildren(top, bottom);
    if (!flip) return;
    const outgoing = face("top", prev, true), incoming = face("bottom", next, true);
    top.classList.add("cd-lit");
    bottom.classList.add("cd-cast");
    card.style.setProperty("--t", ms + "ms");
    incoming.addEventListener("animationend", e => {
      if (e.animationName !== "cdFall") return;
      bottom.dataset.value = next;
      bottom.classList.remove("cd-cast");
      top.classList.remove("cd-lit");
      outgoing.remove();
      incoming.remove();
    });
    card.append(outgoing, incoming);
  }

  // ضربهٔ کوچک وقتی ورقِ آخرِ هر کارت می‌نشیند
  function land(card) {
    card.classList.remove("cd-land");
    void card.offsetWidth;
    card.classList.add("cd-land");
  }

  const remaining = () => {
    const total = Math.ceil(Math.max(0, DEADLINE - Date.now()) / 1000);
    return [Math.floor(total / 86400), Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60];
  };
  const setLabel = n => timer.setAttribute("aria-label", `زمان باقی‌مانده: ${fa2(n[0])} روز، ${fa2(n[1])} ساعت و ${fa2(n[2])} دقیقه`);
  const paint = animate => { const n = remaining(); cards.forEach((c, i) => show(c, fa2(n[i]), animate)); setLabel(n); };
  const toZero = () => { token++; playing = false; cards.forEach(c => show(c, fa2(0), false)); };

  /* با هر ورود به بخش: از صفر شروع می‌شود؛ اول روز، بعد ساعت، بعد دقیقه می‌شمارد.
     وسطِ شمارش ورق‌ها سریع و پشت‌سرهم می‌خورند و سه ورق آخر هر کارت کندتر می‌شوند تا ورقِ نهایی نرم بنشیند */
  const CRUISE_BUDGET = 6600, CRUISE_MIN = 270, CRUISE_MAX = 450;
  const TAIL = [700, 500];      // فاصلهٔ ورق یکی‌مانده‌به‌آخر و دومی‌مانده‌به‌آخر
  const LAST_FLIP = 1700;

  async function play() {
    const my = ++token;
    const target = remaining();
    setLabel(target);
    cards.forEach(c => show(c, fa2(0), false));
    if (reducedMotion.matches) { paint(false); return; }
    playing = true;
    await wait(500);
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i], end = target[i];
      const cruise = Math.max(CRUISE_MIN, Math.min(CRUISE_MAX, CRUISE_BUDGET / Math.max(end - TAIL.length, 1)));
      for (let v = 1; v <= end; v++) {
        if (my !== token) return;
        const left = end - v;
        const gap = left === 0 ? LAST_FLIP : left <= TAIL.length ? TAIL[left - 1] : cruise;
        show(card, fa2(v), true, gap * .94);
        if (left === 0) setTimeout(() => { if (my === token) land(card); }, gap * .8);
        await wait(gap);
      }
      await wait(450);
    }
    if (my !== token) return;
    playing = false;
    paint(true);   // اگر در حین شمارش دقیقه‌ای عوض شده باشد
  }

  let wasLive = false;
  const sync = () => {
    const live = section.classList.contains("is-live");
    if (live === wasLive) return;
    wasLive = live;
    live ? play() : toZero();
  };
  new MutationObserver(sync).observe(section, { attributes: true, attributeFilter: ["class"] });

  function tick() {
    const ms = Math.max(0, DEADLINE - Date.now());
    const total = Math.ceil(ms / 1000);
    setLabel(remaining());
    if (!playing && wasLive) paint(!reducedMotion.matches && !document.hidden);
    if (total > 0) setTimeout(tick, ms - (total - 1) * 1000);
    else section.classList.add("ended");
  }

  toZero();
  sync();
  tick();
}

/* ── اخبار: ریل تک‌ردیفی با اسکرول افقی ── */
const NEWS_COLOR = { "اطلاعیه": "#4f46e5", "داوری": "#8b5cf6", "رویداد": "#0891b2", "دستاورد": "#d97706", "گزارش": "#059669", "فراخوان": "#e11d48" };
function newsCard(n, i) {
  const no = (i < 9 ? "۰" : "") + faNum(i + 1);
  return `<article class="nc" style="--c:${NEWS_COLOR[n.cat] || "#4f46e5"}" data-rv="up" data-d="${Math.min(i, 3) + 1}" data-idx="${i}" tabindex="0" role="button"><div class="nc-img"><img src="${n.img}" alt="${n.title}" loading="lazy" decoding="async" draggable="false"><span class="nc-no">${no}</span></div><div class="nc-meta"><span class="nc-cat">${n.cat}</span><span class="nc-date"><i class="bi bi-clock"></i>${n.date}</span></div><h3>${n.title}</h3><p>${n.excerpt}</p><div class="nc-foot"><span>ادامه خبر</span><i class="bi bi-arrow-up-left nc-go" aria-hidden="true"></i></div></article>`;
}
function renderNews() {
  const rail = $("#newsGrid");
  rail.innerHTML = D.news.map(newsCard).join("");
  const cards = [...rail.children];
  const prev = $("#newsPrev"), next = $("#newsNext"), thumb = $("#newsThumb"), count = $("#newsCount");
  const dirNext = getComputedStyle(rail).direction === "rtl" ? -1 : 1;   // جهت اسکرول به خبر قدیمی‌تر

  /* نوار پیشرفت، شمارنده و وضعیت دکمه‌ها */
  let ticking = false;
  const update = () => {
    ticking = false;
    const max = rail.scrollWidth - rail.clientWidth;
    const pos = Math.abs(rail.scrollLeft);
    const w = rail.clientWidth / rail.scrollWidth;
    thumb.style.width = Math.min(100, w * 100) + "%";
    thumb.style.right = (max > 0 ? (pos / max) * (1 - w) * 100 : 0) + "%";
    prev.disabled = pos < 4;
    next.disabled = pos > max - 4;
    const cw = cards[0].offsetWidth || 1;
    const seen = Math.min(cards.length, Math.max(1, Math.round((pos + rail.clientWidth) / cw)));
    count.innerHTML = `<b>${faNum(seen)}</b> از ${faNum(cards.length)} خبر`;
  };
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  rail.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  update();

  const step = d => rail.scrollBy({ left: d * dirNext * (cards[0].offsetWidth || 300), behavior: RM ? "auto" : "smooth" });
  next.addEventListener("click", () => { touched = true; step(1); });
  prev.addEventListener("click", () => { touched = true; step(-1); });

  /* کشیدن با ماوس (لمس و ترک‌پد به‌صورت بومی اسکرول می‌شوند) */
  let down = false, sx = 0, sl = 0, moved = 0, touched = false;
  rail.addEventListener("pointerdown", e => {
    touched = true;
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    down = true; moved = 0; sx = e.clientX; sl = rail.scrollLeft;
  });
  rail.addEventListener("wheel", () => { touched = true; }, { passive: true });
  window.addEventListener("pointermove", e => {
    if (!down) return;
    const dx = e.clientX - sx;
    moved = Math.max(moved, Math.abs(dx));
    if (moved > 5) { rail.classList.add("dragging"); rail.scrollLeft = sl - dx; }
  });
  const end = () => { down = false; rail.classList.remove("dragging"); };
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
  rail.addEventListener("click", e => {          /* بعد از کشیدن، کلیک کارت نادیده گرفته شود */
    if (moved > 5) { e.stopPropagation(); e.preventDefault(); moved = 0; }
  }, true);

  /* یک تکان کوچک برای نشان دادن قابل‌اسکرول بودن (فقط یک‌بار) */
  if (!RM) {
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      setTimeout(() => {
        if (touched) return;
        rail.classList.add("nudge");
        rail.scrollTo({ left: dirNext * 90, behavior: "smooth" });
        setTimeout(() => {
          if (!touched) rail.scrollTo({ left: 0, behavior: "smooth" });
          setTimeout(() => rail.classList.remove("nudge"), 700);
        }, 900);
      }, 1100);
    }, { root: VP, threshold: 0.6 });
    io.observe(rail);
  }

  const open = c => {
    const n = D.news[+c.dataset.idx];
    openDetail({ img: n.img, chip: n.cat, title: n.title, meta: n.date, desc: n.body || n.excerpt });
  };
  rail.addEventListener("click", e => { const c = e.target.closest("[data-idx]"); if (c) open(c); });
  rail.addEventListener("keydown", e => {
    const c = e.target.closest("[data-idx]");
    if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(c); }
  });
}

/* ── دربارهٔ جشنواره: کارت‌های پولاروید بالارونده (داخل #viewport) ── */
function initFestAbout() {
  const sec = $("#festabout");
  const cfg = D.festAbout;
  if (!sec || !cfg || !Array.isArray(cfg.cards) || !cfg.cards.length) return;

  const cards = cfg.cards, n = cards.length;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const outCubic = t => 1 - Math.pow(1 - t, 3);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pad = i => faNum(String(i).padStart(2, "0"));

  /* متن‌ها */
  let lead = esc(cfg.lead || "");
  (cfg.highlight || []).forEach(w => { lead = lead.split(esc(w)).join("<mark>" + esc(w) + "</mark>"); });
  $("#fxLead").innerHTML = lead;
  $("#fxHint").textContent = cfg.hint || "";
  $("#fxStats").innerHTML = (cfg.stats || []).map(s => `<div class="fx-stat"><b>${esc(s.v)}</b><span>${esc(s.label)}</span></div>`).join("");
  $("#fxTotal").textContent = " / " + pad(n);

  /* مراحل (ناوبری کناری) */
  const stepsEl = $("#fxSteps");
  stepsEl.innerHTML = cards.map((c, i) =>
    `<li class="fx-step"><button type="button" data-i="${i}"><span class="n">${pad(i + 1)}</span><span class="t">${esc(c.cap)}</span></button></li>`
  ).join("");
  const stepEls = $$(".fx-step", stepsEl);

  /* دسته کارت‌ها */
  const deck = $("#fxDeck"), stage = $("#fxStage");
  deck.innerHTML = '<span class="fx-back fx-b1" aria-hidden="true"></span><span class="fx-back fx-b2" aria-hidden="true"></span>' +
    cards.map((c, i) =>
      `<a class="fx-card" href="${esc(c.target)}" data-nav="${esc(c.target)}" style="--c:${esc(c.color || "#8b5cf6")};z-index:${i + 2}" tabindex="-1" aria-hidden="true">` +
        `<div class="fx-ph"><img src="${esc(c.img)}" alt="${esc(c.alt || "")}" loading="lazy" decoding="async" draggable="false"><span class="fx-num">${pad(i + 1)}</span></div>` +
        `<div class="fx-cap"><b>${esc(c.cap)}</b><span class="fx-go"><i class="bi bi-arrow-up-left"></i></span></div>` +
      `</a>`
    ).join("");
  const els = $$(".fx-card", deck);
  const nowEl = $("#fxNow"), barEl = $("#fxBar");

  /* ارتفاع بخش = (n+1) صفحه؛ کارت‌ها در حالت sticky با اسکرول بالا می‌آیند */
  const unit = () => Math.max(Math.round(VP.clientHeight * 0.92), 460);
  const setHeight = () => { sec.style.height = ((n + 1) * unit()) + "px"; };
  const sectionTop = () => VP.scrollTop + (sec.getBoundingClientRect().top - VP.getBoundingClientRect().top);
  const START = () => -0.5 * VP.clientHeight;      /* ورود کارت اول هم‌زمان با نزدیک‌شدن بخش */
  const HOLD = 0.94;                                 /* مکث پایانی */
  const pinLen = () => Math.max(1, sec.offsetHeight - VP.clientHeight);
  const progressAt = local => clamp((local - START()) / (pinLen() - START()));

  let H = 0, last = -1;
  function paint(pos) {
    const act = clamp(Math.round(pos) - 1, 0, n - 1);
    els.forEach((el, i) => {
      const c = cards[i];
      const local = pos - i;
      const e = outCubic(clamp(local));
      const d = clamp(pos - i - 1, 0, 3);          /* چند کارت روی این کارت نشسته */
      const y = (1 - e) * (H * 0.9 + 140) - d * 18;
      const rot = (c.rot || 0) * (0.35 + 0.65 * e) + d * (i % 2 ? -0.9 : 0.9);
      const sc = (0.93 + 0.07 * e) * (1 - d * 0.045);
      const ox = (c.ox || 0) * e;
      const op = local <= 0 ? 0 : Math.min(1, e * 1.8) * Math.max(0.4, 1 - d * 0.2);
      el.style.transform = `translate3d(calc(-50% + ${ox.toFixed(2)}%), calc(-50% + ${y.toFixed(1)}px), 0) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      el.style.opacity = op.toFixed(3);
      const on = i === act && op > 0.6;
      el.style.pointerEvents = on ? "auto" : "none";
      el.tabIndex = on ? 0 : -1;
      el.setAttribute("aria-hidden", on ? "false" : "true");
    });
    stepEls.forEach((li, i) => { li.classList.toggle("on", i === act); li.classList.toggle("done", i < act); });
    stepsEl.style.setProperty("--fx-p", n > 1 ? clamp((pos - 1) / (n - 1)).toFixed(3) : "1");
    nowEl.textContent = pad(act + 1);
    barEl.style.width = (clamp(pos / n) * 100).toFixed(1) + "%";
  }

  function update() {
    const local = VP.scrollTop - sectionTop();
    if (local < -VP.clientHeight * 1.2 || local > sec.offsetHeight + VP.clientHeight * 0.2) return;
    const pos = clamp(progressAt(local) / HOLD) * n;
    if (Math.abs(pos - last) < 0.0005) return;
    last = pos;
    paint(pos);
  }
  function measure() { H = stage.clientHeight; setHeight(); last = -1; update(); }

  /* کلیک روی مراحل: اسکرول تا نشستن همان کارت */
  stepsEl.addEventListener("click", e => {
    const b = e.target.closest("button[data-i]");
    if (!b) return;
    const i = +b.dataset.i;
    const p = HOLD * (i + 1) / n;
    const top = sectionTop() + START() + p * (pinLen() - START()) + 2;
    VP.scrollTo({ top, behavior: RM ? "auto" : "smooth" });
  });

  let tick = false;
  VP.addEventListener("scroll", () => {
    if (tick) return;
    tick = true;
    requestAnimationFrame(() => { tick = false; update(); });
  }, { passive: true });

  let rz = null;
  window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(measure, 100); });
  measure();
}

/* ── پادکست ── */
const audio = $("#khAudio"), podPanel = $(".pod-panel"), wave = $("#podWave");
const NB = 56;
const EPS = D.episodes.slice(0, 10);          /* حداکثر ده اپیزود */
let ep = 0, bars = [];
function seedRand(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}
function buildWave(i) {
  const rnd = seedRand(i * 77 + 13);
  wave.innerHTML = Array.from({ length: NB }, (_, k) => {
    const h = Math.round(18 + rnd() * 82);
    return `<i style="--h:${h};--i:${k}"></i>`;
  }).join("");
  bars = $$("i", wave);
}
function fmtT(s) {
  if (!isFinite(s)) return "۰۰:۰۰";
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return faNum(String(m).padStart(2, "0") + ":" + String(sec).padStart(2, "0"));
}
function loadEp(i, autoplay) {
  ep = (i + EPS.length) % EPS.length;
  const e = EPS[ep];
  audio.src = e.src;
  $("#podCover").src = e.cover;
  $("#podCover").alt = e.title;
  $("#podEp").textContent = "اپیزود " + e.n;
  $("#podTitle").textContent = e.title;
  $("#podDesc").textContent = e.desc;
  $("#podDur").textContent = e.dur;
  $("#podCur").textContent = "۰۰:۰۰";
  $("#podNote").hidden = true;
  buildWave(ep);
  $$(".ep-row").forEach((r, k) => {
    r.classList.toggle("active", k === ep);
    r.setAttribute("aria-current", k === ep ? "true" : "false");
  });
  revealEp();
  if (autoplay) audio.play().catch(() => {});
}
function updateWave() {
  const r = audio.duration ? audio.currentTime / audio.duration : 0;
  const n = Math.floor(r * NB);
  bars.forEach((b, k) => b.classList.toggle("on", k < n));
  $("#podCur").textContent = fmtT(audio.currentTime);
}
/* فهرست اپیزودها: اسکرول داخلی، محو شدن لبه‌ها و دیده‌شدن ردیف فعال */
function listFade() {
  const l = $("#epList");
  const over = l.scrollHeight - l.clientHeight > 4;
  l.style.setProperty("--mt", over && l.scrollTop > 6 ? "30px" : "0px");
  l.style.setProperty("--mb", over && l.scrollTop < l.scrollHeight - l.clientHeight - 6 ? "36px" : "0px");
}
function revealEp() {
  const l = $("#epList"), r = $$(".ep-row")[ep];
  if (!l || !r || l.scrollHeight <= l.clientHeight) return;
  l.scrollTo({ top: r.offsetTop - (l.clientHeight - r.offsetHeight) / 2, behavior: RM ? "auto" : "smooth" });
}
function initPodcast() {
  $("#epList").innerHTML = EPS.map((e, i) =>
    `<button type="button" role="listitem" class="ep-row${i === 0 ? " active" : ""}" data-ep="${i}" aria-label="اپیزود ${e.title}"><span class="ep-n">${(i < 9 ? "۰" : "") + faNum(i + 1)}</span><span class="ep-t"><b>${e.title}</b><small>${e.desc}</small></span><span class="ep-eq"><i></i><i></i><i></i></span><span class="ep-d">${e.dur}</span></button>`
  ).join("");
  $("#epCount").textContent = faNum(EPS.length) + " اپیزود";
  const list = $("#epList");
  list.addEventListener("scroll", listFade, { passive: true });
  window.addEventListener("resize", listFade);
  list.addEventListener("keydown", e => {
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const rows = [...$$(".ep-row")];
    const k = Math.max(0, Math.min(rows.length - 1, rows.indexOf(document.activeElement) + d));
    rows[k].focus();
  });
  listFade();
  loadEp(0, false);
  $("#podPlay").addEventListener("click", () => {
    if (audio.paused) audio.play().catch(() => { $("#podNote").hidden = false; });
    else audio.pause();
  });
  $("#podPrev").addEventListener("click", () => loadEp(ep - 1, !audio.paused));
  $("#podNext").addEventListener("click", () => loadEp(ep + 1, !audio.paused));
  $("#epList").addEventListener("click", e => {
    const r = e.target.closest(".ep-row");
    if (r) loadEp(+r.dataset.ep, true);
  });
  wave.addEventListener("click", e => {
    const r = wave.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (r.right - e.clientX) / r.width));
    if (audio.duration) { audio.currentTime = ratio * audio.duration; updateWave(); }
  });
  audio.addEventListener("play", () => { podPanel.classList.add("playing"); $("#podPlayIcon").className = "bi bi-pause-fill"; });
  audio.addEventListener("pause", () => { podPanel.classList.remove("playing"); $("#podPlayIcon").className = "bi bi-play-fill"; });
  audio.addEventListener("timeupdate", updateWave);
  audio.addEventListener("loadedmetadata", () => {
    $("#podDur").textContent = fmtT(audio.duration);
    const d = $$(".ep-row .ep-d")[ep];
    if (d && isFinite(audio.duration)) d.textContent = fmtT(audio.duration);
  });
  audio.addEventListener("ended", () => loadEp(ep + 1, true));
  audio.addEventListener("error", () => { $("#podNote").hidden = false; podPanel.classList.remove("playing"); $("#podPlayIcon").className = "bi bi-play-fill"; });
}

/* ── حامیان ── */
function markSvg(m, hue) {
  const c = `hsl(${hue} 75% 55%)`;
  if (m === "hex") return `<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,3 28,10 28,22 16,29 4,22 4,10" fill="${c}"/></svg>`;
  if (m === "circle") return `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12" fill="${c}"/><circle cx="16" cy="16" r="5" fill="#fff"/></svg>`;
  if (m === "tri") return `<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,4 29,27 3,27" fill="${c}"/></svg>`;
  return `<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="8" y="8" width="16" height="16" rx="3" transform="rotate(45 16 16)" fill="${c}"/></svg>`;
}
function spItem(p) {
  const ic = p.img ? `<img src="${p.img}" alt="" loading="lazy" decoding="async">` : markSvg(p.mark, p.hue);
  return `<a class="sp-item" href="${p.url}" target="_blank" rel="noopener" style="--h:${p.hue}">${ic}<span>${p.name}</span></a>`;
}
function renderSponsors() {
  const row1 = D.partners.map(spItem).join("");
  const row2 = D.partners.slice().reverse().map(spItem).join("");
  $("#spRow1").innerHTML = row1 + row1;
  $("#spRow2").innerHTML = row2 + row2;
}

/* ── آمار ── */
const PAL = [["#4f46e5", "#06b6d4"], ["#0891b2", "#10b981"], ["#f59e0b", "#f43f5e"], ["#8b5cf6", "#ec4899"], ["#10b981", "#06b6d4"], ["#f43f5e", "#8b5cf6"]];
function glyphHtml(g, pct) {
  if (g === "ring") return `<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="ring-bg" cx="32" cy="32" r="26"/><circle class="ring-p" cx="32" cy="32" r="26" pathLength="100" style="--p:${pct || 75}"/></svg>`;
  if (g === "bars") return '<span class="g-bars"><i style="--h:38%"></i><i style="--h:62%"></i><i style="--h:80%"></i><i style="--h:100%"></i></span>';
  if (g === "orbit") return '<span class="g-orbit loop"><i></i></span>';
  if (g === "pulse") return '<span class="g-pulse"><i class="loop"></i><i class="loop"></i><b></b></span>';
  if (g === "grid") {
    const cells = Array.from({ length: 9 }, (_, k) => `<i class="loop" style="--i:${k}"></i>`).join("");
    return `<span class="g-grid">${cells}</span>`;
  }
  const dots5 = Array.from({ length: 5 }, (_, k) => `<i class="loop" style="--i:${k}"></i>`).join("");
  return `<span class="g-wave">${dots5}</span>`;
}
function renderStats() {
  $("#statBand").innerHTML = D.stats.map((s, i) => {
    const c = PAL[i % PAL.length];
    return `<div class="stat" data-rv="zoom" data-d="${i + 2}" style="--acc:${c[0]};--acc2:${c[1]}"><span class="st-glyph">${glyphHtml(s.glyph, s.pct)}</span><div class="st-txt"><span class="st-num" data-count="${s.v}">۰</span><span class="st-suf">${s.suffix}</span><span class="st-label">${s.label}</span><small>${s.sub}</small></div></div>`;
  }).join("");
}
/* ── چارت Stacked Area: تعداد طرح‌ها در سه جشنواره ── */
const CH_RTL = true;               // true: قدیمی‌ترین سال سمت راست (هم‌جهت با سایت)؛ false: چپ‌به‌راست
const CH = { hidden: new Set(), idx: -1, table: false, ready: false };
const escH = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
function monoPath(pts) {            // منحنی یکنوا (Fritsch–Carlson) — بدون overshoot
  const n = pts.length, dx = [], m = [], t = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / dx[i]; }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
    if (s > 9) { const k = 3 / Math.sqrt(s); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${(pts[i][0] + h).toFixed(1)},${(pts[i][1] + t[i] * h).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)},${(pts[i + 1][1] - t[i + 1] * h).toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`;
  }
  return d;
}
function niceScale(max, ticks) {
  const raw = max / ticks, p = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map(k => k * p).find(s => s >= raw);
  return { step, top: Math.ceil(max / step) * step };
}
function renderStatChart() {
  const C = D.statChart, host = $("#statChart");
  if (!C || !host) return;
  const n = C.years.length, S = C.series;
  const tot = i => S.reduce((a, s) => a + s.values[i], 0);
  const sum = C.years.reduce((a, _, i) => a + tot(i), 0);
  const growth = Math.round((tot(n - 1) / tot(0) - 1) * 100);
  const yr = i => faNum(C.years[i]);
  host.innerHTML = `
    <div class="cc-head">
      <div class="cc-ttl">
        <span class="cc-eyebrow"><i class="bi bi-graph-up-arrow"></i>${escH(C.eyebrow)}</span>
        <h3>${escH(C.title)}</h3>
        <p>${yr(0)} تا ${yr(n - 1)} · نمودار انباشته</p>
      </div>
      <div class="cc-kpi">
        <span class="cc-kpi-num"><span class="st-num" data-count="${sum}">۰</span></span>
        <span class="cc-kpi-lbl">مجموع ${escH(C.unit)} در ${faNum(n)} سال</span>
        <span class="cc-up"><i class="bi bi-arrow-up-right"></i>${faNum(growth)}٪ رشد نسبت به ${yr(0)}</span>
      </div>
    </div>
    <div class="cc-bar">
      <div class="cc-legend" id="ccLegend" role="group" aria-label="نمایش یا پنهان‌کردن جشنواره‌ها"></div>
      <button type="button" class="cc-tbtn" id="ccTbtn" aria-pressed="false"><i class="bi bi-table"></i><span>نمایش جدول</span></button>
    </div>
    <div class="cc-plot" id="ccPlot"></div>
    <div class="cc-tablewrap" id="ccTable" hidden></div>`;

  /* راهنما (فیلتر) */
  const lg = $("#ccLegend");
  S.forEach(s => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "cc-chip"; b.dataset.key = s.key; b.setAttribute("aria-pressed", "true");
    b.style.setProperty("--c", s.color);
    const sw = document.createElement("i"), nm = document.createElement("span"), v = document.createElement("b");
    nm.textContent = s.short || s.name; b.title = s.name; v.textContent = fmt.format(s.values[n - 1]);
    b.append(sw, nm, v);
    b.addEventListener("click", () => {
      const off = CH.hidden.has(s.key);
      if (!off && S.length - CH.hidden.size === 1) return;      // دست‌کم یک سری بماند
      off ? CH.hidden.delete(s.key) : CH.hidden.add(s.key);
      b.setAttribute("aria-pressed", String(off));
      b.classList.toggle("off", !off);
      drawChart();
    });
    lg.appendChild(b);
  });

  /* جدول (جایگزین قابل‌دسترس) */
  const tb = $("#ccTable"), tbtn = $("#ccTbtn");
  const tbl = document.createElement("table");
  const head = `<thead><tr><th>سال</th>${S.map(s => `<th>${escH(s.short)}</th>`).join("")}<th>جمع</th></tr></thead>`;
  const rows = C.years.map((_, i) => `<tr><th>${yr(i)}</th>${S.map(s => `<td>${fmt.format(s.values[i])}</td>`).join("")}<td><b>${fmt.format(tot(i))}</b></td></tr>`).join("");
  tbl.innerHTML = `<caption class="visually-hidden">${escH(C.title)}</caption>${head}<tbody>${rows}</tbody>`;
  tb.appendChild(tbl);
  tbtn.addEventListener("click", () => {
    CH.table = !CH.table;
    tbtn.setAttribute("aria-pressed", String(CH.table));
    $("span", tbtn).textContent = CH.table ? "نمایش نمودار" : "نمایش جدول";
    $("i", tbtn).className = "bi " + (CH.table ? "bi-graph-up" : "bi-table");
    tb.hidden = !CH.table; $("#ccPlot").hidden = CH.table;
    host.classList.toggle("is-table", CH.table);
    if (!CH.table) drawChart();
  });

  CH.ready = true;
  drawChart();
  if (window.ResizeObserver) {
    let last = 0;
    new ResizeObserver(() => { const w = $("#ccPlot").clientWidth; if (w && Math.abs(w - last) > 2) { last = w; drawChart(); } }).observe($("#ccPlot"));
  }
}
function drawChart() {
  if (!CH.ready) return;
  const C = D.statChart, host = $("#ccPlot");
  const W = host.clientWidth;
  if (!W) return;
  const H = Math.round(Math.min(350, Math.max(250, innerHeight * 0.38)));
  const n = C.years.length, S = C.series, vis = S.filter(s => !CH.hidden.has(s.key));
  const m = { t: 18, b: 34, l: CH_RTL ? 12 : 56, r: CH_RTL ? 56 : 14 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b, step = iw / (n - 1);
  const xAt = i => CH_RTL ? W - m.r - i * step : m.l + i * step;          // i: اندیس داده
  const fullMax = Math.max(...C.years.map((_, i) => S.reduce((a, s) => a + s.values[i], 0)));
  const sc = niceScale(fullMax * 1.04, 4);                                  // مقیاس ثابت؛ پنهان‌کردن سری، مقیاس را نمی‌پرد
  const yAt = v => m.t + ih - (v / sc.top) * ih;
  const faY = fmt.format;
  const skip = W < 520 ? 2 : 1;

  /* انباشت */
  const cum = [], base = Array(n).fill(0);
  vis.forEach(s => { const lo = base.slice(); s.values.forEach((v, i) => base[i] += v); cum.push({ s, lo, hi: base.slice() }); });
  const order = [...Array(n).keys()]; if (CH_RTL) order.reverse();           // ترتیب بصری چپ→راست
  const ptsOf = arr => order.map(i => [xAt(i), yAt(arr[i])]);

  let defs = `<clipPath id="ccClip"><rect class="cc-reveal" x="0" y="0" width="${W}" height="${H}"/></clipPath>`;
  S.forEach(s => defs += `<linearGradient id="ccg-${s.key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.color}" stop-opacity=".92"/><stop offset="1" stop-color="${s.color}" stop-opacity=".5"/></linearGradient>`);

  let grid = "";
  for (let v = 0; v <= sc.top + 1e-6; v += sc.step) {
    const y = yAt(v).toFixed(1);
    grid += `<line class="${v === 0 ? "cc-base" : "cc-gl"}" x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}"/><text class="cc-yl" x="${CH_RTL ? W - m.r + 10 : m.l - 10}" y="${+y + 4}" text-anchor="${CH_RTL ? "start" : "end"}">${faY(v)}</text>`;
  }
  let xl = "";
  C.years.forEach((_, i) => { if ((n - 1 - i) % skip === 0) xl += `<text class="cc-xl" x="${xAt(i).toFixed(1)}" y="${H - 10}" text-anchor="middle">${faNum(C.years[i])}</text>`; });

  let areas = "", lines = "", pills = "";
  cum.forEach(({ s, lo, hi }) => {
    const top = monoPath(ptsOf(hi));
    const low = monoPath(ptsOf(lo).reverse()).replace(/^M/, "L");
    areas += `<path class="cc-area" d="${top}${low}Z" fill="url(#ccg-${s.key})"/>`;
    lines += `<path class="cc-line" d="${top}" stroke="${s.color}"/>`;
    const li = n - 2;                                                          // برچسب مستقیم کنار لبهٔ جدیدترین سال
    const yh = yAt(hi[li]), yl = yAt(lo[li]);
    if (W >= 480 && yl - yh > 28) {
      const label = s.short, w = label.length * 7.2 + 36, cy = (yh + yl) / 2;
      let cx = xAt(li) + (CH_RTL ? -step * 0.1 : step * 0.1); cx = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, cx));
      pills += `<g class="cc-pill" transform="translate(${(cx - w / 2).toFixed(1)},${(cy - 12).toFixed(1)})"><rect width="${w.toFixed(1)}" height="24" rx="12"/><circle cx="${CH_RTL ? w - 13 : 13}" cy="12" r="4.5" fill="${s.color}"/><text x="${CH_RTL ? w - 26 : 26}" y="16.2" text-anchor="${CH_RTL ? "end" : "start"}">${escH(label)}</text></g>`;
    }
  });

  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" tabindex="0" role="img" aria-label="${escH(C.title)}؛ برای مشاهدهٔ مقادیر هر سال با کلیدهای جهت‌نما حرکت کنید یا نمایش جدول را بزنید.">
      <defs>${defs}</defs>
      <g>${grid}</g>
      <g clip-path="url(#ccClip)">${areas}${lines}</g>
      <g class="cc-pills">${pills}</g>
      <g>${xl}</g>
      <g class="cc-hov" id="ccHov" style="display:none"><line class="cc-cross" y1="${m.t}" y2="${H - m.b}"/>${vis.map(s => `<circle class="cc-dot" r="5" fill="${s.color}" data-k="${s.key}"/>`).join("")}</g>
      <rect class="cc-hit" x="0" y="0" width="${W}" height="${H}" fill="transparent"/>
    </svg><div class="cc-tip" id="ccTip" hidden></div>`;

  const svg = $("svg", host), hov = $("#ccHov"), tip = $("#ccTip"), cross = $(".cc-cross", hov);
  const show = i => {
    CH.idx = i;
    const x = xAt(i);
    cross.setAttribute("x1", x); cross.setAttribute("x2", x);
    cum.forEach(({ s, hi }) => { const d = $(`.cc-dot[data-k="${s.key}"]`, hov); d.setAttribute("cx", x); d.setAttribute("cy", yAt(hi[i])); });
    hov.style.display = "";
    tip.replaceChildren();
    const h = document.createElement("div"); h.className = "tp-h"; h.textContent = "سال " + faNum(C.years[i]); tip.appendChild(h);
    cum.slice().reverse().forEach(({ s }) => {
      const r = document.createElement("div"), k = document.createElement("i"), v = document.createElement("b"), nm = document.createElement("span");
      r.className = "tp-r"; k.style.background = s.color; v.textContent = fmt.format(s.values[i]); nm.textContent = s.name;
      r.append(k, v, nm); tip.appendChild(r);
    });
    const t = document.createElement("div"), tv = document.createElement("b"), tl = document.createElement("span");
    t.className = "tp-t"; tv.textContent = fmt.format(base[i]); tl.textContent = "جمع";
    t.append(tv, tl); tip.appendChild(t);
    tip.hidden = false;
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let left = x + (CH_RTL ? -tw - 16 : 16);
    if (left < 4 || left + tw > W - 4) left = x + (CH_RTL ? 16 : -tw - 16);
    tip.style.left = Math.max(4, Math.min(W - tw - 4, left)) + "px";
    tip.style.top = Math.max(0, Math.min(H - m.b - th, yAt(base[i]) - th / 2)) + "px";
  };
  const hide = () => { hov.style.display = "none"; tip.hidden = true; CH.idx = -1; };
  const fromEvent = e => {
    const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * (W / r.width);
    const vx = CH_RTL ? (W - m.r - px) / step : (px - m.l) / step;
    return Math.max(0, Math.min(n - 1, Math.round(vx)));
  };
  svg.addEventListener("pointermove", e => show(fromEvent(e)));
  svg.addEventListener("pointerleave", () => { if (document.activeElement !== svg) hide(); });
  svg.addEventListener("focus", () => { if (CH.idx < 0) show(n - 1); });
  svg.addEventListener("blur", hide);
  svg.addEventListener("keydown", e => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const dir = (e.key === "ArrowLeft" ? -1 : 1) * (CH_RTL ? -1 : 1);       // جهت بصری → اندیس داده
    show(Math.max(0, Math.min(n - 1, (CH.idx < 0 ? n - 1 : CH.idx) + dir)));
  });
}

let counted = false;
function runCounters() {
  if (counted) return;
  counted = true;
  $$("[data-count]").forEach((el, i) => {
    const target = +el.dataset.count;
    if (RM) { el.textContent = fmt.format(target); return; }
    const t0 = performance.now() + i * 140, dur = 2200;
    const step = now => {
      let t = (now - t0) / dur;
      if (t < 0) t = 0;
      if (t > 1) t = 1;
      const p = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      el.textContent = fmt.format(Math.round(target * p));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

/* ── نقشهٔ موقعیت جشنواره (قاب مستقیم OpenStreetMap — بدون کلید و بدون وابستگی اضافه) ── */
function initVenueMap() {
  const V = D.venue, card = $("#venueCard"), frame = $("#venueFrame");
  if (!V || !card || !frame) return;
  const dx = V.span || 0.02, dy = dx * 0.26;                      // dy: نسبت تقریبی عرض به ارتفاع کارت
  const bbox = [V.lng - dx, V.lat - dy, V.lng + dx, V.lat + dy].map(n => n.toFixed(5)).join("%2C");
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${V.lat}%2C${V.lng}`;
  let loaded = false;
  const load = () => { frame.src = src; };
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting) && !loaded) { loaded = true; load(); io.disconnect(); } }, { root: VP, rootMargin: "400px 0px" });
  io.observe(card);

  $("#vmRoute").href = `https://www.google.com/maps/dir/?api=1&destination=${V.lat},${V.lng}`;
  $("#vmCover").addEventListener("click", () => { card.classList.add("active", "moved"); });
  card.addEventListener("pointerleave", () => card.classList.remove("active"));
  $("#vmHome").addEventListener("click", () => { card.classList.remove("active", "moved"); load(); });
  const cb = $("#vmCopy");
  cb.addEventListener("click", async () => {
    const txt = $(".vm-addr", card).textContent.trim();
    try { await navigator.clipboard.writeText(txt); } catch (e) {
      const t = document.createElement("textarea"); t.value = txt; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); } catch (_) {} t.remove();
    }
    cb.classList.add("done"); $("i", cb).className = "bi bi-check-lg"; $("span", cb).textContent = "کپی شد";
    setTimeout(() => { cb.classList.remove("done"); $("i", cb).className = "bi bi-clipboard"; $("span", cb).textContent = "کپی نشانی"; }, 1800);
  });
}

/* ── مکان‌نما ── */
function initCursor() {
  if (!FINE || RM) return;
  const dot = $("#cursorDot"), ring = $("#cursorRing");
  let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
  document.addEventListener("mousemove", e => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
  });
  document.addEventListener("mouseover", e => {
    ring.classList.toggle("grow", !!e.target.closest("a, button, [data-tilt], .hdot, .dot"));
  });
  const loop = () => {
    rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
    ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* ── دکمه‌های مغناطیسی ── */
function bindMagnetic(scope) {
  if (!FINE || RM) return;
  $$("[data-magnetic]", scope).forEach(el => {
    if (el._mag) return;
    el._mag = 1;
    el.addEventListener("mousemove", e => {
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${((e.clientX - r.left) / r.width - 0.5) * 10}px, ${((e.clientY - r.top) / r.height - 0.5) * 8}px)`;
    });
    el.addEventListener("mouseleave", () => { el.style.transform = ""; });
  });
}

/* ── پیش‌بارگذار ── */
let loaded = false;
function finish() {
  if (loaded) return;
  loaded = true;
  document.body.classList.add("is-loaded");
  heroStart();
  moveInd($(".wtab.active"));
  setTimeout(() => { const p = $("#preloader"); if (p) p.remove(); }, 6450);
}
// نمایش اولیهٔ پیش‌بارگذار به مدت ۵ ثانیه.
setTimeout(finish, 5000);


/* ── برگزیدگان جشنواره‌ها — دیزاین نمونه v2 + تب/دکمه دستی ── */
function initFestivalWinners() {
  const el = $("#winners");
  const groupsData = D.festivalWinners || [];
  if (!el || !groupsData.length) return;

  const toFa = s => String(s).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
  const pad2 = n => toFa(String(n).padStart(2, "0"));
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const media = (src, label) => src
    ? `<img src="${esc(src)}" alt="${esc(label || "")}" loading="lazy" decoding="async" draggable="false">`
    : `<div class="media-placeholder" role="img" aria-label="${esc(label || "")}"></div>`;

  const groups = groupsData.map(g => ({
    title: g.title, mode: g.mode, hint: g.hint || "", items: g.people || []
  }));

  const tabsWrap = $("#fwTabs");
  const stage = $("#fwStage");
  const navEl = $("#fwNav");
  const btnPrev = $("#fwPrev");
  const btnNext = $("#fwNext");
  const curEl = $("#fwCur");
  const totalEl = $("#fwTotal");
  const barEl = $("#fwBar");
  if (!tabsWrap || !stage) return;

  let gi = 0, pi = 0;

  tabsWrap.innerHTML = groups.map((g, i) =>
    `<button type="button" role="tab" class="pin-tab${i === 0 ? " is-active" : ""}" data-i="${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><i>${toFa("03-" + (i + 1))}</i>${esc(g.title)}</button>`
  ).join("");

  function render() {
    const g = groups[gi];
    const items = g.items;
    stage.className = "pin-group is-active" + (g.mode === "names" ? " is-names" : "");

    if (!items.length) {
      stage.innerHTML = `<div class="wg-info"><p>موردی ثبت نشده است.</p></div>`;
      if (navEl) navEl.style.visibility = "hidden";
      return;
    }

    // دانش‌آموزی: فقط اسم‌ها — بدون مودال
    if (g.mode === "names") {
      if (navEl) navEl.style.visibility = "hidden";
      stage.innerHTML = `
        <div class="wg-panel wg-namebox">
          <span class="wg-kicker">(${esc(g.title)})</span>
          <p class="wg-hint">${esc(g.hint || "فهرست برگزیدگان این بخش")}</p>
          <div class="wg-names">
            ${items.map((p, i) => `
              <div class="wg-name is-static">
                <i>${pad2(i + 1)}</i>
                <strong>${esc(p.name)}</strong>
                <em></em>
              </div>`).join("")}
          </div>
        </div>
        <div class="wg-info">
          <span class="eyebrow">${esc(g.title)}</span>
          <h4>برگزیدگان دانش‌آموزی</h4>
          <p>${esc(g.hint || "در این بخش فقط نام برگزیدگان نمایش داده می‌شود.")}</p>
        </div>`;
      return;
    }

    if (navEl) navEl.style.visibility = "visible";
    pi = Math.max(0, Math.min(items.length - 1, pi));
    const p = items[pi];
    if (curEl) curEl.textContent = pad2(pi + 1);
    if (totalEl) totalEl.textContent = " / " + pad2(items.length);
    if (barEl) barEl.style.width = (20 + ((pi + 1) / items.length) * 80) + "%";
    if (btnPrev) btnPrev.disabled = pi <= 0;
    if (btnNext) btnNext.disabled = pi >= items.length - 1;

    stage.innerHTML = `
      <article class="pin-slide wg-slide" style="opacity:1;pointer-events:auto;position:relative;inset:auto;height:100%">
        <div class="wg-panel">
          <span class="wg-kicker">(${esc(g.title)})</span>
          <div class="wg-portrait">${media(p.img, p.name)}</div>
          <p class="wg-quote">${esc(p.bio || "")}</p>
          <div class="wg-who">
            <small>${esc([p.role, p.year].filter(Boolean).join(" · "))}</small>
            <strong>${esc(p.name)}</strong>
          </div>
        </div>
        <div class="wg-photo">
          ${media(p.workImg || p.img, p.caption || p.name)}
          ${p.caption ? `<span>${esc(p.caption)}</span>` : ""}
        </div>
      </article>`;
  }

  tabsWrap.addEventListener("click", e => {
    const btn = e.target.closest(".pin-tab");
    if (!btn) return;
    const i = +btn.dataset.i;
    if (Number.isNaN(i) || i === gi) return;
    gi = i; pi = 0;
    tabsWrap.querySelectorAll(".pin-tab").forEach((b, k) => {
      const on = k === gi;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    render();
  });

  btnPrev?.addEventListener("click", () => { if (pi > 0) { pi--; render(); } });
  btnNext?.addEventListener("click", () => {
    if (pi < groups[gi].items.length - 1) { pi++; render(); }
  });

  render();
}

/* ── راه‌اندازی ── */
renderHero();
renderMenu();
renderDots();
renderYears();
initFestivalWinners();
// initWinners(); // ریل قدیمی حذف شد
renderProjects();
renderTimeline();
renderFaq();
renderNews();
initFestAbout();
initPodcast();
renderSponsors();
renderStats();
renderStatChart();
initVenueMap();
buildSearchIndex();
bindReveals(document);
scenes.forEach(s => sio.observe(s));
initAboutMessages();
initCursor();
bindMagnetic(document);
initCountdown();
sizeTimeline();
onScroll();
let rzT = null;
window.addEventListener("resize", () => {
  clearTimeout(rzT);
  rzT = setTimeout(() => { sizeTimeline(); moveInd($(".wtab.active")); }, 120);
});
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveInd($(".wtab.active")));

})();