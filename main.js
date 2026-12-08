// DF Construções, landing. Sem dependências: o HTML é todo estático e funciona sem
// este arquivo. Aqui só comportamento: contato, menu do celular, destaque que corre
// (MOV-31), filtro de projetos, carrossel e entradas na rolagem (MOV-04).

// ---------- Configuração ----------
// whatsapp: só números com DDI e DDD (ex.: "5568999999999"). Vazio, os botões de
// orçamento abrem a conversa no Instagram (o único canal real que temos hoje).
const CONFIG = {
  whatsapp: "",
  mensagem: "Olá, vim pelo site e quero um orçamento.",
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const scrollBehavior = () => (reduceMotion.matches ? "instant" : "smooth");

if (CONFIG.whatsapp) {
  const href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(CONFIG.mensagem)}`;
  for (const link of document.querySelectorAll("[data-contato]")) link.href = href;
}

// ---------- Rolagem das âncoras ----------
// Curva própria, com saída e chegada suaves; a duração cresce com a distância, para
// um salto curto não arrastar e um longo não disparar. Para no primeiro gesto da
// pessoa (roda, toque, tecla). Com menos movimento, vai direto (A11-03).
const header = document.querySelector("[data-header]");
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
let scrollFrame = 0;

function stopScroll() {
  if (scrollFrame) cancelAnimationFrame(scrollFrame);
  scrollFrame = 0;
}
for (const type of ["wheel", "touchstart", "keydown"]) window.addEventListener(type, stopScroll, { passive: true });

function scrollToSection(target, hash) {
  stopScroll();
  // Para no topo para "Início"; nas outras, logo abaixo do header, com 16px de respiro.
  const offset = (header?.getBoundingClientRect().bottom ?? 0) + 16;
  const top = target.id === "inicio" ? 0 : Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
  const start = window.scrollY;
  const distance = top - start;

  const arrive = () => {
    history.pushState(null, "", hash);
    // O foco vai para a seção, para o teclado e o leitor de tela seguirem dali.
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  };

  if (reduceMotion.matches || Math.abs(distance) < 2) {
    window.scrollTo(0, top);
    arrive();
    return;
  }

  const duration = Math.min(1400, Math.max(700, Math.abs(distance) * 0.35));
  const startTime = performance.now();
  const frame = (now) => {
    const progress = Math.min(1, (now - startTime) / duration);
    window.scrollTo(0, start + distance * easeInOutCubic(progress));
    if (progress < 1) scrollFrame = requestAnimationFrame(frame);
    else { scrollFrame = 0; arrive(); }
  };
  scrollFrame = requestAnimationFrame(frame);
}

document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
  const hash = link.getAttribute("href");
  const target = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
  if (!target) return;
  event.preventDefault();
  scrollToSection(target, hash);
});

// ---------- Destaque que corre de um item ao outro (MOV-31) ----------
// O indicador cobre a faixa inteira e é recortado por clip-path até o item ativo:
// anima o recorte, nunca a largura (MOV-19).
function placeIndicator(indicator, container, item) {
  if (!indicator || !container || !item) return;
  const box = indicator.getBoundingClientRect();
  const rect = item.getBoundingClientRect();
  if (box.width === 0) return;
  indicator.style.setProperty("--ind-l", `${Math.round(rect.left - box.left)}px`);
  indicator.style.setProperty("--ind-r", `${Math.round(box.right - rect.right)}px`);
  indicator.style.setProperty("--ind-t", `${Math.round(rect.top - box.top)}px`);
  indicator.style.setProperty("--ind-b", `${Math.round(box.bottom - rect.bottom)}px`);
  if (!indicator.hasAttribute("data-ready")) {
    // Primeira posição sem animação; as próximas correm.
    requestAnimationFrame(() => requestAnimationFrame(() => indicator.setAttribute("data-ready", "")));
  }
}

// ---------- Menu principal: item da seção visível ----------
const navList = document.querySelector("[data-nav]");
const navIndicator = document.querySelector("[data-nav-indicator]");
const navLinks = navList ? [...navList.querySelectorAll("a[href^='#']")] : [];
let activeLink = navLinks.find((a) => a.hasAttribute("aria-current")) ?? navLinks[0];

function setActiveLink(link) {
  if (!link) return;
  activeLink = link;
  for (const a of navLinks) {
    if (a === link) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  }
  placeIndicator(navIndicator, navList, link);
}

const sections = navLinks
  .map((a) => document.getElementById(a.getAttribute("href").slice(1)))
  .filter(Boolean);

if ("IntersectionObserver" in window && sections.length) {
  const spy = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        setActiveLink(navLinks.find((a) => a.getAttribute("href") === `#${entry.target.id}`));
      }
    },
    // Conta como ativa a seção que cruza a faixa do meio da tela.
    { rootMargin: "-45% 0px -50% 0px" },
  );
  for (const section of sections) spy.observe(section);
}

// ---------- Botão do header só fora do hero e do contato (TXT-08, HER-04) ----------
const headerCta = document.querySelector("[data-header-cta]");
const pageCtas = [...document.querySelectorAll("[data-hero-cta], [data-contact-cta]")];
if (headerCta && pageCtas.length && "IntersectionObserver" in window) {
  const visible = new Set();
  // Na carga a hero está na tela: começa escondido para não piscar.
  if (window.scrollY < window.innerHeight * 0.5) headerCta.setAttribute("data-hidden", "");
  const ctaObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    const hide = visible.size > 0;
    headerCta.toggleAttribute("data-hidden", hide);
    if (hide && document.activeElement === headerCta) headerCta.blur();
  });
  for (const cta of pageCtas) ctaObserver.observe(cta);
}

// ---------- Menu do celular (dialog nativo: foco preso, Esc, devolve o foco) ----------
const menu = document.querySelector("[data-menu]");
const menuOpen = document.querySelector("[data-menu-open]");
menuOpen?.addEventListener("click", () => {
  menu.showModal();
  menuOpen.setAttribute("aria-expanded", "true");
});
menu?.addEventListener("close", () => menuOpen?.setAttribute("aria-expanded", "false"));
menu?.querySelector("[data-menu-close]")?.addEventListener("click", () => menu.close());
// Clique fora do conteúdo (no fundo do dialog) fecha.
menu?.addEventListener("click", (event) => { if (event.target === menu) menu.close(); });
// Link do menu fecha e deixa a âncora rolar.
for (const link of menu?.querySelectorAll("a[href^='#']") ?? []) {
  link.addEventListener("click", () => menu.close());
}
// O menu do celular não existe no desktop: se a tela crescer com ele aberto, fecha.
window.matchMedia("(min-width: 1181px)").addEventListener("change", (e) => { if (e.matches && menu?.open) menu.close(); });

// ---------- Filtro de projetos ----------
const filters = document.querySelector("[data-filters]");
const filterIndicator = document.querySelector("[data-filter-indicator]");
const filterStatus = document.querySelector("[data-filter-status]");
const projects = [...document.querySelectorAll("[data-projects] > [data-status]")];

function applyFilter(button) {
  const value = button.dataset.filter;
  for (const b of filters.querySelectorAll("[data-filter]")) b.setAttribute("aria-pressed", String(b === button));
  let shown = 0;
  for (const project of projects) {
    const match = value === "todos" || project.dataset.status === value;
    project.hidden = !match;
    if (match) {
      shown += 1;
      project.classList.add("is-visible");
    }
  }
  filterStatus.textContent = shown === 1 ? "Mostrando 1 obra" : `Mostrando ${shown} obras`;
  placeIndicator(filterIndicator, filters, button);
}

filters?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");
  if (button) applyFilter(button);
});

// ---------- Carrossel de depoimentos (só anda quando a pessoa manda, SEC-15) ----------
const carousel = document.querySelector("[data-carousel]");
if (carousel) {
  const track = carousel.querySelector("[data-carousel-track]");
  const prev = carousel.querySelector("[data-carousel-prev]");
  const next = carousel.querySelector("[data-carousel-next]");
  const dotsBox = carousel.querySelector("[data-carousel-dots]");
  const slides = [...track.children];

  const step = () => {
    const [a, b] = slides;
    return b ? b.offsetLeft - a.offsetLeft : track.clientWidth;
  };
  const current = () => Math.round(track.scrollLeft / step());

  const dots = slides.map((_, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "carousel__dot";
    dot.setAttribute("aria-label", `Ir para o depoimento ${i + 1} de ${slides.length}`);
    dot.addEventListener("click", () => track.scrollTo({ left: i * step(), behavior: scrollBehavior() }));
    dotsBox.append(dot);
    return dot;
  });

  function update() {
    // Controles só aparecem quando há o que rolar (no desktop os três cabem).
    const overflow = track.scrollWidth > track.clientWidth + 1;
    prev.hidden = next.hidden = dotsBox.hidden = !overflow;
    track.toggleAttribute("tabindex", overflow);
    if (!overflow) return;
    const max = track.scrollWidth - track.clientWidth;
    prev.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft >= max - 1;
    const index = track.scrollLeft >= max - 1 ? slides.length - 1 : current();
    dots.forEach((dot, i) => dot.setAttribute("aria-current", String(i === index)));
  }

  prev.addEventListener("click", () => track.scrollBy({ left: -step(), behavior: scrollBehavior() }));
  next.addEventListener("click", () => track.scrollBy({ left: step(), behavior: scrollBehavior() }));
  track.addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
  new ResizeObserver(update).observe(track);
  update();
}

// ---------- Entradas na rolagem (MOV-04) ----------
// Sobe 12px e aparece, em cascata entre irmãos. O efeito está no CSS.
const reveals = [...document.querySelectorAll("[data-reveal]")];
const STAGGER_MS = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--stagger")) || 70;
for (const el of reveals) {
  const siblings = [...el.parentElement.children].filter((child) => child.hasAttribute("data-reveal"));
  el.style.setProperty("--reveal-delay", `${siblings.indexOf(el) * STAGGER_MS}ms`);
}
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
  );
  for (const el of reveals) observer.observe(el);
} else {
  for (const el of reveals) el.classList.add("is-visible");
}

// ---------- Rolagem: véu do header e trilho de "Como trabalhamos" ----------
// Um só ouvinte passivo, lido no próximo quadro (sem trabalho por evento de rolagem).
// O trilho acende conforme a seção cruza a tela; com menos movimento, já nasce aceso.
const timeline = document.querySelector("[data-timeline]");
const steps = timeline ? [...timeline.children] : [];

function lightTimeline(progress) {
  timeline.style.setProperty("--progress", progress.toFixed(3));
  steps.forEach((step, i) => step.classList.toggle("is-lit", progress >= i / (steps.length - 1) - 0.02));
}

let scrollQueued = false;
function onScrollFrame() {
  scrollQueued = false;
  header?.toggleAttribute("data-scrolled", window.scrollY > 8);
  if (timeline && !reduceMotion.matches) {
    const rect = timeline.getBoundingClientRect();
    const vh = window.innerHeight;
    lightTimeline(Math.min(1, Math.max(0, (vh * 0.8 - rect.top) / Math.max(rect.height, vh * 0.45))));
  }
}
window.addEventListener("scroll", () => {
  if (!scrollQueued) { scrollQueued = true; requestAnimationFrame(onScrollFrame); }
}, { passive: true });
if (timeline && reduceMotion.matches) lightTimeline(1);
onScrollFrame();

// ---------- Posição dos indicadores ----------
function placeAll() {
  setActiveLink(activeLink);
  const pressed = filters?.querySelector("[aria-pressed='true']");
  if (pressed) placeIndicator(filterIndicator, filters, pressed);
}
document.fonts.ready.then(placeAll);
window.addEventListener("resize", placeAll, { passive: true });
placeAll();

window.__dfReady = true;
